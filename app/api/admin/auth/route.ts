import crypto from "node:crypto";
import {
  ADMIN_COOKIE_NAME,
  checkRateLimit,
  getClientIp,
  isAdminConfigured,
  isAuthorizedAdminRequest,
  signAdminCookieValue,
} from "@/lib/waitlist/security";

export async function GET(request: Request) {
  return Response.json({
    configured: isAdminConfigured(),
    authenticated: isAuthorizedAdminRequest(request),
  });
}

export async function POST(request: Request) {
  const secret = process.env.WAITLIST_ADMIN_TOKEN;
  if (!secret) {
    return Response.json(
      {
        error:
          "WAITLIST_ADMIN_TOKEN is not configured in the server environment.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const rate = checkRateLimit(`admin_login:${ip}`);
  if (!rate.allowed) {
    return Response.json(
      { error: "Too many login attempts. Wait before trying again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: { token?: unknown };
  try {
    body = (await request.json()) as { token?: unknown };
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const candidate = typeof body.token === "string" ? body.token.trim() : "";
  const a = Buffer.from(candidate);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return Response.json({ error: "Invalid admin token." }, { status: 401 });
  }

  const cookieValue = encodeURIComponent(signAdminCookieValue(secret));
  const secureFlag = process.env.NODE_ENV === "production" ? "; Secure" : "";

  return Response.json(
    { authenticated: true },
    {
      headers: {
        "Set-Cookie": `${ADMIN_COOKIE_NAME}=${cookieValue}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secureFlag}`,
      },
    }
  );
}

export async function DELETE() {
  return Response.json(
    { authenticated: false },
    {
      headers: {
        "Set-Cookie": `${ADMIN_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
      },
    }
  );
}
