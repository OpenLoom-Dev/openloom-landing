import { dispatchWaitlistIntegrations } from "@/lib/waitlist/mailer";
import { verifyRevenueCatPurchase } from "@/lib/waitlist/revenuecat-server";
import {
  checkRateLimit,
  getClientIp,
  isAuthorizedAdminRequest,
} from "@/lib/waitlist/security";
import {
  DuplicateEmailError,
  FoundingCapReachedError,
  getWaitlistStats,
  listWaitlistSignups,
  updateWaitlistAsk,
  upgradeWaitlistUser,
  upsertWaitlistSignup,
} from "@/lib/waitlist/store";
import {
  VALID_BOTTLENECKS,
  VALID_USE_CASES,
  type AskBottleneck,
  type AskProfile,
  type AskUseCase,
  type AttributionData,
  type PaymentInfo,
  type WaitlistRecord,
  type WaitlistTier,
} from "@/lib/waitlist/types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeAsk(input: unknown): AskProfile | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const ask: AskProfile = { answeredAt: new Date().toISOString() };

  if (
    typeof raw.useCase === "string" &&
    VALID_USE_CASES.has(raw.useCase as AskUseCase)
  ) {
    ask.useCase = raw.useCase as AskUseCase;
  }
  if (
    typeof raw.bottleneck === "string" &&
    VALID_BOTTLENECKS.has(raw.bottleneck as AskBottleneck)
  ) {
    ask.bottleneck = raw.bottleneck as AskBottleneck;
  }
  if (typeof raw.frustration === "string") {
    const clean = raw.frustration.trim().slice(0, 300);
    if (clean) ask.frustration = clean;
  }

  return ask;
}

function sanitizeAttribution(input: unknown): AttributionData | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  const cleanStr = (v: unknown) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : undefined;

  const attribution: AttributionData = {
    referrer: cleanStr(raw.referrer),
    utmSource: cleanStr(raw.utmSource),
    utmMedium: cleanStr(raw.utmMedium),
    utmCampaign: cleanStr(raw.utmCampaign),
  };

  if (
    !attribution.referrer &&
    !attribution.utmSource &&
    !attribution.utmMedium &&
    !attribution.utmCampaign
  ) {
    return null;
  }
  return attribution;
}

function sanitizePayment(input: unknown): PaymentInfo | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Record<string, unknown>;
  if (raw.provider !== "revenuecat") return null;

  const cleanStr = (v: unknown, maxLen = 128) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, maxLen) : undefined;
  const appUserId = cleanStr(raw.appUserId, 200);
  if (!appUserId) return null;

  return {
    provider: "revenuecat",
    appUserId,
    productId: cleanStr(raw.productId),
    entitlementId: cleanStr(raw.entitlementId),
    store: cleanStr(raw.store, 40),
    sandbox: typeof raw.sandbox === "boolean" ? raw.sandbox : undefined,
    paidAt: cleanStr(raw.paidAt, 48) || new Date().toISOString(),
  };
}

function sanitizePublicEntry(record: WaitlistRecord) {
  return {
    email: record.email,
    tier: record.tier,
    spotNumber: record.spotNumber,
    foundingNumber: record.foundingNumber,
    ask: record.ask ?? null,
    payment: record.payment ?? null,
    createdAt: record.createdAt,
  };
}

export async function GET(request: Request) {
  if (isAuthorizedAdminRequest(request)) {
    const { entries, stats } = await listWaitlistSignups();
    return Response.json({ stats, entries });
  }

  const stats = await getWaitlistStats();
  // Expose only non-PII counters publicly
  return Response.json(
    {
      stats: {
        totalCount: stats.totalCount,
        waitlistCount: stats.waitlistCount,
        foundingCount: stats.foundingCount,
        foundingCap: stats.foundingCap,
        foundingRemaining: stats.foundingRemaining,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`waitlist_post:${ip}`);
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many attempts. Wait a moment before retrying." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;

  // Silent honeypot reject if hidden anti-bot field was filled
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    const stats = await getWaitlistStats();
    return Response.json({ accepted: true, stats }, { status: 202 });
  }

  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return Response.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  const tier: WaitlistTier =
    body.tier === "founding_cohort" ? "founding_cohort" : "waitlist";
  const source =
    typeof body.source === "string" && body.source.trim()
      ? body.source.trim().slice(0, 64)
      : "web";
  const ask = sanitizeAsk(body.ask);
  const attribution = sanitizeAttribution(body.attribution);
  let verifiedPayment = sanitizePayment(body.payment);

  if (tier === "founding_cohort") {
    const verification = await verifyRevenueCatPurchase(verifiedPayment);
    if (!verification.verified) {
      return Response.json(
        {
          error:
            verification.error ||
            "RevenueCat payment verification failed. Please retry checkout.",
          code: "PAYMENT_UNVERIFIED",
        },
        { status: 402 }
      );
    }
    if (verifiedPayment) {
      verifiedPayment = {
        ...verifiedPayment,
        productId: verification.productId ?? verifiedPayment.productId,
        entitlementId:
          verification.entitlementId ?? verifiedPayment.entitlementId,
        store: verification.store ?? verifiedPayment.store,
        sandbox: verification.sandbox ?? verifiedPayment.sandbox,
      };
    }
  }

  try {
    const signupInput = {
      email,
      source,
      ask,
      attribution,
      payment: verifiedPayment,
    };
    const { record, stats, created, upgraded } =
      tier === "founding_cohort"
        ? await upgradeWaitlistUser(signupInput)
        : await upsertWaitlistSignup({ ...signupInput, tier });

    await dispatchWaitlistIntegrations("signup", record, stats, {
      isNewOrUpgraded: created || upgraded,
    });

    return Response.json(
      {
        upgraded,
        entry: sanitizePublicEntry(record),
        stats: {
          totalCount: stats.totalCount,
          waitlistCount: stats.waitlistCount,
          foundingCount: stats.foundingCount,
          foundingCap: stats.foundingCap,
          foundingRemaining: stats.foundingRemaining,
        },
      },
      { status: created ? 201 : 200 }
    );
  } catch (err) {
    if (err instanceof DuplicateEmailError) {
      return Response.json(
        {
          error: err.message,
          code: "DUPLICATE_EMAIL",
          existingTier: err.existingTier,
          stats: {
            totalCount: err.stats.totalCount,
            waitlistCount: err.stats.waitlistCount,
            foundingCount: err.stats.foundingCount,
            foundingCap: err.stats.foundingCap,
            foundingRemaining: err.stats.foundingRemaining,
          },
        },
        { status: 409 }
      );
    }
    if (err instanceof FoundingCapReachedError) {
      return Response.json(
        {
          error: err.message,
          code: "FOUNDING_CAP_REACHED",
          stats: {
            totalCount: err.stats.totalCount,
            waitlistCount: err.stats.waitlistCount,
            foundingCount: err.stats.foundingCount,
            foundingCap: err.stats.foundingCap,
            foundingRemaining: err.stats.foundingRemaining,
          },
        },
        { status: 409 }
      );
    }
    return Response.json(
      { error: "Could not save waitlist registration. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`waitlist_patch:${ip}`);
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many requests. Wait a moment before retrying." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return Response.json(
      { error: "Valid email is required." },
      { status: 400 }
    );
  }

  const ask = sanitizeAsk(body.ask);
  if (!ask) {
    return Response.json(
      { error: "ASK profile fields are required." },
      { status: 400 }
    );
  }

  const { record, stats } = await updateWaitlistAsk({ email, ask });
  await dispatchWaitlistIntegrations("ask_updated", record, stats);

  return Response.json({
    entry: sanitizePublicEntry(record),
    stats: {
      totalCount: stats.totalCount,
      waitlistCount: stats.waitlistCount,
      foundingCount: stats.foundingCount,
      foundingCap: stats.foundingCap,
      foundingRemaining: stats.foundingRemaining,
    },
  });
}
