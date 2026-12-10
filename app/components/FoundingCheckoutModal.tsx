"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import { isValidEmail, useEarlyAccess } from "./EarlyAccessContext";

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

export function FoundingCheckoutModal() {
  const prefersReduced = useReducedMotion();
  const {
    email,
    status,
    ask,
    payment,
    managementURL,
    stats,
    rcState,
    isPurchasing,
    paymentError,
    resetVersion,
    checkoutOpen,
    checkoutSource,
    closeCheckoutModal,
    purchaseFounding,
    jumpToFunnel,
  } = useEarlyAccess();

  const [emailInput, setEmailInput] = useState("");
  const [editingEmail, setEditingEmail] = useState(false);
  const [fieldError, setFieldError] = useState("");

  const resolvedEmail = editingEmail ? emailInput : emailInput || email;
  const isCompleted = status === "priority";
  const isCohortFull = stats.foundingRemaining <= 0;

  // Hide custom dialog overlay while RevenueCat modal is actively open so overlays never clash
  const showModal = checkoutOpen && !isPurchasing;

  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCheckoutModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showModal, closeCheckoutModal]);

  async function handleCheckoutSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCohortFull || isPurchasing) return;
    const candidate = resolvedEmail.trim().toLowerCase();
    if (!isValidEmail(candidate)) {
      setFieldError("Enter an email address like name@domain.com.");
      return;
    }
    setFieldError("");
    const result = await purchaseFounding(candidate, checkoutSource);
    if (!result.ok && result.error) {
      setFieldError(result.error);
    }
  }

  return (
    <AnimatePresence>
      {showModal && (
        <motion.div
          key="founding-checkout-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.1 : 0.18, ease: EASE_OUT }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="founding-checkout-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCheckoutModal();
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 60,
            background: "rgba(11, 13, 17, 0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <motion.div
            key="founding-checkout-panel"
            initial={
              prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.99 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.99 }
            }
            transition={{ duration: prefersReduced ? 0.1 : 0.22, ease: EASE_OUT }}
            style={{
              width: "100%",
              maxWidth: 460,
              maxHeight: "92vh",
              overflowY: "auto",
              borderRadius: 14,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-surface)",
              boxShadow: "var(--card-shadow)",
              padding: 28,
              color: "var(--text-primary)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 16,
              }}
            >
              <div>
                <h2
                  id="founding-checkout-title"
                  style={{
                    margin: 0,
                    fontSize: 22,
                    fontWeight: 600,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {isCompleted ? "Founding Pass" : "Reserve Founding Cohort"}
                </h2>
                <p
                  style={{
                    margin: "6px 0 0",
                    fontSize: 14,
                    lineHeight: 1.5,
                    color: "var(--text-secondary)",
                  }}
                >
                  {isCompleted
                    ? "Your early v1 access ahead of the normal waitlist and 2 months of Pro Studio are locked in."
                    : `${stats.foundingRemaining} of ${stats.foundingCap} launch spots left.`}
                </p>
              </div>

              <button
                type="button"
                onClick={closeCheckoutModal}
                aria-label="Close checkout"
                style={{
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 8,
                  width: 38,
                  height: 38,
                  background: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                  fontSize: 18,
                  lineHeight: 1,
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>

            {isCompleted ? (
              <div style={{ marginTop: 22 }}>
                <div
                  style={{
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 12,
                    background: "var(--bg-subtle)",
                    padding: "4px 16px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 0",
                      borderBottom: "1px solid var(--border-subtle)",
                      fontSize: 14,
                    }}
                  >
                    <span style={{ color: "var(--text-secondary)" }}>Status</span>
                    <span
                      style={{
                        ...mono,
                        fontSize: 12,
                        fontWeight: 600,
                        padding: "3px 8px",
                        borderRadius: 4,
                        background: "var(--success-bg)",
                        color: "var(--success-fg)",
                      }}
                    >
                      {payment?.sandbox ? "Sandbox verified" : "Pro entitled"}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 0",
                      borderBottom: "1px solid var(--border-subtle)",
                      fontSize: 14,
                    }}
                  >
                    <span style={{ color: "var(--text-secondary)" }}>Email</span>
                    <span style={{ fontWeight: 500, wordBreak: "break-all" }}>
                      {email}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 0",
                      borderBottom: "1px solid var(--border-subtle)",
                      fontSize: 14,
                    }}
                  >
                    <span style={{ color: "var(--text-secondary)" }}>Tier</span>
                    <span style={{ ...mono, fontWeight: 500 }}>
                      Founding Cohort · {rcState.priceLabel}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 0",
                      fontSize: 14,
                    }}
                  >
                    <span style={{ color: "var(--text-secondary)" }}>Included</span>
                    <span style={{ fontWeight: 500 }}>
                      2 months Pro at launch
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    marginTop: 22,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      closeCheckoutModal();
                      jumpToFunnel();
                    }}
                    style={{
                      width: "100%",
                      height: 44,
                      borderRadius: 8,
                      border: 0,
                      background: "var(--accent-solid)",
                      color: "var(--accent-solid-fg)",
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {ask?.answeredAt
                      ? "View my 4-pass preset"
                      : "Personalize my 4-pass preset (30s)"}
                  </button>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      flexWrap: "wrap",
                      paddingTop: 4,
                      fontSize: 13,
                      color: "var(--text-secondary)",
                    }}
                  >
                    <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                      <a
                        href="/subscription"
                        style={{ textDecoration: "underline", fontWeight: 500 }}
                      >
                        Subscription status
                      </a>
                      {managementURL && (
                        <a
                          href={managementURL}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ textDecoration: "underline" }}
                        >
                          Manage billing
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={closeCheckoutModal}
                      style={{
                        border: 0,
                        padding: 0,
                        background: "transparent",
                        color: "var(--text-secondary)",
                        fontSize: 13,
                        textDecoration: "underline",
                        cursor: "pointer",
                      }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form
                key={`modal-form-${resetVersion}`}
                onSubmit={handleCheckoutSubmit}
                noValidate
                style={{ marginTop: 20 }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 16,
                    padding: "14px 16px",
                    borderRadius: 10,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-subtle)",
                    marginBottom: 20,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600 }}>
                      Batch 01 entry + 2 months Pro
                    </div>
                    <div
                      style={{
                        marginTop: 2,
                        fontSize: 13,
                        color: "var(--text-secondary)",
                      }}
                    >
                      Pro Studio with unlimited worker models
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ ...mono, fontSize: 20, fontWeight: 600 }}>
                      {rcState.priceLabel}
                    </div>
                    <div
                      style={{
                        ...mono,
                        fontSize: 12,
                        color: "var(--text-secondary)",
                      }}
                    >
                      {rcState.billingLabel}
                    </div>
                  </div>
                </div>

                <label
                  htmlFor="founding-checkout-email"
                  style={{
                    display: "block",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    marginBottom: 8,
                  }}
                >
                  Email for your Founding Pass
                </label>

                <input
                  id="founding-checkout-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={isCohortFull || isPurchasing}
                  placeholder="you@domain.com"
                  value={resolvedEmail}
                  onChange={(e) => {
                    setEditingEmail(true);
                    setEmailInput(e.target.value);
                    if (fieldError) setFieldError("");
                  }}
                  style={{
                    width: "100%",
                    height: 44,
                    padding: "0 14px",
                    borderRadius: 8,
                    border:
                      fieldError || paymentError
                        ? "1px solid var(--danger-fg)"
                        : "1px solid var(--border-subtle)",
                    background: "var(--bg-elevated)",
                    color: "var(--text-primary)",
                    fontSize: 14,
                    boxSizing: "border-box",
                  }}
                />

                {(fieldError || paymentError) && (
                  <div
                    role="alert"
                    style={{
                      marginTop: 8,
                      fontSize: 13,
                      color: "var(--danger-fg)",
                    }}
                  >
                    {fieldError || paymentError}
                  </div>
                )}

                <motion.button
                  type="submit"
                  disabled={isCohortFull || isPurchasing}
                  whileTap={isCohortFull || isPurchasing ? undefined : { scale: 0.98 }}
                  transition={{ duration: 0.14, ease: EASE_OUT }}
                  style={{
                    marginTop: 14,
                    width: "100%",
                    height: 46,
                    borderRadius: 8,
                    border: 0,
                    background: "var(--accent-solid)",
                    color: "var(--accent-solid-fg)",
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: isCohortFull
                      ? "not-allowed"
                      : isPurchasing
                        ? "wait"
                        : "pointer",
                    opacity: isCohortFull || isPurchasing ? 0.55 : 1,
                  }}
                >
                  {isCohortFull
                    ? "Founding Cohort filled"
                    : isPurchasing
                      ? "Checking…"
                      : `Pay ${rcState.priceLabel} & reserve spot`}
                </motion.button>

                <p
                  style={{
                    margin: "12px 0 0",
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: "var(--text-secondary)",
                    textAlign: "center",
                  }}
                >
                  {rcState.isSandbox
                    ? "Sandbox checkout active: no real card charge is made."
                    : "Powered by RevenueCat Billing · Cancel anytime."}
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
