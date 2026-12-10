import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { desc, eq, sql } from "drizzle-orm";
import { getDrizzleDb, hasDatabaseUrl } from "@/lib/db";
import {
  freeWaitlist,
  paidWaitlist,
  type FreeWaitlistRow,
  type PaidWaitlistRow,
} from "@/lib/db/schema";
import {
  FOUNDING_CAP,
  type AskBottleneck,
  type AskProfile,
  type AskUseCase,
  type AttributionData,
  type PaymentInfo,
  type WaitlistRecord,
  type WaitlistStats,
  type WaitlistTier,
} from "./types";

interface SqliteStatement {
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number };
}

interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
}

interface NodeSqliteBuiltin {
  DatabaseSync: new (path: string) => SqliteDatabase;
}

export class FoundingCapReachedError extends Error {
  stats: WaitlistStats;
  constructor(stats: WaitlistStats) {
    super(
      "All 100 Founding Cohort seats are filled. You can still join the free Private Beta waitlist."
    );
    this.stats = stats;
  }
}

export class DuplicateEmailError extends Error {
  existingTier: WaitlistTier;
  stats: WaitlistStats;
  constructor(existingTier: WaitlistTier, stats: WaitlistStats) {
    super(
      existingTier === "founding_cohort"
        ? "This email is already registered in the paid Founding Cohort."
        : "This email is already registered on the free waitlist."
    );
    this.existingTier = existingTier;
    this.stats = stats;
  }
}

export interface EmailCheckResult {
  exists: boolean;
  inFreeWaitlist: boolean;
  inPaidWaitlist: boolean;
  stats: WaitlistStats;
}

function emptyStats(): WaitlistStats {
  return {
    totalCount: 0,
    waitlistCount: 0,
    foundingCount: 0,
    foundingCap: FOUNDING_CAP,
    foundingRemaining: FOUNDING_CAP,
    askAnsweredCount: 0,
    useCaseCounts: { saas: 0, internal: 0, api: 0, agency: 0 },
    bottleneckCounts: {
      architecture: 0,
      uiux: 0,
      coding: 0,
      security: 0,
    },
  };
}

function computeStatsFromRows(
  rows: {
    tier: WaitlistTier;
    useCase?: string | null;
    bottleneck?: string | null;
    askAnsweredAt?: unknown;
  }[]
): WaitlistStats {
  const stats = emptyStats();
  for (const row of rows) {
    stats.totalCount += 1;
    if (row.tier === "founding_cohort") {
      stats.foundingCount += 1;
    } else {
      stats.waitlistCount += 1;
    }
    if (row.askAnsweredAt) {
      stats.askAnsweredCount += 1;
    }
    if (row.useCase && row.useCase in stats.useCaseCounts) {
      stats.useCaseCounts[row.useCase as AskUseCase] += 1;
    }
    if (row.bottleneck && row.bottleneck in stats.bottleneckCounts) {
      stats.bottleneckCounts[row.bottleneck as AskBottleneck] += 1;
    }
  }
  stats.foundingRemaining = Math.max(0, FOUNDING_CAP - stats.foundingCount);
  return stats;
}

function buildAskAndAttribution(input: {
  useCase?: string | null;
  bottleneck?: string | null;
  frustration?: string | null;
  askAnsweredAt?: string | Date | null;
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
}): { ask: AskProfile | null; attribution: AttributionData | null } {
  const hasAsk =
    input.useCase != null ||
    input.bottleneck != null ||
    input.frustration != null ||
    input.askAnsweredAt != null;

  const hasAttribution =
    input.referrer != null ||
    input.utmSource != null ||
    input.utmMedium != null ||
    input.utmCampaign != null;

  const answeredAtStr =
    input.askAnsweredAt instanceof Date
      ? input.askAnsweredAt.toISOString()
      : (input.askAnsweredAt ?? undefined);

  return {
    ask: hasAsk
      ? {
          useCase: (input.useCase as AskUseCase | null) ?? undefined,
          bottleneck: (input.bottleneck as AskBottleneck | null) ?? undefined,
          frustration: input.frustration ?? undefined,
          answeredAt: answeredAtStr,
        }
      : null,
    attribution: hasAttribution
      ? {
          referrer: input.referrer ?? undefined,
          utmSource: input.utmSource ?? undefined,
          utmMedium: input.utmMedium ?? undefined,
          utmCampaign: input.utmCampaign ?? undefined,
        }
      : null,
  };
}

function mapSqlRow(
  row: Record<string, unknown>,
  tier: WaitlistTier
): WaitlistRecord {
  const { ask, attribution } = buildAskAndAttribution({
    useCase: row.use_case as string | null,
    bottleneck: row.bottleneck as string | null,
    frustration: row.frustration as string | null,
    askAnsweredAt: row.ask_answered_at as string | null,
    referrer: row.referrer as string | null,
    utmSource: row.utm_source as string | null,
    utmMedium: row.utm_medium as string | null,
    utmCampaign: row.utm_campaign as string | null,
  });

  const hasPayment =
    tier === "founding_cohort" &&
    (row.payment_provider != null || row.rc_app_user_id != null);

  return {
    id: String(row.public_id ?? row.id),
    spotNumber: Number(row.id),
    email: String(row.email),
    tier,
    foundingNumber:
      tier === "founding_cohort" && row.seat_number != null
        ? Number(row.seat_number)
        : null,
    source: String(row.source ?? "web"),
    ask,
    attribution,
    payment: hasPayment
      ? {
          provider: "revenuecat",
          appUserId: String(row.rc_app_user_id ?? ""),
          productId: (row.rc_product_id as string | null) ?? undefined,
          entitlementId: (row.rc_entitlement_id as string | null) ?? undefined,
          store: (row.rc_store as string | null) ?? undefined,
          sandbox:
            row.rc_sandbox == null ? undefined : Boolean(row.rc_sandbox),
          paidAt: (row.paid_at as string | null) ?? undefined,
        }
      : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapDrizzleFreeRow(row: FreeWaitlistRow): WaitlistRecord {
  const { ask, attribution } = buildAskAndAttribution(row);
  return {
    id: row.publicId,
    spotNumber: row.id,
    email: row.email,
    tier: "waitlist",
    foundingNumber: null,
    source: row.source,
    ask,
    attribution,
    payment: null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapDrizzlePaidRow(row: PaidWaitlistRow): WaitlistRecord {
  const { ask, attribution } = buildAskAndAttribution(row);
  return {
    id: row.publicId,
    spotNumber: row.id,
    email: row.email,
    tier: "founding_cohort",
    foundingNumber: row.seatNumber,
    source: row.source,
    ask,
    attribution,
    payment: {
      provider: "revenuecat",
      appUserId: row.rcAppUserId ?? "",
      productId: row.rcProductId ?? undefined,
      entitlementId: row.rcEntitlementId ?? undefined,
      store: row.rcStore ?? undefined,
      sandbox: row.rcSandbox ?? undefined,
      paidAt: row.paidAt.toISOString(),
    },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

let sqliteInstance: SqliteDatabase | null = null;
let sqliteDbPath: string | null = null;

function migrateLegacySqliteRows(db: SqliteDatabase) {
  const legacyTable = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'waitlist_signups'"
    )
    .get();
  if (!legacyTable) return;

  const freeCnt = Number(
    db.prepare("SELECT COUNT(*) AS cnt FROM free_waitlist").get()?.cnt ?? 0
  );
  const paidCnt = Number(
    db.prepare("SELECT COUNT(*) AS cnt FROM paid_waitlist").get()?.cnt ?? 0
  );
  if (freeCnt > 0 || paidCnt > 0) return;

  const legacyRows = db
    .prepare("SELECT * FROM waitlist_signups ORDER BY spot_number ASC")
    .all();
  if (legacyRows.length === 0) return;

  let nextSeat = 1;
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const row of legacyRows) {
      const email = String(row.email).trim().toLowerCase();
      const publicId = String(row.id || crypto.randomUUID());
      if (row.tier === "founding_cohort" && nextSeat <= FOUNDING_CAP) {
        const seat =
          row.founding_number != null &&
          Number(row.founding_number) >= 1 &&
          Number(row.founding_number) <= FOUNDING_CAP
            ? Number(row.founding_number)
            : nextSeat;
        nextSeat = Math.max(nextSeat, seat + 1);
        db.prepare(
          `INSERT OR IGNORE INTO paid_waitlist (
            public_id, seat_number, email, source, amount_cents, currency,
            use_case, bottleneck, frustration, ask_answered_at,
            referrer, utm_source, utm_medium, utm_campaign,
            payment_provider, rc_app_user_id, rc_product_id, rc_entitlement_id, rc_store, rc_sandbox, paid_at,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, 500, 'usd', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          publicId,
          seat,
          email,
          row.source ?? "founding_card",
          row.use_case ?? null,
          row.bottleneck ?? null,
          row.frustration ?? null,
          row.ask_answered_at ?? null,
          row.referrer ?? null,
          row.utm_source ?? null,
          row.utm_medium ?? null,
          row.utm_campaign ?? null,
          row.payment_provider ?? "revenuecat",
          row.rc_app_user_id ?? null,
          row.rc_product_id ?? null,
          row.rc_entitlement_id ?? null,
          row.rc_store ?? null,
          row.rc_sandbox ?? null,
          row.paid_at ?? row.created_at,
          row.created_at,
          row.updated_at
        );
      } else {
        db.prepare(
          `INSERT OR IGNORE INTO free_waitlist (
            public_id, email, source,
            use_case, bottleneck, frustration, ask_answered_at,
            referrer, utm_source, utm_medium, utm_campaign,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          publicId,
          email,
          row.source ?? "web",
          row.use_case ?? null,
          row.bottleneck ?? null,
          row.frustration ?? null,
          row.ask_answered_at ?? null,
          row.referrer ?? null,
          row.utm_source ?? null,
          row.utm_medium ?? null,
          row.utm_campaign ?? null,
          row.created_at,
          row.updated_at
        );
      }
    }
    db.exec("COMMIT");
  } catch {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback errors
    }
  }
}

function getSqliteDb(): SqliteDatabase {
  const dataDir =
    process.env.WAITLIST_DATA_DIR || path.join(process.cwd(), ".data");
  const targetPath = path.join(dataDir, "openloom.db");

  if (sqliteInstance && sqliteDbPath === targetPath) {
    return sqliteInstance;
  }

  fs.mkdirSync(dataDir, { recursive: true });
  const sqliteModule = process.getBuiltinModule("node:sqlite") as
    | NodeSqliteBuiltin
    | undefined;
  if (!sqliteModule) {
    throw new Error(
      "SQLite backend requires Node 22.5+ (node:sqlite) or DATABASE_URL."
    );
  }

  const db = new sqliteModule.DatabaseSync(targetPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS free_waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      public_id TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL DEFAULT 'web',
      use_case TEXT CHECK (use_case IS NULL OR use_case IN ('saas', 'internal', 'api', 'agency')),
      bottleneck TEXT CHECK (bottleneck IS NULL OR bottleneck IN ('architecture', 'uiux', 'coding', 'security')),
      frustration TEXT,
      ask_answered_at TEXT,
      referrer TEXT,
      utm_source TEXT,
      utm_medium TEXT,
      utm_campaign TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_free_waitlist_created_at
      ON free_waitlist(created_at DESC);

    CREATE TABLE IF NOT EXISTS paid_waitlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      public_id TEXT NOT NULL UNIQUE,
      seat_number INTEGER NOT NULL UNIQUE CHECK (seat_number >= 1 AND seat_number <= 100),
      email TEXT NOT NULL UNIQUE,
      source TEXT NOT NULL DEFAULT 'founding_card',
      amount_cents INTEGER NOT NULL DEFAULT 500 CHECK (amount_cents >= 0),
      currency TEXT NOT NULL DEFAULT 'usd',
      use_case TEXT CHECK (use_case IS NULL OR use_case IN ('saas', 'internal', 'api', 'agency')),
      bottleneck TEXT CHECK (bottleneck IS NULL OR bottleneck IN ('architecture', 'uiux', 'coding', 'security')),
      frustration TEXT,
      ask_answered_at TEXT,
      referrer TEXT,
      utm_source TEXT,
      utm_medium TEXT,
      utm_campaign TEXT,
      payment_provider TEXT NOT NULL DEFAULT 'revenuecat',
      rc_app_user_id TEXT,
      rc_product_id TEXT,
      rc_entitlement_id TEXT,
      rc_store TEXT,
      rc_sandbox INTEGER,
      paid_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_paid_waitlist_created_at
      ON paid_waitlist(created_at DESC);
  `);

  migrateLegacySqliteRows(db);

  sqliteInstance = db;
  sqliteDbPath = targetPath;
  return db;
}

function accumulateSqliteGroupCounts(
  db: SqliteDatabase,
  tableName: "free_waitlist" | "paid_waitlist",
  stats: WaitlistStats
) {
  for (const row of db
    .prepare(
      `SELECT use_case, COUNT(*) AS c FROM ${tableName} WHERE use_case IS NOT NULL GROUP BY use_case`
    )
    .all()) {
    const key = row.use_case as AskUseCase;
    if (key in stats.useCaseCounts) {
      stats.useCaseCounts[key] += Number(row.c ?? 0);
    }
  }

  for (const row of db
    .prepare(
      `SELECT bottleneck, COUNT(*) AS c FROM ${tableName} WHERE bottleneck IS NOT NULL GROUP BY bottleneck`
    )
    .all()) {
    const key = row.bottleneck as AskBottleneck;
    if (key in stats.bottleneckCounts) {
      stats.bottleneckCounts[key] += Number(row.c ?? 0);
    }
  }
}

function getSqliteStats(db: SqliteDatabase): WaitlistStats {
  const stats = emptyStats();
  const freeCounts = db
    .prepare(
      `SELECT
        COUNT(*) AS cnt,
        COALESCE(SUM(CASE WHEN ask_answered_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS ask_cnt
      FROM free_waitlist`
    )
    .get();
  const paidCounts = db
    .prepare(
      `SELECT
        COUNT(*) AS cnt,
        COALESCE(SUM(CASE WHEN ask_answered_at IS NOT NULL THEN 1 ELSE 0 END), 0) AS ask_cnt
      FROM paid_waitlist`
    )
    .get();

  stats.waitlistCount = Number(freeCounts?.cnt ?? 0);
  stats.foundingCount = Number(paidCounts?.cnt ?? 0);
  stats.totalCount = stats.waitlistCount + stats.foundingCount;
  stats.askAnsweredCount =
    Number(freeCounts?.ask_cnt ?? 0) + Number(paidCounts?.ask_cnt ?? 0);
  stats.foundingRemaining = Math.max(0, FOUNDING_CAP - stats.foundingCount);

  accumulateSqliteGroupCounts(db, "free_waitlist", stats);
  accumulateSqliteGroupCounts(db, "paid_waitlist", stats);

  return stats;
}

async function getDrizzleStats(): Promise<WaitlistStats> {
  const db = getDrizzleDb();
  const [freeRows, paidRows] = await Promise.all([
    db
      .select({
        useCase: freeWaitlist.useCase,
        bottleneck: freeWaitlist.bottleneck,
        askAnsweredAt: freeWaitlist.askAnsweredAt,
      })
      .from(freeWaitlist),
    db
      .select({
        useCase: paidWaitlist.useCase,
        bottleneck: paidWaitlist.bottleneck,
        askAnsweredAt: paidWaitlist.askAnsweredAt,
      })
      .from(paidWaitlist),
  ]);

  return computeStatsFromRows([
    ...paidRows.map((row) => ({ ...row, tier: "founding_cohort" as const })),
    ...freeRows.map((row) => ({ ...row, tier: "waitlist" as const })),
  ]);
}

function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

async function supabaseFetch<T>(
  restPath: string,
  init: RequestInit = {}
): Promise<T> {
  const baseUrl = process.env.SUPABASE_URL!.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const res = await fetch(`${baseUrl}/rest/v1/${restPath}`, {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    throw new Error(`Supabase REST error ${res.status}: ${bodyText}`);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export function getStorageBackendName(): "supabase" | "sqlite" {
  return hasDatabaseUrl() || hasSupabaseConfig() ? "supabase" : "sqlite";
}

async function fetchSupabaseRecords(): Promise<WaitlistRecord[]> {
  const [freeRows, paidRows] = await Promise.all([
    supabaseFetch<Record<string, unknown>[]>(
      "free_waitlist?select=*&order=created_at.desc"
    ),
    supabaseFetch<Record<string, unknown>[]>(
      "paid_waitlist?select=*&order=created_at.desc"
    ),
  ]);

  return [
    ...paidRows.map((row) => mapSqlRow(row, "founding_cohort")),
    ...freeRows.map((row) => mapSqlRow(row, "waitlist")),
  ];
}

export async function getWaitlistStats(): Promise<WaitlistStats> {
  if (hasDatabaseUrl()) {
    return getDrizzleStats();
  }

  if (hasSupabaseConfig()) {
    const records = await fetchSupabaseRecords();
    return computeStatsFromRows(
      records.map((r) => ({
        tier: r.tier,
        useCase: r.ask?.useCase,
        bottleneck: r.ask?.bottleneck,
        askAnsweredAt: r.ask?.answeredAt,
      }))
    );
  }

  const db = getSqliteDb();
  return getSqliteStats(db);
}

export async function checkWaitlistEmail(
  email: string
): Promise<EmailCheckResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (hasDatabaseUrl()) {
    const db = getDrizzleDb();
    const [freeHit, paidHit, stats] = await Promise.all([
      db
        .select({ id: freeWaitlist.id })
        .from(freeWaitlist)
        .where(eq(freeWaitlist.email, normalizedEmail))
        .limit(1),
      db
        .select({ id: paidWaitlist.id })
        .from(paidWaitlist)
        .where(eq(paidWaitlist.email, normalizedEmail))
        .limit(1),
      getDrizzleStats(),
    ]);
    const inFreeWaitlist = freeHit.length > 0;
    const inPaidWaitlist = paidHit.length > 0;
    return {
      exists: inFreeWaitlist || inPaidWaitlist,
      inFreeWaitlist,
      inPaidWaitlist,
      stats,
    };
  }

  if (hasSupabaseConfig()) {
    const encoded = encodeURIComponent(normalizedEmail);
    const [freeRows, paidRows, stats] = await Promise.all([
      supabaseFetch<Record<string, unknown>[]>(
        `free_waitlist?email=eq.${encoded}&select=id`
      ),
      supabaseFetch<Record<string, unknown>[]>(
        `paid_waitlist?email=eq.${encoded}&select=id`
      ),
      getWaitlistStats(),
    ]);
    const inFreeWaitlist = freeRows.length > 0;
    const inPaidWaitlist = paidRows.length > 0;
    return {
      exists: inFreeWaitlist || inPaidWaitlist,
      inFreeWaitlist,
      inPaidWaitlist,
      stats,
    };
  }

  const db = getSqliteDb();
  const inFreeWaitlist = Boolean(
    db
      .prepare("SELECT id FROM free_waitlist WHERE email = ?")
      .get(normalizedEmail)
  );
  const inPaidWaitlist = Boolean(
    db
      .prepare("SELECT id FROM paid_waitlist WHERE email = ?")
      .get(normalizedEmail)
  );
  return {
    exists: inFreeWaitlist || inPaidWaitlist,
    inFreeWaitlist,
    inPaidWaitlist,
    stats: getSqliteStats(db),
  };
}

export async function upsertWaitlistSignup(input: {
  email: string;
  tier: WaitlistTier;
  source: string;
  ask?: AskProfile | null;
  attribution?: AttributionData | null;
  payment?: PaymentInfo | null;
}): Promise<{
  record: WaitlistRecord;
  stats: WaitlistStats;
  created: boolean;
  upgraded: boolean;
}> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const now = new Date().toISOString();

  if (hasDatabaseUrl()) {
    const db = getDrizzleDb();
    const { record, upgraded } = await db.transaction(async (tx) => {
      const existingPaid = await tx
        .select({ id: paidWaitlist.id })
        .from(paidWaitlist)
        .where(eq(paidWaitlist.email, normalizedEmail))
        .limit(1);
      if (existingPaid.length > 0) {
        throw new DuplicateEmailError("founding_cohort", emptyStats());
      }

      const [existingFree] = await tx
        .select()
        .from(freeWaitlist)
        .where(eq(freeWaitlist.email, normalizedEmail))
        .limit(1);
      if (existingFree && input.tier === "waitlist") {
        throw new DuplicateEmailError("waitlist", emptyStats());
      }

      if (input.tier === "founding_cohort") {
        // Serialize seat allocation across concurrent transactions on the 100-seat cap
        await tx.execute(sql`SELECT pg_advisory_xact_lock(90421001)`);

        const [seatAgg] = await tx
          .select({
            cnt: sql<number>`count(*)::int`,
            maxSeat: sql<number>`coalesce(max(${paidWaitlist.seatNumber}), 0)::int`,
          })
          .from(paidWaitlist);

        const currentCount = Number(seatAgg?.cnt ?? 0);
        const nextSeat =
          Math.max(Number(seatAgg?.maxSeat ?? 0), currentCount) + 1;

        if (currentCount >= FOUNDING_CAP || nextSeat > FOUNDING_CAP) {
          throw new FoundingCapReachedError(emptyStats());
        }

        const [inserted] = await tx
          .insert(paidWaitlist)
          .values({
            seatNumber: nextSeat,
            email: normalizedEmail,
            source: input.source,
            amountCents: 500,
            currency: "usd",
            useCase: input.ask?.useCase ?? existingFree?.useCase ?? null,
            bottleneck: input.ask?.bottleneck ?? existingFree?.bottleneck ?? null,
            frustration:
              input.ask?.frustration ?? existingFree?.frustration ?? null,
            askAnsweredAt: input.ask?.answeredAt
              ? new Date(input.ask.answeredAt)
              : (existingFree?.askAnsweredAt ?? null),
            referrer:
              input.attribution?.referrer ?? existingFree?.referrer ?? null,
            utmSource:
              input.attribution?.utmSource ?? existingFree?.utmSource ?? null,
            utmMedium:
              input.attribution?.utmMedium ?? existingFree?.utmMedium ?? null,
            utmCampaign:
              input.attribution?.utmCampaign ??
              existingFree?.utmCampaign ??
              null,
            paymentProvider: input.payment?.provider ?? "revenuecat",
            rcAppUserId: input.payment?.appUserId ?? null,
            rcProductId: input.payment?.productId ?? null,
            rcEntitlementId: input.payment?.entitlementId ?? null,
            rcStore: input.payment?.store ?? null,
            rcSandbox: input.payment?.sandbox ?? null,
            paidAt: input.payment?.paidAt
              ? new Date(input.payment.paidAt)
              : new Date(),
          })
          .returning();

        if (existingFree) {
          await tx
            .delete(freeWaitlist)
            .where(eq(freeWaitlist.id, existingFree.id));
        }

        return {
          record: mapDrizzlePaidRow(inserted),
          upgraded: Boolean(existingFree),
        };
      }

      const [inserted] = await tx
        .insert(freeWaitlist)
        .values({
          email: normalizedEmail,
          source: input.source,
          useCase: input.ask?.useCase ?? null,
          bottleneck: input.ask?.bottleneck ?? null,
          frustration: input.ask?.frustration ?? null,
          askAnsweredAt: input.ask?.answeredAt
            ? new Date(input.ask.answeredAt)
            : null,
          referrer: input.attribution?.referrer ?? null,
          utmSource: input.attribution?.utmSource ?? null,
          utmMedium: input.attribution?.utmMedium ?? null,
          utmCampaign: input.attribution?.utmCampaign ?? null,
        })
        .returning();

      return { record: mapDrizzleFreeRow(inserted), upgraded: false };
    }).catch(async (err) => {
      if (err instanceof DuplicateEmailError) {
        err.stats = await getDrizzleStats();
      } else if (err instanceof FoundingCapReachedError) {
        err.stats = await getDrizzleStats();
      }
      throw err;
    });

    return {
      record,
      stats: await getDrizzleStats(),
      created: !upgraded,
      upgraded,
    };
  }

  if (hasSupabaseConfig()) {
    const existing = await checkWaitlistEmail(normalizedEmail);
    if (existing.inPaidWaitlist) {
      throw new DuplicateEmailError("founding_cohort", existing.stats);
    }
    if (existing.inFreeWaitlist && input.tier === "waitlist") {
      throw new DuplicateEmailError("waitlist", existing.stats);
    }

    if (input.tier === "founding_cohort") {
      if (existing.stats.foundingCount >= FOUNDING_CAP) {
        throw new FoundingCapReachedError(existing.stats);
      }

      const encoded = encodeURIComponent(normalizedEmail);
      const [paidRows, freeRows] = await Promise.all([
        supabaseFetch<Record<string, unknown>[]>(
          "paid_waitlist?select=seat_number&order=seat_number.desc&limit=1"
        ),
        existing.inFreeWaitlist
          ? supabaseFetch<Record<string, unknown>[]>(
              `free_waitlist?email=eq.${encoded}&limit=1`
            )
          : Promise.resolve([]),
      ]);
      const existingFree = freeRows[0] ?? null;
      const maxSeat = Number(paidRows[0]?.seat_number ?? 0);
      const nextSeat = Math.max(maxSeat, existing.stats.foundingCount) + 1;
      if (nextSeat > FOUNDING_CAP) {
        throw new FoundingCapReachedError(existing.stats);
      }

      const insertedRows = await supabaseFetch<Record<string, unknown>[]>(
        "paid_waitlist",
        {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            seat_number: nextSeat,
            email: normalizedEmail,
            source: input.source,
            amount_cents: 500,
            currency: "usd",
            use_case:
              input.ask?.useCase ?? (existingFree?.use_case as string | null) ?? null,
            bottleneck:
              input.ask?.bottleneck ??
              (existingFree?.bottleneck as string | null) ??
              null,
            frustration:
              input.ask?.frustration ??
              (existingFree?.frustration as string | null) ??
              null,
            ask_answered_at:
              input.ask?.answeredAt ??
              (existingFree?.ask_answered_at as string | null) ??
              null,
            referrer:
              input.attribution?.referrer ??
              (existingFree?.referrer as string | null) ??
              null,
            utm_source:
              input.attribution?.utmSource ??
              (existingFree?.utm_source as string | null) ??
              null,
            utm_medium:
              input.attribution?.utmMedium ??
              (existingFree?.utm_medium as string | null) ??
              null,
            utm_campaign:
              input.attribution?.utmCampaign ??
              (existingFree?.utm_campaign as string | null) ??
              null,
            payment_provider: input.payment?.provider ?? "revenuecat",
            rc_app_user_id: input.payment?.appUserId ?? null,
            rc_product_id: input.payment?.productId ?? null,
            rc_entitlement_id: input.payment?.entitlementId ?? null,
            rc_store: input.payment?.store ?? null,
            rc_sandbox: input.payment?.sandbox ?? null,
            paid_at: input.payment?.paidAt ?? now,
          }),
        }
      );

      if (existing.inFreeWaitlist) {
        await supabaseFetch(`free_waitlist?email=eq.${encoded}`, {
          method: "DELETE",
        });
      }

      return {
        record: mapSqlRow(insertedRows[0], "founding_cohort"),
        stats: await getWaitlistStats(),
        created: !existing.inFreeWaitlist,
        upgraded: existing.inFreeWaitlist,
      };
    }

    const insertedRows = await supabaseFetch<Record<string, unknown>[]>(
      "free_waitlist",
      {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          email: normalizedEmail,
          source: input.source,
          use_case: input.ask?.useCase ?? null,
          bottleneck: input.ask?.bottleneck ?? null,
          frustration: input.ask?.frustration ?? null,
          ask_answered_at: input.ask?.answeredAt ?? null,
          referrer: input.attribution?.referrer ?? null,
          utm_source: input.attribution?.utmSource ?? null,
          utm_medium: input.attribution?.utmMedium ?? null,
          utm_campaign: input.attribution?.utmCampaign ?? null,
        }),
      }
    );

    return {
      record: mapSqlRow(insertedRows[0], "waitlist"),
      stats: await getWaitlistStats(),
      created: true,
      upgraded: false,
    };
  }

  // Local SQLite ACID transaction (atomic email uniqueness + upgrade + 100-seat paid cap)
  const db = getSqliteDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const existingPaid = db
      .prepare("SELECT id FROM paid_waitlist WHERE email = ?")
      .get(normalizedEmail);
    if (existingPaid) {
      const stats = getSqliteStats(db);
      db.exec("ROLLBACK");
      throw new DuplicateEmailError("founding_cohort", stats);
    }

    const existingFree = db
      .prepare("SELECT * FROM free_waitlist WHERE email = ?")
      .get(normalizedEmail);
    if (existingFree && input.tier === "waitlist") {
      const stats = getSqliteStats(db);
      db.exec("ROLLBACK");
      throw new DuplicateEmailError("waitlist", stats);
    }

    const publicId = crypto.randomUUID();

    if (input.tier === "founding_cohort") {
      const paidCountRow = db
        .prepare(
          "SELECT COALESCE(MAX(seat_number), 0) AS max_seat, COUNT(*) AS cnt FROM paid_waitlist"
        )
        .get();
      const currentPaidCount = Number(paidCountRow?.cnt ?? 0);
      const nextSeat =
        Math.max(Number(paidCountRow?.max_seat ?? 0), currentPaidCount) + 1;

      if (currentPaidCount >= FOUNDING_CAP || nextSeat > FOUNDING_CAP) {
        const stats = getSqliteStats(db);
        db.exec("ROLLBACK");
        throw new FoundingCapReachedError(stats);
      }

      db.prepare(
        `INSERT INTO paid_waitlist (
          public_id, seat_number, email, source, amount_cents, currency,
          use_case, bottleneck, frustration, ask_answered_at,
          referrer, utm_source, utm_medium, utm_campaign,
          payment_provider, rc_app_user_id, rc_product_id, rc_entitlement_id, rc_store, rc_sandbox, paid_at,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, 500, 'usd', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        publicId,
        nextSeat,
        normalizedEmail,
        input.source,
        input.ask?.useCase ?? existingFree?.use_case ?? null,
        input.ask?.bottleneck ?? existingFree?.bottleneck ?? null,
        input.ask?.frustration ?? existingFree?.frustration ?? null,
        input.ask?.answeredAt ?? existingFree?.ask_answered_at ?? null,
        input.attribution?.referrer ?? existingFree?.referrer ?? null,
        input.attribution?.utmSource ?? existingFree?.utm_source ?? null,
        input.attribution?.utmMedium ?? existingFree?.utm_medium ?? null,
        input.attribution?.utmCampaign ?? existingFree?.utm_campaign ?? null,
        input.payment?.provider ?? "revenuecat",
        input.payment?.appUserId ?? null,
        input.payment?.productId ?? null,
        input.payment?.entitlementId ?? null,
        input.payment?.store ?? null,
        input.payment?.sandbox != null ? (input.payment.sandbox ? 1 : 0) : null,
        input.payment?.paidAt ?? now,
        now,
        now
      );

      if (existingFree) {
        db.prepare("DELETE FROM free_waitlist WHERE id = ?").run(existingFree.id);
      }

      const createdRow = db
        .prepare("SELECT * FROM paid_waitlist WHERE public_id = ?")
        .get(publicId)!;
      const stats = getSqliteStats(db);
      db.exec("COMMIT");

      return {
        record: mapSqlRow(createdRow, "founding_cohort"),
        stats,
        created: !existingFree,
        upgraded: Boolean(existingFree),
      };
    }

    db.prepare(
      `INSERT INTO free_waitlist (
        public_id, email, source,
        use_case, bottleneck, frustration, ask_answered_at,
        referrer, utm_source, utm_medium, utm_campaign,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      publicId,
      normalizedEmail,
      input.source,
      input.ask?.useCase ?? null,
      input.ask?.bottleneck ?? null,
      input.ask?.frustration ?? null,
      input.ask?.answeredAt ?? null,
      input.attribution?.referrer ?? null,
      input.attribution?.utmSource ?? null,
      input.attribution?.utmMedium ?? null,
      input.attribution?.utmCampaign ?? null,
      now,
      now
    );

    const createdRow = db
      .prepare("SELECT * FROM free_waitlist WHERE public_id = ?")
      .get(publicId)!;
    const stats = getSqliteStats(db);
    db.exec("COMMIT");

    return {
      record: mapSqlRow(createdRow, "waitlist"),
      stats,
      created: true,
      upgraded: false,
    };
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // Ignore rollback if transaction already ended
    }
    throw err;
  }
}

/**
 * Upgrade an existing free-waitlist user into the paid Founding Cohort,
 * removing their record from free_waitlist and inserting into paid_waitlist atomically.
 */
export async function upgradeWaitlistUser(input: {
  email: string;
  source?: string;
  ask?: AskProfile | null;
  attribution?: AttributionData | null;
  payment?: PaymentInfo | null;
}): Promise<{
  record: WaitlistRecord;
  stats: WaitlistStats;
  created: boolean;
  upgraded: boolean;
}> {
  return upsertWaitlistSignup({
    email: input.email,
    tier: "founding_cohort",
    source: input.source ?? "upgrade",
    ask: input.ask,
    attribution: input.attribution,
    payment: input.payment,
  });
}

export async function updateWaitlistAsk(input: {
  email: string;
  ask: AskProfile;
}): Promise<{ record: WaitlistRecord; stats: WaitlistStats }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const now = new Date().toISOString();

  if (hasDatabaseUrl()) {
    const db = getDrizzleDb();
    const [paidRow] = await db
      .select()
      .from(paidWaitlist)
      .where(eq(paidWaitlist.email, normalizedEmail))
      .limit(1);

    if (paidRow) {
      const [updated] = await db
        .update(paidWaitlist)
        .set({
          useCase: input.ask.useCase ?? paidRow.useCase,
          bottleneck: input.ask.bottleneck ?? paidRow.bottleneck,
          frustration: input.ask.frustration ?? paidRow.frustration,
          askAnsweredAt: input.ask.answeredAt
            ? new Date(input.ask.answeredAt)
            : new Date(),
          updatedAt: new Date(),
        })
        .where(eq(paidWaitlist.email, normalizedEmail))
        .returning();
      return {
        record: mapDrizzlePaidRow(updated),
        stats: await getDrizzleStats(),
      };
    }

    const [freeRow] = await db
      .select()
      .from(freeWaitlist)
      .where(eq(freeWaitlist.email, normalizedEmail))
      .limit(1);

    if (freeRow) {
      const [updated] = await db
        .update(freeWaitlist)
        .set({
          useCase: input.ask.useCase ?? freeRow.useCase,
          bottleneck: input.ask.bottleneck ?? freeRow.bottleneck,
          frustration: input.ask.frustration ?? freeRow.frustration,
          askAnsweredAt: input.ask.answeredAt
            ? new Date(input.ask.answeredAt)
            : new Date(),
          updatedAt: new Date(),
        })
        .where(eq(freeWaitlist.email, normalizedEmail))
        .returning();
      return {
        record: mapDrizzleFreeRow(updated),
        stats: await getDrizzleStats(),
      };
    }

    const created = await upsertWaitlistSignup({
      email: normalizedEmail,
      tier: "waitlist",
      source: "ask_funnel",
      ask: input.ask,
    });
    return { record: created.record, stats: created.stats };
  }

  if (hasSupabaseConfig()) {
    const encoded = encodeURIComponent(normalizedEmail);
    const [paidRows, freeRows] = await Promise.all([
      supabaseFetch<Record<string, unknown>[]>(
        `paid_waitlist?email=eq.${encoded}&select=*`
      ),
      supabaseFetch<Record<string, unknown>[]>(
        `free_waitlist?email=eq.${encoded}&select=*`
      ),
    ]);

    const targetTable =
      paidRows.length > 0
        ? "paid_waitlist"
        : freeRows.length > 0
          ? "free_waitlist"
          : null;

    if (!targetTable) {
      const created = await upsertWaitlistSignup({
        email: normalizedEmail,
        tier: "waitlist",
        source: "ask_funnel",
        ask: input.ask,
      });
      return { record: created.record, stats: created.stats };
    }

    const existing = mapSqlRow(
      targetTable === "paid_waitlist" ? paidRows[0] : freeRows[0],
      targetTable === "paid_waitlist" ? "founding_cohort" : "waitlist"
    );
    const updatedRows = await supabaseFetch<Record<string, unknown>[]>(
      `${targetTable}?email=eq.${encoded}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          use_case: input.ask.useCase ?? existing.ask?.useCase ?? null,
          bottleneck: input.ask.bottleneck ?? existing.ask?.bottleneck ?? null,
          frustration:
            input.ask.frustration ?? existing.ask?.frustration ?? null,
          ask_answered_at: input.ask.answeredAt ?? now,
          updated_at: now,
        }),
      }
    );
    return {
      record: mapSqlRow(
        updatedRows[0],
        targetTable === "paid_waitlist" ? "founding_cohort" : "waitlist"
      ),
      stats: await getWaitlistStats(),
    };
  }

  const db = getSqliteDb();
  const paidRow = db
    .prepare("SELECT * FROM paid_waitlist WHERE email = ?")
    .get(normalizedEmail);
  const freeRow = paidRow
    ? undefined
    : db
        .prepare("SELECT * FROM free_waitlist WHERE email = ?")
        .get(normalizedEmail);

  if (!paidRow && !freeRow) {
    const created = await upsertWaitlistSignup({
      email: normalizedEmail,
      tier: "waitlist",
      source: "ask_funnel",
      ask: input.ask,
    });
    return { record: created.record, stats: created.stats };
  }

  const targetTable = paidRow ? "paid_waitlist" : "free_waitlist";
  const targetTier: WaitlistTier = paidRow ? "founding_cohort" : "waitlist";
  const existing = mapSqlRow((paidRow ?? freeRow)!, targetTier);

  db.prepare(
    `UPDATE ${targetTable}
     SET use_case = ?, bottleneck = ?, frustration = ?, ask_answered_at = ?, updated_at = ?
     WHERE email = ?`
  ).run(
    input.ask.useCase ?? existing.ask?.useCase ?? null,
    input.ask.bottleneck ?? existing.ask?.bottleneck ?? null,
    input.ask.frustration ?? existing.ask?.frustration ?? null,
    input.ask.answeredAt ?? now,
    now,
    normalizedEmail
  );

  const updatedRow = db
    .prepare(`SELECT * FROM ${targetTable} WHERE email = ?`)
    .get(normalizedEmail)!;

  return {
    record: mapSqlRow(updatedRow, targetTier),
    stats: getSqliteStats(db),
  };
}

export async function listWaitlistSignups(filters: {
  tier?: "all" | WaitlistTier;
  search?: string;
} = {}): Promise<{ entries: WaitlistRecord[]; stats: WaitlistStats }> {
  const tierFilter = filters.tier ?? "all";
  const q = filters.search?.trim().toLowerCase() || "";

  let records: WaitlistRecord[];
  let stats: WaitlistStats;

  if (hasDatabaseUrl()) {
    const db = getDrizzleDb();
    const [paidRows, freeRows] = await Promise.all([
      db.select().from(paidWaitlist).orderBy(desc(paidWaitlist.createdAt)),
      db.select().from(freeWaitlist).orderBy(desc(freeWaitlist.createdAt)),
    ]);
    records = [
      ...paidRows.map(mapDrizzlePaidRow),
      ...freeRows.map(mapDrizzleFreeRow),
    ];
    stats = computeStatsFromRows(
      records.map((r) => ({
        tier: r.tier,
        useCase: r.ask?.useCase,
        bottleneck: r.ask?.bottleneck,
        askAnsweredAt: r.ask?.answeredAt,
      }))
    );
  } else if (hasSupabaseConfig()) {
    records = await fetchSupabaseRecords();
    stats = computeStatsFromRows(
      records.map((r) => ({
        tier: r.tier,
        useCase: r.ask?.useCase,
        bottleneck: r.ask?.bottleneck,
        askAnsweredAt: r.ask?.answeredAt,
      }))
    );
  } else {
    const db = getSqliteDb();
    const paidRows = db
      .prepare("SELECT * FROM paid_waitlist ORDER BY created_at DESC")
      .all();
    const freeRows = db
      .prepare("SELECT * FROM free_waitlist ORDER BY created_at DESC")
      .all();
    records = [
      ...paidRows.map((row) => mapSqlRow(row, "founding_cohort")),
      ...freeRows.map((row) => mapSqlRow(row, "waitlist")),
    ];
    stats = getSqliteStats(db);
  }

  records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const filtered = records.filter((entry) => {
    if (tierFilter !== "all" && entry.tier !== tierFilter) return false;
    if (q) {
      const hay = [
        entry.email,
        entry.source,
        entry.ask?.useCase,
        entry.ask?.bottleneck,
        entry.ask?.frustration,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return { entries: filtered, stats };
}
