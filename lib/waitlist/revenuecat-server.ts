import type { PaymentInfo } from "./types";

const REVENUECAT_V1_SUBSCRIBERS_URL = "https://api.revenuecat.com/v1/subscribers";

export interface RevenueCatVerificationResult {
  verified: boolean;
  sandbox?: boolean;
  productId?: string;
  entitlementId?: string;
  store?: string;
  error?: string;
}

/**
 * Verifies a client-reported RevenueCat Web Billing purchase against RevenueCat's REST API
 * when REVENUECAT_SECRET_API_KEY is configured.
 */
export async function verifyRevenueCatPurchase(
  payment: PaymentInfo | null
): Promise<RevenueCatVerificationResult> {
  if (!payment || payment.provider !== "revenuecat" || !payment.appUserId) {
    return {
      verified: false,
      error: "Complete RevenueCat checkout before reserving Founding Cohort.",
    };
  }

  const secretKey = process.env.REVENUECAT_SECRET_API_KEY?.trim();
  if (!secretKey) {
    // No server secret key configured yet; rely on the client SDK checkout record.
    return {
      verified: true,
      sandbox: payment.sandbox,
      productId: payment.productId,
      entitlementId: payment.entitlementId,
      store: payment.store,
    };
  }

  const targetEntitlement =
    process.env.NEXT_PUBLIC_REVENUECAT_ENTITLEMENT_ID?.trim() || "openloom_pro";

  try {
    const res = await fetch(
      `${REVENUECAT_V1_SUBSCRIBERS_URL}/${encodeURIComponent(payment.appUserId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    );

    if (!res.ok) {
      return {
        verified: false,
        error: "Could not verify your RevenueCat purchase. Please retry.",
      };
    }

    const body = (await res.json()) as {
      subscriber?: {
        entitlements?: Record<
          string,
          { expires_date?: string | null; product_identifier?: string }
        >;
        subscriptions?: Record<
          string,
          { expires_date?: string | null; is_sandbox?: boolean; store?: string }
        >;
        non_subscriptions?: Record<
          string,
          Array<{ is_sandbox?: boolean; store?: string }>
        >;
      };
    };

    const subscriber = body.subscriber;
    if (!subscriber) {
      return {
        verified: false,
        error: "RevenueCat subscriber record not found for this purchase.",
      };
    }

    const nowMs = Date.now();
    const entitlements = subscriber.entitlements ?? {};
    const matchedEntitlement =
      entitlements[targetEntitlement] ?? Object.values(entitlements)[0];
    const matchedEntitlementKey = entitlements[targetEntitlement]
      ? targetEntitlement
      : Object.keys(entitlements)[0];

    const entitlementActive = Boolean(
      matchedEntitlement &&
        (!matchedEntitlement.expires_date ||
          Date.parse(matchedEntitlement.expires_date) > nowMs)
    );

    const activeSubEntry = Object.entries(subscriber.subscriptions ?? {}).find(
      ([, sub]) => !sub.expires_date || Date.parse(sub.expires_date) > nowMs
    );
    const nonSubEntry = Object.entries(
      subscriber.non_subscriptions ?? {}
    ).find(([, txList]) => txList.length > 0);

    if (!entitlementActive && !activeSubEntry && !nonSubEntry) {
      return {
        verified: false,
        error: "No active RevenueCat purchase or entitlement found.",
      };
    }

    const productId =
      matchedEntitlement?.product_identifier ??
      activeSubEntry?.[0] ??
      nonSubEntry?.[0] ??
      payment.productId;
    const subMeta = productId ? subscriber.subscriptions?.[productId] : undefined;
    const nonSubMeta = productId
      ? subscriber.non_subscriptions?.[productId]?.[0]
      : undefined;

    return {
      verified: true,
      sandbox:
        subMeta?.is_sandbox ?? nonSubMeta?.is_sandbox ?? payment.sandbox,
      productId,
      entitlementId: matchedEntitlementKey ?? payment.entitlementId,
      store: subMeta?.store ?? nonSubMeta?.store ?? payment.store,
    };
  } catch {
    return {
      verified: false,
      error: "Unable to reach RevenueCat verification API. Please try again.",
    };
  }
}
