import {
  isAuthorizedAdminRequest,
  sanitizeCsvCell,
} from "@/lib/waitlist/security";
import { listWaitlistSignups } from "@/lib/waitlist/store";

export async function GET(request: Request) {
  if (!isAuthorizedAdminRequest(request)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { entries } = await listWaitlistSignups();

  const header = [
    "spot_number",
    "email",
    "tier",
    "founding_number",
    "source",
    "use_case",
    "bottleneck",
    "frustration",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "referrer",
    "payment_provider",
    "rc_app_user_id",
    "rc_product_id",
    "rc_store",
    "rc_sandbox",
    "paid_at",
    "created_at",
    "updated_at",
  ].join(",");

  const rows = entries.map((entry) =>
    [
      sanitizeCsvCell(entry.spotNumber),
      sanitizeCsvCell(entry.email),
      sanitizeCsvCell(entry.tier),
      sanitizeCsvCell(entry.foundingNumber),
      sanitizeCsvCell(entry.source),
      sanitizeCsvCell(entry.ask?.useCase),
      sanitizeCsvCell(entry.ask?.bottleneck),
      sanitizeCsvCell(entry.ask?.frustration),
      sanitizeCsvCell(entry.attribution?.utmSource),
      sanitizeCsvCell(entry.attribution?.utmMedium),
      sanitizeCsvCell(entry.attribution?.utmCampaign),
      sanitizeCsvCell(entry.attribution?.referrer),
      sanitizeCsvCell(entry.payment?.provider),
      sanitizeCsvCell(entry.payment?.appUserId),
      sanitizeCsvCell(entry.payment?.productId),
      sanitizeCsvCell(entry.payment?.store),
      sanitizeCsvCell(
        entry.payment?.sandbox == null ? "" : String(entry.payment.sandbox)
      ),
      sanitizeCsvCell(entry.payment?.paidAt),
      sanitizeCsvCell(entry.createdAt),
      sanitizeCsvCell(entry.updatedAt),
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");

  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="openloom-waitlist.csv"',
      "Cache-Control": "no-store",
    },
  });
}
