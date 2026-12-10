"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type FormEvent } from "react";
import {
  useEarlyAccess,
  type AskBottleneck,
  type AskUseCase,
} from "./EarlyAccessContext";

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

const USE_CASE_OPTIONS: readonly {
  id: AskUseCase;
  label: string;
  hint: string;
}[] = [
  {
    id: "saas",
    label: "Full-stack SaaS / Web App",
    hint: "Auth, billing, dashboards, and schema changes",
  },
  {
    id: "internal",
    label: "Internal Tool / Admin",
    hint: "Role permissions, CRUD tables, and data workflows",
  },
  {
    id: "api",
    label: "API / Backend Service",
    hint: "Strict route validation, auth checks, and clean types",
  },
  {
    id: "agency",
    label: "Client / Agency Delivery",
    hint: "Multi-project speed with verifiable security reports",
  },
];

const BOTTLENECK_OPTIONS: readonly {
  id: AskBottleneck;
  label: string;
  hint: string;
}[] = [
  {
    id: "architecture",
    label: "Architecture & database drift",
    hint: "Models invent conflicting column names across files",
  },
  {
    id: "uiux",
    label: "UI / UX layout & polish",
    hint: "Responsive spacing and states break on real viewports",
  },
  {
    id: "coding",
    label: "Typed routes & core logic",
    hint: "Missing TypeScript checks and fragile API wiring",
  },
  {
    id: "security",
    label: "Auth, IDOR & security checks",
    hint: "Leaked keys or unguarded endpoints caught too late",
  },
];

const PRESCRIPTIONS: Record<
  AskBottleneck,
  { focusPass: string; recommendation: string }
> = {
  architecture: {
    focusPass: "01 Architect (Planning Models · SCHEMA.md Gate)",
    recommendation:
      "Start with a planning model (free preset or custom key) to lock ARCHITECTURE.md and SCHEMA.md before a single UI or API file is touched.",
  },
  uiux: {
    focusPass: "02 UI / UX (Gemini & UI Models)",
    recommendation:
      "Route interface passes through Gemini with your signed-off schema already pinned, preventing layout rework and mismatched props.",
  },
  coding: {
    focusPass: "03 Core Coding (Claude 3.5 Sonnet · tsc [y/N])",
    recommendation:
      "Pair Claude 3.5 Sonnet or a free coding model with opt-in tsc --noEmit verification so broken route types fail fast.",
  },
  security: {
    focusPass: "04 Security Audit (OWASP + Secret Scan)",
    recommendation:
      "Keep release gated behind automated IDOR, auth, and secret checks on every changed file so unguarded routes never land silently.",
  },
};

const USE_CASE_LABELS: Record<AskUseCase, string> = {
  saas: "Full-stack SaaS",
  internal: "Internal Tool",
  api: "API / Backend",
  agency: "Client Delivery",
};

export function WaitlistAskFunnel() {
  const prefersReduced = useReducedMotion();
  const { email, status, ask, saveAskProfile } = useEarlyAccess();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [editing, setEditing] = useState(false);
  const [draftUseCase, setDraftUseCase] = useState<AskUseCase | undefined>(
    ask?.useCase
  );
  const [draftBottleneck, setDraftBottleneck] = useState<
    AskBottleneck | undefined
  >(ask?.bottleneck);
  const [frustrationInput, setFrustrationInput] = useState(
    ask?.frustration ?? ""
  );

  if (status === "idle") return null;

  const isCompleted = Boolean(ask?.answeredAt) && !editing;
  const activeBottleneck =
    ask?.bottleneck ?? draftBottleneck ?? "architecture";
  const activeUseCase = ask?.useCase ?? draftUseCase ?? "saas";
  const prescription = PRESCRIPTIONS[activeBottleneck];

  function handleSelectUseCase(choice: AskUseCase) {
    setDraftUseCase(choice);
    saveAskProfile({ useCase: choice, bottleneck: draftBottleneck });
    setStep(2);
  }

  function handleSelectBottleneck(choice: AskBottleneck) {
    setDraftBottleneck(choice);
    saveAskProfile({
      useCase: draftUseCase,
      bottleneck: choice,
    });
    setStep(3);
  }

  function handleFinishFunnel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = frustrationInput.trim().slice(0, 300);
    saveAskProfile({
      useCase: draftUseCase,
      bottleneck: draftBottleneck,
      frustration: cleaned || undefined,
    });
    setEditing(false);
  }

  return (
    <motion.div
      id="ask-funnel"
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      style={{
        marginTop: 24,
        border: "1px solid var(--border-subtle)",
        borderRadius: 14,
        background: "var(--bg-surface)",
        boxShadow: "var(--card-shadow)",
        padding: 24,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          paddingBottom: 16,
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span
            style={{
              ...mono,
              fontSize: 12,
              fontWeight: 600,
              color: "var(--accent-tint-fg)",
              background: "var(--accent-tint-bg)",
              padding: "3px 8px",
              borderRadius: 4,
            }}
          >
            Waitlist confirmed
          </span>
          <span style={{ fontSize: 14, fontWeight: 600 }}>
            {isCompleted
              ? "Your prescribed v1 starter stack"
              : "Match your 4-pass stack for v1 launch (30 seconds)"}
          </span>
        </div>

        <span style={{ ...mono, fontSize: 12, color: "var(--text-secondary)" }}>
          {isCompleted ? "Profile saved" : `Question ${step} of 3`}
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {isCompleted ? (
          <motion.div
            key="ask-result"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            style={{ marginTop: 18 }}
          >
            <div
              style={{
                border: "1px solid var(--border-subtle)",
                borderRadius: 10,
                background: "var(--bg-subtle)",
                padding: 18,
              }}
            >
              <div
                style={{
                  ...mono,
                  fontSize: 12,
                  color: "var(--accent)",
                  marginBottom: 6,
                }}
              >
                {USE_CASE_LABELS[activeUseCase].toUpperCase()} ·{" "}
                {prescription.focusPass}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: "var(--text-primary)",
                }}
              >
                {prescription.recommendation}
              </p>
              <p
                style={{
                  margin: "8px 0 0",
                  fontSize: 13,
                  color: "var(--text-secondary)",
                }}
              >
                Just paste your API key (or pick OpenLoom&apos;s pre-wired free
                models) when v1 opens and this pipeline preset is ready.
              </p>
            </div>

            <div
              style={{
                marginTop: 14,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                Saved for {email}. Your answers directly prioritize v1 templates.
              </span>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setEditing(true);
                }}
                style={{
                  border: 0,
                  background: "transparent",
                  color: "var(--accent)",
                  fontSize: 13,
                  fontWeight: 500,
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                Update answers
              </button>
            </div>
          </motion.div>
        ) : step === 1 ? (
          <motion.div
            key="ask-step-1"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            style={{ marginTop: 18 }}
          >
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
              What are you planning to build first with OpenLoom?
            </div>
            <div className="ol-ask-options">
              {USE_CASE_OPTIONS.map((opt) => {
                const selected = draftUseCase === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectUseCase(opt.id)}
                    style={{
                      textAlign: "left",
                      padding: "12px 14px",
                      borderRadius: 10,
                      border: selected
                        ? "1px solid var(--accent)"
                        : "1px solid var(--border-subtle)",
                      background: selected
                        ? "var(--accent-tint-bg)"
                        : "var(--bg-elevated)",
                      cursor: "pointer",
                      minHeight: 44,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      {opt.label}
                    </div>
                    <div
                      style={{
                        marginTop: 3,
                        fontSize: 12,
                        color: "var(--text-secondary)",
                      }}
                    >
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        ) : step === 2 ? (
          <motion.div
            key="ask-step-2"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            style={{ marginTop: 18 }}
          >
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>
              Which stage breaks most in single-prompt AI coding today?
            </div>
            <div className="ol-ask-options">
              {BOTTLENECK_OPTIONS.map((opt) => {
                const selected = draftBottleneck === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectBottleneck(opt.id)}
                    style={{
                      textAlign: "left",
                      padding: "12px 14px",
                      borderRadius: 10,
                      border: selected
                        ? "1px solid var(--accent)"
                        : "1px solid var(--border-subtle)",
                      background: selected
                        ? "var(--accent-tint-bg)"
                        : "var(--bg-elevated)",
                      cursor: "pointer",
                      minHeight: 44,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      {opt.label}
                    </div>
                    <div
                      style={{
                        marginTop: 3,
                        fontSize: 12,
                        color: "var(--text-secondary)",
                      }}
                    >
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              style={{
                marginTop: 12,
                border: 0,
                background: "transparent",
                color: "var(--text-secondary)",
                fontSize: 13,
                textDecoration: "underline",
                cursor: "pointer",
              }}
            >
              Back to question 1
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="ask-step-3"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
            onSubmit={handleFinishFunnel}
            style={{ marginTop: 18 }}
          >
            <label
              htmlFor="ask-frustration-input"
              style={{
                display: "block",
                fontSize: 15,
                fontWeight: 600,
                marginBottom: 8,
              }}
            >
              What is your #1 frustration when shipping AI-generated code?
              <span
                style={{
                  marginLeft: 8,
                  fontSize: 12,
                  fontWeight: 400,
                  color: "var(--text-secondary)",
                }}
              >
                (Optional)
              </span>
            </label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                id="ask-frustration-input"
                type="text"
                maxLength={300}
                placeholder="e.g. Route auth gets missed or schemas break on edits"
                value={frustrationInput}
                onChange={(e) => setFrustrationInput(e.target.value)}
                style={{
                  flex: "1 1 260px",
                  height: 44,
                  padding: "0 14px",
                  borderRadius: 8,
                  border: "1px solid var(--border-subtle)",
                  fontSize: 14,
                  color: "var(--text-primary)",
                  background: "var(--bg-elevated)",
                }}
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.14, ease: EASE_OUT }}
                style={{
                  height: 44,
                  padding: "0 18px",
                  borderRadius: 8,
                  border: 0,
                  background: "var(--btn-primary-bg)",
                  color: "var(--btn-primary-fg)",
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                See my recommended preset
              </motion.button>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              style={{
                marginTop: 12,
                border: 0,
                background: "transparent",
                color: "var(--text-secondary)",
                fontSize: 13,
                textDecoration: "underline",
                cursor: "pointer",
              }}
            >
              Back to question 2
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
