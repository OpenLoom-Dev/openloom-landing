"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  REVENUECAT_API_KEY,
  loadFoundingOffering,
  purchaseFoundingSubscription,
} from "@/lib/revenuecat";
import { smoothScrollToElement } from "@/lib/smoothScroll";
import type {
  AskBottleneck,
  AskProfile,
  AskUseCase,
  PaymentInfo,
  WaitlistStats,
} from "@/lib/waitlist/types";

export type { AskBottleneck, AskProfile, AskUseCase, PaymentInfo, WaitlistStats };
export type EarlyAccessStatus = "idle" | "waitlist" | "priority";

export interface RevenueCatOfferState {
  ready: boolean;
  isSandbox: boolean;
  available: boolean;
  priceLabel: string;
  billingLabel: string;
  packageId: string | null;
  error: string;
}

export type RegistrationFailureReason =
  | "duplicate"
  | "cap_reached"
  | "payment_cancelled"
  | "payment_failed"
  | "network";

export interface RegistrationNotice {
  id: number;
  outcome: "success" | "error";
  tier: "free" | "paid";
  email: string;
  spotNumber?: number | null;
  seatNumber?: number | null;
  foundingCap: number;
  foundingRemaining: number;
  failureReason?: RegistrationFailureReason;
  message: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface StoredState {
  email: string;
  status: EarlyAccessStatus;
  spotNumber: number | null;
  foundingNumber: number | null;
  ask: AskProfile | null;
  payment: PaymentInfo | null;
  managementURL: string | null;
}

interface EarlyAccessContextValue {
  email: string;
  status: EarlyAccessStatus;
  spotNumber: number | null;
  foundingNumber: number | null;
  ask: AskProfile | null;
  payment: PaymentInfo | null;
  managementURL: string | null;
  stats: WaitlistStats;
  rcState: RevenueCatOfferState;
  isPurchasing: boolean;
  isSubmittingWaitlist: boolean;
  syncError: string;
  paymentError: string;
  resetVersion: number;
  registrationNotice: RegistrationNotice | null;
  dismissRegistrationNotice: () => void;
  priorityOpen: boolean;
  setPriorityOpen: (open: boolean) => void;
  checkoutOpen: boolean;
  checkoutSource: string;
  openCheckoutModal: (source?: string) => void;
  closeCheckoutModal: () => void;
  submitWaitlist: (
    candidateEmail: string,
    source?: string
  ) => Promise<ActionResult>;
  purchaseFounding: (
    candidateEmail: string,
    source?: string
  ) => Promise<ActionResult>;
  saveAskProfile: (ask: AskProfile) => void;
  jumpToPriority: () => void;
  jumpToFunnel: () => void;
  reset: () => void;
}

const STORAGE_KEY = "openloom.early_access.v1";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_STATE: StoredState = {
  email: "",
  status: "idle",
  spotNumber: null,
  foundingNumber: null,
  ask: null,
  payment: null,
  managementURL: null,
};

const DEFAULT_STATS: WaitlistStats = {
  totalCount: 0,
  waitlistCount: 0,
  foundingCount: 0,
  foundingCap: 100,
  foundingRemaining: 100,
  askAnsweredCount: 0,
  useCaseCounts: { saas: 0, internal: 0, api: 0, agency: 0 },
  bottleneckCounts: { architecture: 0, uiux: 0, coding: 0, security: 0 },
};

const DEFAULT_RC_STATE: RevenueCatOfferState = {
  ready: false,
  isSandbox: REVENUECAT_API_KEY.startsWith("test_"),
  available: false,
  priceLabel: "$5",
  billingLabel: "2 months Pro at launch",
  packageId: null,
  error: "",
};

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedParsed: StoredState = EMPTY_STATE;
let cachedStats: WaitlistStats = DEFAULT_STATS;
let cachedRcState: RevenueCatOfferState = DEFAULT_RC_STATE;
let cachedSyncError = "";

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notify() {
  listeners.forEach((listener) => listener());
}

function getSnapshot(): StoredState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_STATE;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<StoredState>;
    const status: EarlyAccessStatus =
      parsed.status === "waitlist" || parsed.status === "priority"
        ? parsed.status
        : "idle";
    cachedParsed = {
      email: typeof parsed.email === "string" ? parsed.email : "",
      status,
      spotNumber:
        typeof parsed.spotNumber === "number" ? parsed.spotNumber : null,
      foundingNumber:
        typeof parsed.foundingNumber === "number"
          ? parsed.foundingNumber
          : null,
      ask: parsed.ask && typeof parsed.ask === "object" ? parsed.ask : null,
      payment:
        parsed.payment && typeof parsed.payment === "object"
          ? parsed.payment
          : null,
      managementURL:
        typeof parsed.managementURL === "string" ? parsed.managementURL : null,
    };
    return cachedParsed;
  } catch {
    return EMPTY_STATE;
  }
}

function getServerSnapshot(): StoredState {
  return EMPTY_STATE;
}

function getStatsSnapshot(): WaitlistStats {
  return cachedStats;
}

function getServerStatsSnapshot(): WaitlistStats {
  return DEFAULT_STATS;
}

function getRcSnapshot(): RevenueCatOfferState {
  return cachedRcState;
}

function getServerRcSnapshot(): RevenueCatOfferState {
  return DEFAULT_RC_STATE;
}

function getSyncErrorSnapshot(): string {
  return cachedSyncError;
}

function getServerSyncErrorSnapshot(): string {
  return "";
}

const EarlyAccessContext = createContext<EarlyAccessContextValue | null>(null);

export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function EarlyAccessProvider({ children }: { children: ReactNode }) {
  const stored = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  const stats = useSyncExternalStore(
    subscribe,
    getStatsSnapshot,
    getServerStatsSnapshot
  );
  const rcState = useSyncExternalStore(
    subscribe,
    getRcSnapshot,
    getServerRcSnapshot
  );
  const syncError = useSyncExternalStore(
    subscribe,
    getSyncErrorSnapshot,
    getServerSyncErrorSnapshot
  );
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutSource, setCheckoutSource] = useState("founding_card");
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isSubmittingWaitlist, setIsSubmittingWaitlist] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [resetVersion, setResetVersion] = useState(0);
  const [registrationNotice, setRegistrationNotice] =
    useState<RegistrationNotice | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/waitlist", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stats?: WaitlistStats } | null) => {
        if (!active || !data?.stats) return;
        cachedStats = data.stats;
        notify();
      })
      .catch(() => undefined);

    const saved = getSnapshot();
    loadFoundingOffering(saved.email || undefined).then((offer) => {
      if (!active) return;
      cachedRcState = {
        ready: offer.ready,
        isSandbox: offer.isSandbox,
        available: offer.available,
        priceLabel: offer.priceLabel,
        billingLabel: offer.billingLabel,
        packageId: offer.packageId,
        error: offer.error,
      };
      notify();
    });

    return () => {
      active = false;
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  function persist(next: StoredState) {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedParsed = next;
    } catch {
      cachedParsed = next;
    }
    notify();
  }

  function clearStoredState() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    cachedRaw = null;
    cachedParsed = EMPTY_STATE;
    notify();
  }

  function showNotice(notice: Omit<RegistrationNotice, "id">) {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setRegistrationNotice({ ...notice, id: Date.now() });
  }

  function dismissRegistrationNotice() {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setRegistrationNotice(null);
  }

  function resetWholePage(notice?: Omit<RegistrationNotice, "id">) {
    setPriorityOpen(false);
    setCheckoutOpen(false);
    setPaymentError("");
    cachedSyncError = "";
    clearStoredState();
    setResetVersion((v) => v + 1);
    if (notice) {
      showNotice(notice);
    }
  }

  function readBrowserAttribution() {
    try {
      const params = new URLSearchParams(window.location.search);
      return {
        referrer: document.referrer || undefined,
        utmSource: params.get("utm_source") || undefined,
        utmMedium: params.get("utm_medium") || undefined,
        utmCampaign: params.get("utm_campaign") || undefined,
      };
    } catch {
      return undefined;
    }
  }

  async function checkEmailInDatabase(candidateEmail: string): Promise<{
    ok: boolean;
    exists?: boolean;
    inFreeWaitlist?: boolean;
    inPaidWaitlist?: boolean;
    stats?: WaitlistStats;
    error?: string;
  }> {
    try {
      const res = await fetch("/api/waitlist/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({ email: candidateEmail }),
      });
      const data = (await res.json()) as {
        exists?: boolean;
        inFreeWaitlist?: boolean;
        inPaidWaitlist?: boolean;
        stats?: WaitlistStats;
        error?: string;
      };
      if (data.stats) {
        cachedStats = data.stats;
        notify();
      }
      if (!res.ok) {
        return {
          ok: false,
          error: data.error || "Could not verify email. Please try again.",
        };
      }
      return {
        ok: true,
        exists: Boolean(data.exists),
        inFreeWaitlist: Boolean(data.inFreeWaitlist),
        inPaidWaitlist: Boolean(data.inPaidWaitlist),
        stats: data.stats,
      };
    } catch {
      return {
        ok: false,
        error: "Unable to check waitlist database. Please try again.",
      };
    }
  }

  function showFailureNotice(
    tier: "free" | "paid",
    emailValue: string,
    failureReason: RegistrationFailureReason,
    message: string
  ) {
    setCheckoutOpen(false);
    showNotice({
      outcome: "error",
      tier,
      email: emailValue,
      foundingCap: cachedStats.foundingCap,
      foundingRemaining: cachedStats.foundingRemaining,
      failureReason,
      message,
    });
  }

  async function submitWaitlist(
    candidateEmail: string,
    source = "unknown"
  ): Promise<ActionResult> {
    const trimmed = candidateEmail.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      return { ok: false, error: "Enter a valid email address." };
    }

    setPaymentError("");
    cachedSyncError = "";
    notify();
    setIsSubmittingWaitlist(true);

    try {
      const check = await checkEmailInDatabase(trimmed);
      if (!check.ok) {
        const msg =
          check.error || "Unable to check waitlist database. Please try again.";
        showFailureNotice("free", trimmed, "network", msg);
        return { ok: false, error: msg };
      }
      if (check.inPaidWaitlist) {
        const msg =
          "This email is already registered in the paid Founding Cohort.";
        showFailureNotice("free", trimmed, "duplicate", msg);
        return { ok: false, error: msg };
      }
      if (check.inFreeWaitlist || check.exists) {
        const msg = "This email is already registered on the free waitlist.";
        showFailureNotice("free", trimmed, "duplicate", msg);
        return { ok: false, error: msg };
      }

      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          email: trimmed,
          tier: "waitlist",
          source,
          website: "",
          attribution: readBrowserAttribution(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        code?: string;
        stats?: WaitlistStats;
        entry?: { spotNumber?: number };
      };

      if (data.stats) {
        cachedStats = data.stats;
        notify();
      }

      if (!res.ok) {
        const msg = data.error || "Could not save waitlist registration.";
        const reason: RegistrationFailureReason =
          res.status === 409 && data.code === "DUPLICATE_EMAIL"
            ? "duplicate"
            : "network";
        showFailureNotice("free", trimmed, reason, msg);
        return { ok: false, error: msg };
      }

      resetWholePage({
        outcome: "success",
        tier: "free",
        email: trimmed,
        spotNumber: data.entry?.spotNumber ?? null,
        seatNumber: null,
        foundingCap: data.stats?.foundingCap ?? 100,
        foundingRemaining:
          data.stats?.foundingRemaining ?? cachedStats.foundingRemaining,
        message: `Added ${trimmed} to the free waitlist.`,
      });
      return { ok: true };
    } catch {
      const msg = "Could not save waitlist registration. Please try again.";
      showFailureNotice("free", trimmed, "network", msg);
      return { ok: false, error: msg };
    } finally {
      setIsSubmittingWaitlist(false);
    }
  }

  async function purchaseFounding(
    candidateEmail: string,
    source = "founding_card"
  ): Promise<ActionResult> {
    const trimmed = candidateEmail.trim().toLowerCase();
    if (!isValidEmail(trimmed)) {
      const msg = "Enter a valid email address before checkout.";
      setPaymentError(msg);
      return { ok: false, error: msg };
    }

    setPaymentError("");
    cachedSyncError = "";
    notify();
    setIsPurchasing(true);

    try {
      const check = await checkEmailInDatabase(trimmed);
      if (!check.ok) {
        const msg =
          check.error || "Unable to check waitlist database. Please try again.";
        setPaymentError(msg);
        showFailureNotice("paid", trimmed, "network", msg);
        return { ok: false, error: msg };
      }
      if (check.stats && check.stats.foundingRemaining <= 0) {
        const msg = "All 100 Founding Cohort seats are filled.";
        setPaymentError(msg);
        showFailureNotice("paid", trimmed, "cap_reached", msg);
        return { ok: false, error: msg };
      }
      if (check.inPaidWaitlist) {
        const msg =
          "This email is already registered in the paid Founding Cohort.";
        setPaymentError(msg);
        showFailureNotice("paid", trimmed, "duplicate", msg);
        return { ok: false, error: msg };
      }

      const outcome = await purchaseFoundingSubscription({
        email: trimmed,
        source,
      });

      if (outcome.status === "cancelled") {
        const msg = "Checkout cancelled. No charge was made.";
        setPaymentError(msg);
        showFailureNotice("paid", trimmed, "payment_cancelled", msg);
        return { ok: false, error: msg };
      }

      const paymentRecord: PaymentInfo = {
        provider: "revenuecat",
        appUserId: outcome.appUserId,
        productId: outcome.productId ?? undefined,
        entitlementId: outcome.entitlementId ?? undefined,
        store: outcome.store ?? undefined,
        sandbox: outcome.isSandbox,
        paidAt: new Date().toISOString(),
      };

      const currentState = getSnapshot();
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          email: trimmed,
          tier: "founding_cohort",
          source,
          website: "",
          ask:
            currentState.email === trimmed && currentState.ask
              ? currentState.ask
              : undefined,
          payment: paymentRecord,
          attribution: readBrowserAttribution(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        code?: string;
        upgraded?: boolean;
        stats?: WaitlistStats;
        entry?: { foundingNumber?: number | null };
      };

      if (data.stats) {
        cachedStats = data.stats;
        notify();
      }

      if (!res.ok) {
        const msg = data.error || "Could not save Founding Cohort seat.";
        setPaymentError(msg);
        const reason: RegistrationFailureReason =
          data.code === "FOUNDING_CAP_REACHED"
            ? "cap_reached"
            : data.code === "DUPLICATE_EMAIL"
              ? "duplicate"
              : "network";
        showFailureNotice("paid", trimmed, reason, msg);
        return { ok: false, error: msg };
      }

      const seat = data.entry?.foundingNumber ?? null;
      const remaining = data.stats?.foundingRemaining ?? 0;
      resetWholePage({
        outcome: "success",
        tier: "paid",
        email: trimmed,
        spotNumber: null,
        seatNumber: seat,
        foundingCap: data.stats?.foundingCap ?? 100,
        foundingRemaining: remaining,
        message: data.upgraded
          ? `Upgraded ${trimmed} from free waitlist to Founding Cohort (${remaining} left).`
          : `Founding Cohort reserved for ${trimmed} (${remaining} left).`,
      });
      return { ok: true };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "RevenueCat checkout failed. Check your Sandbox configuration.";
      setPaymentError(msg);
      showFailureNotice("paid", trimmed, "payment_failed", msg);
      return { ok: false, error: msg };
    } finally {
      setIsPurchasing(false);
    }
  }

  function saveAskProfile(askPayload: AskProfile) {
    const current = getSnapshot();
    if (!current.email) return;
    const merged: AskProfile = {
      ...current.ask,
      ...askPayload,
      answeredAt: new Date().toISOString(),
    };
    persist({
      ...current,
      ask: merged,
    });

    void fetch("/api/waitlist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: current.email,
        ask: merged,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stats?: WaitlistStats } | null) => {
        if (data?.stats) {
          cachedStats = data.stats;
          notify();
        }
      })
      .catch(() => undefined);
  }

  function openCheckoutModal(source = "founding_card") {
    setPaymentError("");
    setCheckoutSource(source);
    setCheckoutOpen(true);
  }

  function closeCheckoutModal() {
    if (isPurchasing) return;
    setCheckoutOpen(false);
    setPaymentError("");
  }

  function jumpToPriority() {
    openCheckoutModal("hero_upgrade");
  }

  function jumpToFunnel() {
    const askEl = document.getElementById("ask-funnel");
    if (askEl) {
      smoothScrollToElement(askEl, 16);
      return;
    }
    const sectionEl = document.getElementById("early-access");
    if (sectionEl) {
      smoothScrollToElement(sectionEl);
    }
  }

  function reset() {
    resetWholePage();
  }

  return (
    <EarlyAccessContext.Provider
      value={{
        email: stored.email,
        status: stored.status,
        spotNumber: stored.spotNumber,
        foundingNumber: stored.foundingNumber,
        ask: stored.ask,
        payment: stored.payment,
        managementURL: stored.managementURL,
        stats,
        rcState,
        isPurchasing,
        isSubmittingWaitlist,
        syncError,
        paymentError,
        resetVersion,
        registrationNotice,
        dismissRegistrationNotice,
        priorityOpen,
        setPriorityOpen,
        checkoutOpen,
        checkoutSource,
        openCheckoutModal,
        closeCheckoutModal,
        submitWaitlist,
        purchaseFounding,
        saveAskProfile,
        jumpToPriority,
        jumpToFunnel,
        reset,
      }}
    >
      {children}
    </EarlyAccessContext.Provider>
  );
}

export function useEarlyAccess() {
  const ctx = useContext(EarlyAccessContext);
  if (!ctx) {
    throw new Error("useEarlyAccess must be used inside EarlyAccessProvider");
  }
  return ctx;
}
