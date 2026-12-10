import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DrizzleDb = PostgresJsDatabase<typeof schema>;

declare global {
  var __openloomSqlClient: ReturnType<typeof postgres> | undefined;
  var __openloomDrizzleDb: DrizzleDb | undefined;
  var __openloomDbUrl: string | undefined;
}

export function getConfiguredDatabaseUrl(): string | null {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw || raw.includes("[YOUR-PASSWORD]")) {
    return null;
  }
  return raw;
}

export function hasDatabaseUrl(): boolean {
  return getConfiguredDatabaseUrl() !== null;
}

export function getDrizzleDb(): DrizzleDb {
  const url = getConfiguredDatabaseUrl();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured with a database password."
    );
  }

  if (globalThis.__openloomDrizzleDb && globalThis.__openloomDbUrl === url) {
    return globalThis.__openloomDrizzleDb;
  }

  if (globalThis.__openloomSqlClient) {
    void globalThis.__openloomSqlClient.end({ timeout: 2 }).catch(() => undefined);
  }

  // Supabase shared transaction-mode pooler (port 6543) requires prepare: false
  const client = postgres(url, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    ssl: "require",
  });

  const db = drizzle(client, { schema });
  globalThis.__openloomSqlClient = client;
  globalThis.__openloomDrizzleDb = db;
  globalThis.__openloomDbUrl = url;
  return db;
}

export { schema };
