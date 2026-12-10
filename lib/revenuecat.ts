import {
  ErrorCode,
  LogLevel,
  PackageType,
  Purchases,
  PurchasesError,
  type CustomerInfo,
  type EntitlementInfo,
  type Offering,
  type Package,
} from "@revenuecat/purchases-js";

export const REVENUECAT_API_KEY =
  process.env.NEXT_PUBLIC_REVENUECAT_API_KEY?.trim() || "";

export const IS_TEST_KEY = REVENUECAT_API_KEY.startsWith("test_");
export const IS_LIVE_KEY = Boolean(REVENUECAT_API_KEY) && !IS_TEST_KEY;

export const ENTITLEMENT_ID =
  process.env.NEXT_PUBLIC_REVENUECAT_ENTITLEMENT_ID || "openloom_pro";

export const OFFERING_ID =
  process.env.NEXT_PUBLIC_REVENUECAT_OFFERING_ID || "";

const ANON_KEY = "openloom.rc_anon_id.v1";

export interface FoundingOfferingSnapshot {
  ready: boolean;
  isSandbox: boolean;
  available: boolean;
  offering: Offering | null;
  foundingPackage: Package | null;
  priceLabel: string;
  billingLabel: string;
  packageId: string | null;
  error: string;
}

export interface CustomerSubscriptionSnapshot {
  isActive: boolean;
  isSandbox: boolean;
  entitlementId: string | null;
  entitlement: EntitlementInfo | null;
  productId: string | null;
  store: string | null;
  willRenew: boolean;
  expirationDate: string | null;
  managementURL: string | null;
  appUserId: string;
}

export interface FoundingPurchaseOutcome {
  status: "purchased" | "cancelled";
  customerInfo: CustomerInfo;
  appUserId: string;
  productId: string | null;
  entitlementId: string | null;
  store: string | null;
  isSandbox: boolean;
  managementURL: string | null;
}

function resolveAppUserId(preferredEmail?: string): string {
  const cleanEmail = preferredEmail?.trim().toLowerCase();
  if (cleanEmail) return cleanEmail;

  if (typeof window !== "undefined") {
    try {
      const existing = window.localStorage.getItem(ANON_KEY);
      if (existing) return existing;
      const generated = Purchases.generateRevenueCatAnonymousAppUserId();
      window.localStorage.setItem(ANON_KEY, generated);
      return generated;
    } catch {
      // Fallback to fresh anonymous ID
    }
  }
  return Purchases.generateRevenueCatAnonymousAppUserId();
}

export async function getConfiguredPurchases(
  preferredEmail?: string
): Promise<Purchases> {
  if (typeof window === "undefined") {
    throw new Error("RevenueCat SDK runs in browser contexts only.");
  }
  if (!REVENUECAT_API_KEY) {
    throw new Error(
      "RevenueCat Web Billing API key (NEXT_PUBLIC_REVENUECAT_API_KEY) is not configured."
    );
  }

  const targetUserId = resolveAppUserId(preferredEmail);

  if (Purchases.isConfigured()) {
    const shared = Purchases.getSharedInstance();
    if (preferredEmail && shared.getAppUserId() !== targetUserId) {
      await shared.changeUser(targetUserId);
    }
    return shared;
  }

  if (process.env.NODE_ENV === "development") {
    Purchases.setLogLevel(LogLevel.Debug);
  }

  return Purchases.configure({
    apiKey: REVENUECAT_API_KEY,
    appUserId: targetUserId,
    flags: { autoCollectUTMAsMetadata: true },
  });
}

function findActiveEntitlement(
  customerInfo: CustomerInfo
): { entitlementId: string | null; entitlement: EntitlementInfo | null } {
  const activeMap = customerInfo.entitlements.active;
  const preferred = activeMap[ENTITLEMENT_ID];
  if (preferred) {
    return { entitlementId: ENTITLEMENT_ID, entitlement: preferred };
  }
  const firstEntry = Object.entries(activeMap)[0];
  if (!firstEntry) {
    return { entitlementId: null, entitlement: null };
  }
  return { entitlementId: firstEntry[0], entitlement: firstEntry[1] };
}

function pickFoundingPackage(offering: Offering): Package | null {
  const packages = offering.availablePackages;
  if (packages.length === 0) return null;

  // Prefer explicit $5 package, Founding identifier, or monthly/two-month package
  const exactFive = packages.find(
    (pkg) => pkg.product.price.amountMicros === 5_000_000
  );
  if (exactFive) return exactFive;

  const byIdentifier = packages.find((pkg) => {
    const id = pkg.identifier.toLowerCase();
    const productId = pkg.product.identifier.toLowerCase();
    return (
      id.includes("founding") ||
      id.includes("pro") ||
      productId.includes("founding") ||
      pkg.packageType === PackageType.Monthly ||
      pkg.packageType === PackageType.TwoMonth
    );
  });
  if (byIdentifier) return byIdentifier;

  return offering.monthly || offering.twoMonth || packages[0] || null;
}

function formatBillingCycle(pkg: Package): string {
  const period = pkg.product.period;
  if (!period) return "2 months Pro at launch";
  if (period.number === 1) return `per ${period.unit}`;
  return `per ${period.number} ${period.unit}s`;
}

export async function loadFoundingOffering(
  preferredEmail?: string
): Promise<FoundingOfferingSnapshot> {
  try {
    if (!REVENUECAT_API_KEY) {
      return {
        ready: true,
        isSandbox: false,
        available: false,
        offering: null,
        foundingPackage: null,
        priceLabel: "$5",
        billingLabel: "Founding Cohort + 2 months Pro Studio",
        packageId: null,
        error:
          "Set NEXT_PUBLIC_REVENUECAT_API_KEY to your live RevenueCat Web Billing key (rcb_…).",
      };
    }

    const purchases = await getConfiguredPurchases(preferredEmail);
    const isSandbox = purchases.isSandbox();
    const offerings = await purchases.getOfferings();

    const offering =
      (OFFERING_ID && offerings.all[OFFERING_ID]) ||
      offerings.current ||
      Object.values(offerings.all)[0] ||
      null;

    if (!offering) {
      return {
        ready: true,
        isSandbox,
        available: false,
        offering: null,
        foundingPackage: null,
        priceLabel: "$5",
        billingLabel: "Founding Cohort + 2 months Pro",
        packageId: null,
        error:
          "No active offering configured in RevenueCat dashboard for this API key.",
      };
    }

    const pkg = pickFoundingPackage(offering);
    if (!pkg) {
      return {
        ready: true,
        isSandbox,
        available: false,
        offering,
        foundingPackage: null,
        priceLabel: "$5",
        billingLabel: "Founding Cohort + 2 months Pro",
        packageId: null,
        error: "No purchasable package found in the active RevenueCat offering.",
      };
    }

    const isExactFive = pkg.product.price.amountMicros === 5_000_000;
    return {
      ready: true,
      isSandbox,
      available: true,
      offering,
      foundingPackage: pkg,
      priceLabel: isExactFive
        ? pkg.product.price.formattedPrice || "$5"
        : "$5",
      billingLabel: isExactFive
        ? formatBillingCycle(pkg)
        : "2 months Pro at launch",
      packageId: pkg.identifier,
      error: "",
    };
  } catch (err) {
    return {
      ready: true,
      isSandbox: IS_TEST_KEY,
      available: false,
      offering: null,
      foundingPackage: null,
      priceLabel: "$5",
      billingLabel: "Founding Cohort + 2 months Pro",
      packageId: null,
      error:
        err instanceof Error
          ? err.message
          : "Unable to load RevenueCat offerings.",
    };
  }
}

export async function purchaseFoundingSubscription(input: {
  email: string;
  source: string;
}): Promise<FoundingPurchaseOutcome> {
  const cleanEmail = input.email.trim().toLowerCase();
  const purchases = await getConfiguredPurchases(cleanEmail);
  const isSandbox = purchases.isSandbox();

  // Best-effort attribute tagging for RevenueCat customer profiles
  await purchases
    .setAttributes({
      $email: cleanEmail,
      waitlist_tier: "founding_cohort",
      signup_source: input.source,
    })
    .catch(() => undefined);

  const offerings = await purchases.getOfferings();
  const offering =
    (OFFERING_ID && offerings.all[OFFERING_ID]) ||
    offerings.current ||
    Object.values(offerings.all)[0] ||
    null;

  if (!offering) {
    throw new Error(
      "No active RevenueCat offering was found. Configure a default offering in your RevenueCat dashboard."
    );
  }

  const pkg = pickFoundingPackage(offering);
  if (!pkg) {
    throw new Error(
      "No package is attached to your RevenueCat offering. Add your $5 package in the dashboard."
    );
  }

  try {
    const result = offering.hasPaywall
      ? await purchases.presentPaywall({
          offering,
          customerEmail: cleanEmail,
          metadata: {
            source: input.source,
            waitlist_tier: "founding_cohort",
          },
        })
      : await purchases.purchase({
          rcPackage: pkg,
          customerEmail: cleanEmail,
          metadata: {
            source: input.source,
            waitlist_tier: "founding_cohort",
          },
        });

    const { entitlementId, entitlement } = findActiveEntitlement(
      result.customerInfo
    );

    return {
      status: "purchased",
      customerInfo: result.customerInfo,
      appUserId: result.customerInfo.originalAppUserId || cleanEmail,
      productId: entitlement?.productIdentifier ?? pkg.product.identifier,
      entitlementId,
      store:
        result.storeTransaction?.productIdentifier &&
        Object.values(result.customerInfo.subscriptionsByProductIdentifier)[0]
          ?.store
          ? Object.values(
              result.customerInfo.subscriptionsByProductIdentifier
            )[0].store
          : isSandbox
            ? "test_store"
            : "rc_billing",
      isSandbox,
      managementURL: result.customerInfo.managementURL ?? null,
    };
  } catch (err) {
    if (err instanceof PurchasesError) {
      if (err.errorCode === ErrorCode.UserCancelledError) {
        const info = await purchases.getCustomerInfo();
        return {
          status: "cancelled",
          customerInfo: info,
          appUserId: purchases.getAppUserId(),
          productId: null,
          entitlementId: null,
          store: null,
          isSandbox,
          managementURL: info.managementURL ?? null,
        };
      }
      if (err.errorCode === ErrorCode.ProductAlreadyPurchasedError) {
        const info = await purchases.getCustomerInfo();
        const { entitlementId, entitlement } = findActiveEntitlement(info);
        if (entitlement) {
          return {
            status: "purchased",
            customerInfo: info,
            appUserId: info.originalAppUserId || cleanEmail,
            productId: entitlement.productIdentifier,
            entitlementId,
            store: isSandbox ? "test_store" : "rc_billing",
            isSandbox,
            managementURL: info.managementURL ?? null,
          };
        }
      }
    }
    throw err;
  }
}

export async function getCustomerSubscriptionSnapshot(
  preferredEmail?: string
): Promise<CustomerSubscriptionSnapshot> {
  const purchases = await getConfiguredPurchases(preferredEmail);
  const info = await purchases.getCustomerInfo();
  const { entitlementId, entitlement } = findActiveEntitlement(info);
  const productId = entitlement?.productIdentifier ?? null;
  const subInfo = productId
    ? info.subscriptionsByProductIdentifier[productId]
    : undefined;

  return {
    isActive: Boolean(entitlement?.isActive),
    isSandbox: purchases.isSandbox(),
    entitlementId,
    entitlement,
    productId,
    store: subInfo?.store ?? null,
    willRenew: Boolean(entitlement?.willRenew),
    expirationDate: entitlement?.expirationDate
      ? entitlement.expirationDate.toISOString()
      : null,
    managementURL: info.managementURL ?? null,
    appUserId: purchases.getAppUserId(),
  };
}
