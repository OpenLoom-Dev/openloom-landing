import { isAuthorizedAdminRequest } from "@/lib/waitlist/security";
import {
  getStorageBackendName,
  listWaitlistSignups,
} from "@/lib/waitlist/store";
import type { WaitlistTier } from "@/lib/waitlist/types";

export async function GET(request: Request) {
  if (!isAuthorizedAdminRequest(request)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawTier = searchParams.get("tier");
  const tier: "all" | WaitlistTier =
    rawTier === "waitlist" || rawTier === "founding_cohort" ? rawTier : "all";
  const search = searchParams.get("q") || "";

  const { entries, stats } = await listWaitlistSignups({ tier, search });

  return Response.json({
    backend: getStorageBackendName(),
    stats,
    entries,
  });
}
