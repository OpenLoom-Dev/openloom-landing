import crypto from "node:crypto";

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 25;
const rateBuckets = new Map<string, number[]>();

export const ADMIN_COOKIE_NAME = "openloom_admin";

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() ||
    "unknown"
  );
}

export function checkRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const timestamps = (rateBuckets.get(key) ?? []).filter((ts) => ts > cutoff);

  if (timestamps.length >= RATE_MAX_REQUESTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000)
    );
    rateBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  // Prevent unbounded map growth across long-lived processes
  if (rateBuckets.size > 5000) {
    for (const [k, list] of rateBuckets.entries()) {
      if (list.every((ts) => ts <= cutoff)) {
        rateBuckets.delete(k);
      }
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function signAdminCookieValue(secret: string): string {
  const expiresAt = String(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const sig = crypto
    .createHmac("sha256", secret)
    .update(expiresAt)
    .digest("hex");
  return `${expiresAt}.${sig}`;
}

export function verifyAdminCookieValue(
  cookieValue: string,
  secret: string
): boolean {
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return false;
  const [expiresAtStr, sig] = parts;
  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(expiresAtStr)
    .digest("hex");
  return timingSafeMatch(sig, expected);
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.WAITLIST_ADMIN_TOKEN);
}

function parseCookies(cookieHeader: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function isAuthorizedAdminRequest(request: Request): boolean {
  const secret = process.env.WAITLIST_ADMIN_TOKEN;
  if (!secret) return false;

  const authHeader = request.headers.get("authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const candidate = authHeader.slice(7).trim();
    if (timingSafeMatch(candidate, secret)) return true;
  }

  const cookieHeader = request.headers.get("cookie") || "";
  if (cookieHeader) {
    const cookies = parseCookies(cookieHeader);
    const cookieToken = cookies[ADMIN_COOKIE_NAME];
    if (cookieToken && verifyAdminCookieValue(cookieToken, secret)) {
      return true;
    }
  }

  return false;
}

export function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = value == null ? "" : String(value);
  // Neutralize spreadsheet formula triggers before CSV quoting
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}
