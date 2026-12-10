"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  getCustomerSubscriptionSnapshot,
  loadFoundingOffering,
  purchaseFoundingSubscription,
  type CustomerSubscriptionSnapshot,
  type FoundingOfferingSnapshot,
} from "@/lib/revenuecat";
import { BrandLogo } from "../components/BrandLogo";
import { ThemeToggle } from "../components/ThemeToggle";

const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

export default function SubscriptionPage() {
  const [emailInput, setEmailInput] = useState("");
  const [statusError, setStatusError] = useState("");
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [purchasing, setPurchasing] = useState(false);
  const [offering, setOffering] = useState<FoundingOfferingSnapshot | null>(
    null
  );
  const [snapshot, setSnapshot] =
    useState<CustomerSubscriptionSnapshot | null>(null);

  async function handleInspectCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail) {
      setStatusError("Enter the email used at checkout to inspect status.");
      return;
    }

    setStatusError("");
    setLoadingStatus(true);
    try {
      const [offerData, customerSnapshot] = await Promise.all([
        loadFoundingOffering(cleanEmail),
        getCustomerSubscriptionSnapshot(cleanEmail),
      ]);
      setOffering(offerData);
      setSnapshot(customerSnapshot);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : "Failed to load RevenueCat status."
      );
    } finally {
      setLoadingStatus(false);
    }
  }

  async function handleStartCheckout() {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!cleanEmail) {
      setStatusError("Enter an email address before starting checkout.");
      return;
    }

    setStatusError("");
    setPurchasing(true);
    try {
      const outcome = await purchaseFoundingSubscription({
        email: cleanEmail,
        source: "subscription_page",
      });

      if (outcome.status === "cancelled") {
        setStatusError("Checkout cancelled. No charge was made.");
        return;
      }

      const refreshed = await getCustomerSubscriptionSnapshot(cleanEmail);
      setSnapshot(refreshed);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : "RevenueCat checkout failed."
      );
    } finally {
      setPurchasing(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-canvas)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <header className="ol-header">
        <Link
          href="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: "var(--font-display)",
            fontWeight: 600,
            fontSize: 16,
          }}
        >
          <BrandLogo />
          <span>OpenLoom · Subscription &amp; Billing</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <ThemeToggle />
          <Link
            href="/#early-access"
            className="btn"
            style={{
              background: "var(--btn-primary-bg)",
              color: "var(--btn-primary-fg)",
              fontSize: 14,
              fontWeight: 500,
              padding: "10px 16px",
              borderRadius: 8,
            }}
          >
            Back to waitlist
          </Link>
        </div>
      </header>

      <main style={{ maxWidth: 820, margin: "0 auto", padding: "48px 24px" }}>
        <div style={{ ...mono, fontSize: 12, color: "var(--accent)" }}>
          REVENUECAT WEB BILLING
        </div>
        <h1 style={{ margin: "8px 0 12px", fontSize: 34, fontWeight: 700 }}>
          Founding Cohort Subscription Status
        </h1>
        <p
          style={{
            margin: "0 0 28px",
            fontSize: 15.5,
            lineHeight: 1.55,
            color: "var(--text-secondary)",
          }}
        >
          Inspect active RevenueCat Web Billing entitlements, start Founding
          Cohort checkout, and open your billing portal.
        </p>

        <section
          style={{
            border: "1px solid var(--border-subtle)",
            borderRadius: 14,
            background: "var(--bg-surface)",
            padding: 24,
          }}
        >
          <form onSubmit={handleInspectCustomer}>
            <label
              htmlFor="rc-customer-email"
              style={{
                display: "block",
                fontSize: 13.5,
                fontWeight: 500,
                marginBottom: 8,
              }}
            >
              Subscriber email (App User ID)
            </label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                id="rc-customer-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@domain.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                style={{
                  flex: "1 1 240px",
                  height: 44,
                  padding: "0 14px",
                  borderRadius: 8,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-elevated)",
                  color: "var(--text-primary)",
                  fontSize: 14,
                }}
              />
              <button
                type="submit"
                disabled={loadingStatus}
                style={{
                  height: 44,
                  padding: "0 18px",
                  borderRadius: 8,
                  border: 0,
                  background: "var(--btn-primary-bg)",
                  color: "var(--btn-primary-fg)",
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: loadingStatus ? "wait" : "pointer",
                }}
              >
                {loadingStatus ? "Checking…" : "Check entitlement"}
              </button>
              <button
                type="button"
                disabled={purchasing}
                onClick={handleStartCheckout}
                style={{
                  height: 44,
                  padding: "0 18px",
                  borderRadius: 8,
                  border: 0,
                  background: "var(--accent-solid)",
                  color: "var(--accent-solid-fg)",
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: purchasing ? "wait" : "pointer",
                }}
              >
                {purchasing
                  ? "Opening checkout…"
                  : `Subscribe · ${offering?.priceLabel || "$5"}`}
              </button>
            </div>
          </form>

          {statusError && (
            <p
              role="alert"
              style={{
                margin: "12px 0 0",
                fontSize: 13,
                color: "var(--danger-fg)",
              }}
            >
              {statusError}
            </p>
          )}

          {offering && offering.error && (
            <p
              style={{
                margin: "12px 0 0",
                fontSize: 13,
                color: "var(--danger-fg)",
              }}
            >
              Offering warning: {offering.error}
            </p>
          )}

          {snapshot && (
            <div
              style={{
                marginTop: 22,
                paddingTop: 20,
                borderTop: "1px solid var(--border-subtle)",
                display: "grid",
                gap: 10,
                fontSize: 14,
              }}
            >
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span
                  style={{
                    ...mono,
                    fontSize: 11.5,
                    padding: "4px 8px",
                    borderRadius: 4,
                    background: snapshot.isActive
                      ? "var(--success-bg)"
                      : "var(--bg-elevated)",
                    color: snapshot.isActive
                      ? "var(--success-fg)"
                      : "var(--text-secondary)",
                  }}
                >
                  {snapshot.isActive
                    ? `ACTIVE ENTITLEMENT (${snapshot.entitlementId})`
                    : "NO ACTIVE ENTITLEMENT"}
                </span>
                <span
                  style={{
                    ...mono,
                    fontSize: 11.5,
                    padding: "4px 8px",
                    borderRadius: 4,
                    background: "var(--accent-tint-bg)",
                    color: "var(--accent-tint-fg)",
                  }}
                >
                  {snapshot.isSandbox ? "SANDBOX MODE" : "LIVE BILLING"}
                </span>
              </div>

              <div style={{ color: "var(--text-secondary)" }}>
                App User ID:{" "}
                <strong style={{ color: "var(--text-primary)" }}>
                  {snapshot.appUserId}
                </strong>
              </div>
              {snapshot.productId && (
                <div style={{ color: "var(--text-secondary)" }}>
                  Product:{" "}
                  <span style={{ ...mono, color: "var(--text-primary)" }}>
                    {snapshot.productId}
                  </span>{" "}
                  ({snapshot.store || "revenuecat"})
                </div>
              )}
              {snapshot.expirationDate && (
                <div style={{ color: "var(--text-secondary)" }}>
                  Renews / Expires:{" "}
                  <span style={{ ...mono, color: "var(--text-primary)" }}>
                    {snapshot.expirationDate}
                  </span>
                </div>
              )}
              {snapshot.managementURL && (
                <div>
                  <a
                    href={snapshot.managementURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      color: "var(--accent)",
                      fontWeight: 500,
                      textDecoration: "underline",
                    }}
                  >
                    Open RevenueCat Customer Portal
                  </a>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
