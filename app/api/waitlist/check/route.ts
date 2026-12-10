import { checkRateLimit, getClientIp } from "@/lib/waitlist/security";
import { checkWaitlistEmail } from "@/lib/waitlist/store";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`waitlist_check:${ip}`);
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

  const rawEmail = (payload as Record<string, unknown>).email;
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    return Response.json(
      { error: "Enter a valid email address." },
      { status: 400 }
    );
  }

  try {
    const result = await checkWaitlistEmail(email);
    return Response.json(
      {
        exists: result.exists,
        inFreeWaitlist: result.inFreeWaitlist,
        inPaidWaitlist: result.inPaidWaitlist,
        stats: {
          totalCount: result.stats.totalCount,
          waitlistCount: result.stats.waitlistCount,
          foundingCount: result.stats.foundingCount,
          foundingCap: result.stats.foundingCap,
          foundingRemaining: result.stats.foundingRemaining,
        },
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    return Response.json(
      { error: "Could not verify waitlist email. Please try again." },
      { status: 500 }
    );
  }
}
