import type { WaitlistRecord, WaitlistStats } from "./types";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getConfiguredResendKey(): string | null {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key || key === "re_xxxxxxxxx" || key.includes("[YOUR-")) {
    return null;
  }
  return key;
}

export function isResendConfigured(): boolean {
  return getConfiguredResendKey() !== null;
}

function buildWaitlistEmail(
  record: WaitlistRecord,
  stats: WaitlistStats
): { subject: string; text: string; html: string } {
  const isFounding = record.tier === "founding_cohort";

  if (isFounding) {
    const subject = `OpenLoom Founding Cohort reserved ($5)`;
    const text = [
      "Your OpenLoom Founding Cohort reservation is confirmed.",
      "",
      "What is included:",
      "- Early v1 access ahead of the normal waitlist",
      "- 2 months of OpenLoom Pro Studio (unlimited worker models per stage)",
      "- Pre-connected free models plus custom API keys per pass",
      "",
      `Remaining Founding Cohort seats: ${stats.foundingRemaining} of ${stats.foundingCap}.`,
      "We only email when Founding Cohort onboarding opens.",
    ].join("\n");

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0e0f12; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px;">
        <div style="font-size: 12px; font-family: ui-monospace, SFMono-Regular, monospace; color: #1d4ed8; font-weight: 600; letter-spacing: 0.04em;">OPENLOOM FOUNDING COHORT · $5</div>
        <h1 style="font-size: 22px; margin: 10px 0 8px; color: #0e0f12;">Founding Cohort reserved</h1>
        <p style="font-size: 14px; line-height: 1.55; color: #5b6068; margin: 0 0 18px;">
          Your reservation for <strong>${escapeHtml(record.email)}</strong> is locked in for v1 launch.
        </p>
        <div style="background: #fafafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px;">
          <div style="font-size: 13.5px; line-height: 1.6; color: #0e0f12;">
            • Early v1 access ahead of the normal waitlist<br/>
            • 2 months of OpenLoom Pro Studio (unlimited worker models per stage)<br/>
            • Pre-connected free models plus custom API keys per pass
          </div>
        </div>
        <p style="font-size: 12.5px; color: #5b6068; margin: 0;">
          We only email when Founding Cohort onboarding opens.
        </p>
      </div>
    `.trim();

    return { subject, text, html };
  }

  const subject = "You are on the OpenLoom Private Beta waitlist";
  const text = [
    "You are on the OpenLoom Private Beta waitlist.",
    "",
    "When v1 opens, enter your API key once (or choose built-in free models) and run Architect, UI/UX, Core Coding, and Security Audit with zero open ports.",
    "",
    stats.foundingRemaining > 0
      ? `Want earlier v1 access than the normal waitlist plus 2 months Pro Studio ($5)? ${stats.foundingRemaining} of ${stats.foundingCap} Founding Cohort spots remain open.`
      : "We will email you as soon as Private Beta onboarding opens.",
  ].join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #0e0f12; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px;">
      <div style="font-size: 12px; font-family: ui-monospace, SFMono-Regular, monospace; color: #116b3a; font-weight: 600; letter-spacing: 0.04em;">OPENLOOM PRIVATE BETA · $0</div>
      <h1 style="font-size: 22px; margin: 10px 0 8px; color: #0e0f12;">Private Beta waitlist confirmed</h1>
      <p style="font-size: 14px; line-height: 1.55; color: #5b6068; margin: 0 0 18px;">
        Your email <strong>${escapeHtml(record.email)}</strong> is queued for Private Beta access when OpenLoom v1 launches.
      </p>
      <div style="background: #fafafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 14px 16px; margin-bottom: 18px;">
        <div style="font-size: 13.5px; line-height: 1.6; color: #0e0f12;">
          Enter your API key once (or pick built-in free models) to run Architect, UI/UX, Core Coding, and Security Audit with zero open ports.
        </div>
      </div>
      <p style="font-size: 12.5px; color: #5b6068; margin: 0;">
        ${
          stats.foundingRemaining > 0
            ? `${escapeHtml(String(stats.foundingRemaining))} of ${escapeHtml(String(stats.foundingCap))} Founding Cohort seats ($5 · 2 months Pro) remain available.`
            : "We only email when Private Beta onboarding opens."
        }
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function sendResendWaitlistEmail(
  record: WaitlistRecord,
  stats: WaitlistStats
): Promise<{ sent: boolean; id?: string; error?: string }> {
  const resendKey = getConfiguredResendKey();
  if (!resendKey) {
    return { sent: false, error: "RESEND_API_KEY is not configured." };
  }

  const fromAddress =
    process.env.WAITLIST_FROM_EMAIL?.trim() || "OpenLoom <onboarding@resend.dev>";
  const replyTo = process.env.WAITLIST_REPLY_TO_EMAIL?.trim();
  const { subject, text, html } = buildWaitlistEmail(record, stats);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: fromAddress,
        to: [record.email],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject,
        text,
        html,
      }),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      console.warn(
        `[waitlist-mailer] Resend API error ${res.status}: ${bodyText}`
      );
      return { sent: false, error: `Resend HTTP ${res.status}` };
    }

    const data = (await res.json().catch(() => null)) as { id?: string } | null;
    return { sent: true, id: data?.id };
  } catch (err) {
    console.warn("[waitlist-mailer] Resend request failed:", err);
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Resend request failed.",
    };
  }
}

export async function dispatchWaitlistIntegrations(
  eventType: "signup" | "ask_updated",
  record: WaitlistRecord,
  stats: WaitlistStats,
  options: { isNewOrUpgraded?: boolean } = {}
): Promise<void> {
  const tasks: Promise<unknown>[] = [];

  const webhookUrl = process.env.WAITLIST_WEBHOOK_URL;
  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ eventType, record, stats }),
      }).catch(() => undefined)
    );
  }

  if (options.isNewOrUpgraded && eventType === "signup") {
    tasks.push(sendResendWaitlistEmail(record, stats));
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}
