"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState, type FormEvent } from "react";
import {
  isValidEmail,
  useEarlyAccess,
  type RegistrationFailureReason,
} from "./EarlyAccessContext";
import {
  getStackStatus,
  IsometricStackCanvas,
  STACKS,
  type PassStatus,
} from "./IsometricStackHero";
import { WaitlistAskFunnel } from "./WaitlistAskFunnel";

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

function ValidationError({ message }: { message: string }) {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      {message && (
        <motion.p
          key={message}
          role="alert"
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: EASE_OUT }}
          style={{
            margin: "8px 0 0",
            fontSize: 13,
            color: "var(--danger-fg)",
          }}
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function AnimatedCheckIcon() {
  const prefersReduced = useReducedMotion();

  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <motion.path
        d="M3.5 8.5 6.5 11.5 12.5 4.5"
        initial={
          prefersReduced ? { opacity: 0 } : { pathLength: 0, opacity: 0.4 }
        }
        animate={
          prefersReduced ? { opacity: 1 } : { pathLength: 1, opacity: 1 }
        }
        transition={{
          duration: prefersReduced ? 0.16 : 0.26,
          ease: EASE_OUT,
        }}
      />
    </svg>
  );
}

const PIPELINE_CARDS = [
  {
    num: "01",
    title: "Architect",
    description:
      "Generates ARCHITECTURE.md, SCHEMA.md, and TASKS.json for your approval before touching a single repository file.",
    footer: (
      <>
        ARCHITECTURE.md
        <br />
        SCHEMA.md
        <br />
        TASKS.json
      </>
    ),
    delay: 0,
  },
  {
    num: "02",
    title: "UI / UX",
    description:
      "Builds clean, structured interface components following your project's existing design patterns and signed-off blueprint.",
    footer: "Gemini · free or BYOK",
    delay: 0.06,
  },
  {
    num: "03",
    title: "Core Code",
    description:
      "Implements core logic and runs local verification (tsc --noEmit, eslint) behind terminal [y/N] gates.",
    footer: "Claude / BYOK · tsc + eslint",
    delay: 0.11,
  },
  {
    num: "04",
    title: "Security",
    description:
      "Audits generated code for leaked secrets, broken auth, IDOR, and OWASP vulnerabilities before changes finalize.",
    footer: "SECURITY_AUDIT.json",
    delay: 0.15,
  },
] as const;

const FAILURE_ROWS = [
  {
    label: "Unchecked plans",
    title: "One model commits to a flawed schema early.",
    body: "Without a supervisor weighing alternatives, early guesswork ripples across routes, types, and UI components.",
  },
  {
    label: "Skipped verification",
    title: "Hallucinated APIs and missing auth slip through.",
    body: "Under context pressure, single-shot prompts drop edge cases, tsc and eslint checks, and OWASP validation.",
  },
  {
    label: "Exposed local disk",
    title: "Secrets, scripts, and local ports stay reachable.",
    body: "Without a directory sandbox, secret denylist, and [y/N] gates, tools can read .env or .key files and expose local ports.",
  },
] as const;

const USER_PLAN_STEPS = [
  {
    step: "01",
    title: "Connect openloom-cli (BYOK or free)",
    body: "Pair the thin TypeScript/Bun CLI worker with Web Studio. Use built-in free models or plug in your provider keys with zero token markup.",
  },
  {
    step: "02",
    title: "Collaborate and supervise any stage",
    body: "Appoint a Stage Supervisor to coordinate unlimited worker models on any pass and enforce source-checked sign-off.",
  },
  {
    step: "03",
    title: "Sign off and ship locally",
    body: "Approve ARCHITECTURE.md, run tsc --noEmit and eslint behind [y/N] gates, and ship only after Pass 4 clears OWASP and secret checks.",
  },
] as const;

const CORE_FEATURES = [
  {
    tag: "Hard sandbox",
    title: "Directory lock and secret denylist",
    body: "Blocks ../ path traversal and makes .env*, *.pem, *.key, and credential files unreadable to every model.",
  },
  {
    tag: "[y/N] gates",
    title: "Terminal approval for sensitive writes",
    body: "Any edit to package.json, lockfiles, .git, or shell scripts, plus any local command, pauses until you press y.",
  },
  {
    tag: "Zero open ports",
    title: "Zero-port outbound relay",
    body: "Connects outbound-only over encrypted TLS WebSockets (Supabase Realtime) with zero persistent inbound ports or WebSocket hijacking.",
  },
  {
    tag: "PKCE and Keychain",
    title: "Short-lived OS Keychain auth",
    body: "Scoped OAuth PKCE sessions live natively in your OS Keychain (chmod 0600 fallback), never in plain text.",
  },
  {
    tag: "BYOK, zero markup",
    title: "Your LLM keys, zero markup",
    body: "Plug in your preferred providers directly with zero token markup, or run instantly on pre-wired free models.",
  },
  {
    tag: "Local skills",
    title: "Progressive SKILL.md (off by default)",
    body: "Auto-detects .agents, OpenCode, Claude, and Antigravity SKILL.md files, kept off by default to stop prompt injection.",
  },
] as const;

const SUPERVISOR_STEPS = [
  {
    step: "1. Collaborate",
    title: "Workers share context in parallel",
    body: "Assign as many worker models as a stage requires so they build together and share context instead of guessing alone.",
  },
  {
    step: "2. Verify and refine",
    title: "Weak outputs get sent back",
    body: "The Supervisor audits every worker draft against real sources, searches for stronger alternatives, and sends targeted revisions back.",
  },
  {
    step: "3. Sign-off",
    title: "Only vetted work reaches you",
    body: "Nothing ships on a first guess. Only when the Supervisor is satisfied does the verified result reach your local gate.",
  },
] as const;

function PrivacyConsentCheckbox({
  id,
  checked,
  disabled,
  centered = false,
  onChange,
}: {
  id: string;
  checked: boolean;
  disabled: boolean;
  centered?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      style={{
        marginTop: 10,
        display: "inline-flex",
        alignItems: "flex-start",
        justifyContent: centered ? "center" : "flex-start",
        gap: 8,
        fontSize: 12.5,
        lineHeight: 1.45,
        color: "var(--text-secondary)",
        cursor: disabled ? "not-allowed" : "pointer",
        textAlign: "left",
        maxWidth: 440,
      }}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        style={{
          marginTop: 2,
          width: 15,
          height: 15,
          flexShrink: 0,
          accentColor: "var(--accent)",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
      />
      <span>
        I agree to the{" "}
        <Link
          href="/privacy"
          style={{
            color: "var(--text-primary)",
            textDecoration: "underline",
            textUnderlineOffset: 3,
            fontWeight: 500,
          }}
        >
          Privacy Policy
        </Link>{" "}
        and consent to waitlist updates.
      </span>
    </label>
  );
}

function HeroWaitlistForm() {
  const { submitWaitlist, isSubmittingWaitlist } = useEarlyAccess();
  const [heroEmail, setHeroEmail] = useState("");
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingWaitlist) return;
    const candidate = heroEmail.trim();
    if (!isValidEmail(candidate)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!agreedPrivacy) {
      setError("Please agree to the Privacy Policy before joining.");
      return;
    }
    setError("");
    const result = await submitWaitlist(candidate, "hero");
    if (!result.ok && result.error) {
      setError(result.error);
    }
  }

  return (
    <motion.form
      key="hero-form"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
      onSubmit={handleSubmit}
      noValidate
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div className="ol-hero-waitlist">
        <input
          type="email"
          name="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          disabled={isSubmittingWaitlist}
          aria-label="Work or personal email"
          placeholder="you@domain.com"
          value={heroEmail}
          onChange={(e) => {
            setHeroEmail(e.target.value);
            if (error) setError("");
          }}
          className="ol-input"
          style={{
            flex: 1,
            minWidth: 0,
            height: 44,
            border: 0,
            background: "transparent",
            fontSize: 14,
            color: "var(--text-primary)",
            fontFamily: "var(--font-sans)",
          }}
        />
        <motion.button
          type="submit"
          disabled={isSubmittingWaitlist}
          whileTap={isSubmittingWaitlist ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.14, ease: EASE_OUT }}
          style={{
            border: 0,
            background: "var(--btn-primary-bg)",
            color: "var(--btn-primary-fg)",
            fontSize: 14,
            fontWeight: 500,
            height: 44,
            padding: "0 16px",
            borderRadius: 8,
            cursor: isSubmittingWaitlist ? "wait" : "pointer",
            opacity: isSubmittingWaitlist ? 0.72 : 1,
            whiteSpace: "nowrap",
          }}
        >
          {isSubmittingWaitlist ? "Checking…" : "Join Waitlist"}
        </motion.button>
      </div>
      <PrivacyConsentCheckbox
        id="hero-privacy-consent"
        checked={agreedPrivacy}
        disabled={isSubmittingWaitlist}
        centered
        onChange={(next) => {
          setAgreedPrivacy(next);
          if (error) setError("");
        }}
      />
      <ValidationError message={error} />
    </motion.form>
  );
}

export function HeroSection() {
  const prefersReduced = useReducedMotion();
  const { email, status, stats, resetVersion, jumpToFunnel, reset } =
    useEarlyAccess();
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);

  const isCyclingPaused = hoverPaused || manualPaused;

  useEffect(() => {
    if (prefersReduced || isCyclingPaused) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STACKS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [prefersReduced, isCyclingPaused]);

  const inspectedIndex = hoveredIndex ?? activeIndex;
  const inspected = STACKS[inspectedIndex];
  const passStatus: PassStatus = getStackStatus(inspectedIndex, activeIndex);

  const badgeColors: Record<PassStatus, { bg: string; fg: string }> = {
    Approved: { bg: "var(--success-bg)", fg: "var(--success-fg)" },
    Running: { bg: "var(--bg-elevated)", fg: "var(--text-primary)" },
    Queued: { bg: "var(--bg-elevated)", fg: "var(--text-secondary)" },
  };

  return (
    <section className="ol-hero-wrap">
      <div className="ol-hero-top">
        <motion.h1
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_OUT }}
          className="ol-hero-title"
        >
          Ship vetted code,
          <br />
          <span style={{ color: "var(--text-secondary)" }}>
            not raw AI drafts.
          </span>
        </motion.h1>

        <motion.p
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.08, ease: EASE_OUT }}
          style={{
            margin: "16px 0 24px",
            fontSize: 17,
            lineHeight: 1.55,
            color: "var(--text-secondary)",
            maxWidth: "50ch",
          }}
        >
          Worker models collaborate in a sandboxed CLI while a Stage Supervisor
          verifies, refines, and signs off before code hits disk.
        </motion.p>

        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14, ease: EASE_OUT }}
          className="ol-hero-actions"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {status === "idle" ? (
              <HeroWaitlistForm key={`hero-form-${resetVersion}`} />
            ) : (
              <motion.div
                key="hero-confirmed"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  width: "100%",
                  maxWidth: 440,
                  padding: "12px 14px",
                  borderRadius: 12,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-surface)",
                  fontSize: 14,
                  textAlign: "left",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      fontSize: 12,
                      fontWeight: 500,
                      ...mono,
                      color: "var(--success-fg)",
                      background: "var(--success-bg)",
                      padding: "3px 8px",
                      borderRadius: 6,
                      marginBottom: 4,
                    }}
                  >
                    <AnimatedCheckIcon />
                    Private beta
                  </span>
                  <div
                    style={{
                      color: "var(--text-primary)",
                      fontWeight: 500,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {email}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontSize: 12,
                      color: "var(--text-secondary)",
                    }}
                  >
                    Spot saved. Answer 3 quick questions below to match your v1 preset.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={reset}
                  style={{
                    border: 0,
                    background: "transparent",
                    color: "var(--text-secondary)",
                    fontSize: 12,
                    cursor: "pointer",
                    textDecoration: "underline",
                    flexShrink: 0,
                  }}
                >
                  Change
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <p
            style={{
              margin: "10px 0 0",
              fontSize: 13,
              color: "var(--text-secondary)",
            }}
          >
            {stats.totalCount > 0
              ? `${stats.totalCount} builders on the private beta waitlist`
              : "Private beta waitlist open."}
          </p>

          {status !== "idle" && (
            <div
              style={{
                marginTop: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
                flexWrap: "wrap",
                fontSize: 14,
              }}
            >
              <button
                type="button"
                className="ol-priority-link"
                onClick={jumpToFunnel}
                style={{
                  border: 0,
                  padding: 0,
                  background: "transparent",
                  color: "var(--accent)",
                  fontWeight: 500,
                  fontSize: 14,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  whiteSpace: "nowrap",
                  textDecoration: "underline",
                  textUnderlineOffset: 4,
                }}
              >
                Match my 4-pass preset
              </button>
            </div>
          )}
        </motion.div>
      </div>

      {/* Full-width OpenLoom isometric pipeline band */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.16, ease: EASE_OUT }}
        className="ol-hero-stage-band"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setHoverPaused(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") {
            setHoveredIndex(null);
            setHoverPaused(false);
          }
        }}
      >
        <div className="ol-hero-rail">
          <div
            className="ol-hero-rail-tabs"
            role="tablist"
            aria-label="Pipeline passes"
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % STACKS.length);
                setManualPaused(true);
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                setActiveIndex(
                  (prev) => (prev - 1 + STACKS.length) % STACKS.length
                );
                setManualPaused(true);
              }
            }}
          >
            {STACKS.map((stack, idx) => {
              const isCurrent = idx === inspectedIndex;
              return (
                <button
                  key={stack.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  className="ol-ticker-dot"
                  onClick={() => {
                    setActiveIndex(idx);
                    setManualPaused(true);
                  }}
                  style={{
                    border: isCurrent
                      ? "1px solid var(--accent)"
                      : "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    padding: "6px 12px",
                    background: isCurrent
                      ? "var(--bg-surface)"
                      : "transparent",
                    color: isCurrent
                      ? "var(--text-primary)"
                      : "var(--text-secondary)",
                    fontSize: 12,
                    fontWeight: 500,
                    ...mono,
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      color: isCurrent
                        ? "var(--accent)"
                        : "var(--text-secondary)",
                      marginRight: 6,
                    }}
                  >
                    {stack.num}
                  </span>
                  {stack.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="ol-hero-canvas">
          <IsometricStackCanvas
            activeIndex={activeIndex}
            hoveredIndex={hoveredIndex}
            onHover={setHoveredIndex}
            onSelect={(idx) => {
              setActiveIndex(idx);
              setManualPaused(true);
            }}
          />
        </div>

        <div
          className="ol-hero-rail ol-hero-rail-bottom"
          aria-live="polite"
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              padding: "3px 7px",
              borderRadius: 6,
              background: badgeColors[passStatus].bg,
              color: badgeColors[passStatus].fg,
              flexShrink: 0,
            }}
          >
            {passStatus}
          </span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={inspected.id}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -3 }}
              transition={{ duration: 0.12, ease: EASE_OUT }}
              style={{
                fontSize: 13,
                color: "var(--text-secondary)",
              }}
            >
              <strong
                style={{ color: "var(--text-primary)", fontWeight: 500 }}
              >
                {inspected.model}
              </strong>
              {": "}
              {inspected.detail}
            </motion.span>
          </AnimatePresence>
          {!prefersReduced && (
            <button
              type="button"
              onClick={() => setManualPaused((prev) => !prev)}
              aria-pressed={manualPaused}
              style={{
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "4px 10px",
                background: "var(--bg-surface)",
                color: "var(--text-secondary)",
                fontSize: 12,
                ...mono,
                cursor: "pointer",
              }}
            >
              {manualPaused ? "Resume flow" : "Pause"}
            </button>
          )}
        </div>
      </motion.div>
    </section>
  );
}

export function StakesSection() {
  return (
    <section
      id="why"
      style={{
        borderBottom: "1px solid var(--border-subtle)",
        background: "var(--bg-canvas)",
      }}
    >
      <div className="ol-section ol-stakes-split">
        <div>
          <motion.h2
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="ol-section-title"
            style={{ maxWidth: "16ch" }}
          >
            Why one-shot AI code breaks before deploy.
          </motion.h2>
          <p
            style={{
              margin: "16px 0 0",
              fontSize: 16,
              lineHeight: 1.6,
              color: "var(--text-secondary)",
              maxWidth: "42ch",
            }}
          >
            When one model plans, builds UI, wires logic, and grades its own
            diff in a single pass, the same three failures repeat.
          </p>
          <p
            style={{
              margin: "20px 0 0",
              paddingTop: 16,
              borderTop: "1px solid var(--border-subtle)",
              fontSize: 14,
              lineHeight: 1.6,
              color: "var(--text-primary)",
              maxWidth: "42ch",
            }}
          >
            OpenLoom places a Stage Supervisor between the model and your repo,
            checking sources and requiring revisions before your local{" "}
            <code>[y/N]</code> gate.
          </p>
        </div>

        <div>
          {FAILURE_ROWS.map((row, index) => (
            <motion.div
              key={row.label}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.42,
                delay: index * 0.05,
                ease: EASE_OUT,
              }}
              style={{
                padding:
                  index === 0
                    ? "0 0 24px"
                    : index === FAILURE_ROWS.length - 1
                      ? "24px 0 0"
                      : "24px 0",
                borderBottom:
                  index < FAILURE_ROWS.length - 1
                    ? "1px solid var(--border-subtle)"
                    : "none",
              }}
            >
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: "var(--accent)",
                  marginBottom: 6,
                }}
              >
                {row.label}
              </div>
              <h3 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 600 }}>
                {row.title}
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  lineHeight: 1.6,
                  color: "var(--text-secondary)",
                }}
              >
                {row.body}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PipelineSection() {
  return (
    <section id="pipeline" className="ol-section">
      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
        className="ol-section-title"
        style={{ marginBottom: 16, maxWidth: "24ch" }}
      >
        Four stage-gated passes, backed by multi-model oversight.
      </motion.h2>

      <motion.p
        initial={{ opacity: 0, y: 8 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.45, delay: 0.05, ease: EASE_OUT }}
        style={{
          margin: "0 0 36px",
          fontSize: 16,
          lineHeight: 1.55,
          color: "var(--text-secondary)",
          maxWidth: "58ch",
        }}
      >
        Separate Architect, UI, Code, and Security into four deterministic
        passes inside a locked local sandbox. Run the full open-core pipeline
        free with BYOK (zero token markup), or appoint a Stage Supervisor to
        manage multiple models on any pass.
      </motion.p>

      <div className="ol-steps" aria-label="Three-step setup plan">
        {USER_PLAN_STEPS.map((item) => (
          <div key={item.step} className="ol-step">
            <div style={{ ...mono, fontSize: 12, color: "var(--text-secondary)" }}>
              {item.step}
            </div>
            <div
              style={{
                marginTop: 4,
                fontSize: 16,
                fontWeight: 600,
                color: "var(--text-primary)",
              }}
            >
              {item.title}
            </div>
            <p
              style={{
                margin: "4px 0 0",
                fontSize: 13,
                lineHeight: 1.5,
                color: "var(--text-secondary)",
              }}
            >
              {item.body}
            </p>
          </div>
        ))}
      </div>

      <div className="ol-pipeline-grid">
        {PIPELINE_CARDS.map((card) => (
          <motion.div
            key={card.num}
            className="card"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: 0.45,
              delay: card.delay,
              ease: EASE_OUT,
            }}
            style={{
              border: "1px solid var(--border-subtle)",
              borderRadius: 12,
              background: "var(--bg-surface)",
              padding: 24,
            }}
          >
            <div style={{ ...mono, fontSize: 12, color: "var(--text-secondary)" }}>
              {card.num}
            </div>
            <h3 style={{ margin: "12px 0 8px", fontSize: 18, fontWeight: 600 }}>
              {card.title}
            </h3>
            <p
              style={{
                margin: "0 0 16px",
                fontSize: 14,
                lineHeight: 1.55,
                color: "var(--text-secondary)",
              }}
            >
              {card.description}
            </p>
            <div
              style={{
                ...mono,
                fontSize: 12,
                lineHeight: 1.7,
                color: "var(--text-primary)",
              }}
            >
              {card.footer}
            </div>
          </motion.div>
        ))}
      </div>

      <div style={{ marginTop: 48 }}>
        <h3
          style={{
            margin: "0 0 18px",
            fontSize: 22,
            fontWeight: 600,
            letterSpacing: "-0.01em",
          }}
        >
          Six guardrails enforced locally on your machine
        </h3>
        <div className="ol-features-grid">
          {CORE_FEATURES.map((feat) => (
            <div key={feat.tag} className="ol-well">
              <div style={{ fontSize: 12, color: "var(--accent)", fontWeight: 500 }}>
                {feat.tag}
              </div>
              <div
                style={{
                  marginTop: 6,
                  fontSize: 16,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                {feat.title}
              </div>
              <p
                style={{
                  margin: "6px 0 0",
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: "var(--text-secondary)",
                }}
              >
                {feat.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SupervisorSection() {
  return (
    <section
      id="supervisor"
      style={{
        borderTop: "1px solid var(--border-subtle)",
        background: "var(--bg-subtle)",
      }}
    >
      <div className="ol-security-inner">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="ol-section-title"
          style={{
            marginBottom: 14,
            maxWidth: "22ch",
          }}
        >
          Stop grading raw drafts. Put a Supervisor in charge.
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, delay: 0.05, ease: EASE_OUT }}
          style={{
            margin: "0 0 28px",
            fontSize: 16,
            lineHeight: 1.55,
            color: "var(--text-secondary)",
            maxWidth: "58ch",
          }}
        >
          Every other tool stops the moment one model takes a single shot.
          OpenLoom lets you assign a dedicated Supervisor model to run any
          stage, whether planning, UI, core code, or security.
        </motion.p>

        <div
          style={{
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            background: "var(--bg-surface)",
            padding: "16px 20px",
            marginBottom: 20,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div style={{ ...mono, fontSize: 12, color: "var(--text-secondary)" }}>
              Stage Supervisor orchestration
            </div>
            <div style={{ fontWeight: 600, fontSize: 16, marginTop: 4 }}>
              One Manager model directing collaborating workers on any pass
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {["Shared context", "Unlimited workers", "Source-checked"].map((label) => (
              <span
                key={label}
                style={{
                  ...mono,
                  fontSize: 12,
                  padding: "4px 10px",
                  borderRadius: 6,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--bg-elevated)",
                  color: "var(--text-secondary)",
                }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        <div className="ol-steps" style={{ marginBottom: 0 }}>
          {SUPERVISOR_STEPS.map((item, idx) => (
            <motion.div
              key={item.step}
              className="ol-step"
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.42, delay: idx * 0.06, ease: EASE_OUT }}
            >
              <div style={{ ...mono, fontSize: 12, color: "var(--text-secondary)" }}>
                {item.step}
              </div>
              <h3
                style={{
                  margin: "8px 0 6px",
                  fontSize: 18,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                {item.title}
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: "var(--text-secondary)",
                }}
              >
                {item.body}
              </p>
            </motion.div>
          ))}
        </div>

        <p
          style={{
            margin: "24px 0 0",
            paddingTop: 20,
            borderTop: "1px solid var(--border-subtle)",
            fontSize: 14,
            lineHeight: 1.55,
            color: "var(--text-secondary)",
          }}
        >
          <strong style={{ color: "var(--text-primary)", fontWeight: 600 }}>
            Included on the waitlist:
          </strong>{" "}
          Stage Supervisor orchestration with unlimited worker models per stage,
          full Studio access, the 4-pass sandboxed CLI, <code>[y/N]</code> gates,
          zero-port TLS relay, BYOK (zero markup), progressive local skills, and
          early v1 access when private beta opens.
        </p>
      </div>
    </section>
  );
}

function CheckLine({ text }: { text: string }) {
  return (
    <li
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        fontSize: 14,
        lineHeight: 1.5,
        color: "var(--text-primary)",
      }}
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        stroke="var(--text-secondary)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flexShrink: 0, marginTop: 3 }}
      >
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
      </svg>
      <span>{text}</span>
    </li>
  );
}

function FreeWaitlistCardForm() {
  const { submitWaitlist, isSubmittingWaitlist } = useEarlyAccess();
  const [waitlistInput, setWaitlistInput] = useState("");
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [waitlistError, setWaitlistError] = useState("");

  async function handleWaitlistSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingWaitlist) return;
    const candidate = waitlistInput.trim();
    if (!isValidEmail(candidate)) {
      setWaitlistError("Enter a valid email address.");
      return;
    }
    if (!agreedPrivacy) {
      setWaitlistError("Please agree to the Privacy Policy before joining.");
      return;
    }
    setWaitlistError("");
    const result = await submitWaitlist(candidate, "waitlist_card");
    if (!result.ok && result.error) {
      setWaitlistError(result.error);
    }
  }

  return (
    <motion.form
      key="card-waitlist-form"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      onSubmit={handleWaitlistSubmit}
      noValidate
    >
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          disabled={isSubmittingWaitlist}
          aria-label="Waitlist email address"
          placeholder="you@domain.com"
          value={waitlistInput}
          onChange={(e) => {
            setWaitlistInput(e.target.value);
            if (waitlistError) setWaitlistError("");
          }}
          style={{
            flex: "1 1 180px",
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
          disabled={isSubmittingWaitlist}
          whileTap={isSubmittingWaitlist ? undefined : { scale: 0.97 }}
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
            cursor: isSubmittingWaitlist ? "wait" : "pointer",
            opacity: isSubmittingWaitlist ? 0.72 : 1,
          }}
        >
          {isSubmittingWaitlist ? "Checking…" : "Join waitlist"}
        </motion.button>
      </div>
      <PrivacyConsentCheckbox
        id="card-privacy-consent"
        checked={agreedPrivacy}
        disabled={isSubmittingWaitlist}
        onChange={(next) => {
          setAgreedPrivacy(next);
          if (waitlistError) setWaitlistError("");
        }}
      />
      <ValidationError message={waitlistError} />
      <p
        style={{
          margin: "8px 0 0",
          fontSize: 12,
          color: "var(--text-secondary)",
        }}
      >
        No card required. Unsubscribe anytime.
      </p>
    </motion.form>
  );
}

const FAILURE_HEADINGS: Partial<
  Record<
    RegistrationFailureReason,
    { title: string; subtitle: string; cta: string }
  >
> = {
  duplicate: {
    title: "Email already registered",
    subtitle:
      "This address already exists in our waitlist database. No duplicate entry was created.",
    cta: "Try another email",
  },
  network: {
    title: "Registration could not be saved",
    subtitle:
      "We could not complete the waitlist database check. Please try again in a moment.",
    cta: "Try again",
  },
};

function AnimatedOutcomeIcon({ outcome }: { outcome: "success" | "error" }) {
  const prefersReduced = useReducedMotion();
  const isError = outcome === "error";
  const ringStroke = isError ? "var(--danger-fg)" : "var(--success-fg)";
  const badgeBg = isError ? "var(--danger-bg)" : "var(--success-bg)";

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: prefersReduced ? 0.14 : 0.34, ease: EASE_OUT }}
      style={{
        width: 76,
        height: 76,
        borderRadius: "50%",
        background: badgeBg,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        margin: "0 auto",
      }}
    >
      <svg
        width="44"
        height="44"
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <motion.circle
          cx="22"
          cy="22"
          r="19"
          stroke={ringStroke}
          strokeWidth="2.2"
          strokeLinecap="round"
          initial={
            prefersReduced
              ? { opacity: 0 }
              : { pathLength: 0, opacity: 0.35 }
          }
          animate={
            prefersReduced ? { opacity: 1 } : { pathLength: 1, opacity: 1 }
          }
          transition={{
            duration: prefersReduced ? 0.15 : 0.42,
            ease: EASE_OUT,
          }}
        />
        {isError ? (
          <>
            <motion.path
              d="M16 16 28 28"
              stroke={ringStroke}
              strokeWidth="2.8"
              strokeLinecap="round"
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { pathLength: 0, opacity: 0.2 }
              }
              animate={
                prefersReduced ? { opacity: 1 } : { pathLength: 1, opacity: 1 }
              }
              transition={{
                duration: prefersReduced ? 0.15 : 0.22,
                delay: prefersReduced ? 0 : 0.16,
                ease: EASE_OUT,
              }}
            />
            <motion.path
              d="M28 16 16 28"
              stroke={ringStroke}
              strokeWidth="2.8"
              strokeLinecap="round"
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { pathLength: 0, opacity: 0.2 }
              }
              animate={
                prefersReduced ? { opacity: 1 } : { pathLength: 1, opacity: 1 }
              }
              transition={{
                duration: prefersReduced ? 0.15 : 0.22,
                delay: prefersReduced ? 0 : 0.26,
                ease: EASE_OUT,
              }}
            />
          </>
        ) : (
          <motion.path
            d="M14 22.5 19.5 28 30.5 16.5"
            stroke={ringStroke}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { pathLength: 0, opacity: 0.2 }
            }
            animate={
              prefersReduced ? { opacity: 1 } : { pathLength: 1, opacity: 1 }
            }
            transition={{
              duration: prefersReduced ? 0.15 : 0.32,
              delay: prefersReduced ? 0 : 0.18,
              ease: EASE_OUT,
            }}
          />
        )}
      </svg>
    </motion.div>
  );
}

export function RegistrationSuccessDialog() {
  const prefersReduced = useReducedMotion();
  const { registrationNotice, dismissRegistrationNotice } = useEarlyAccess();

  useEffect(() => {
    if (!registrationNotice) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismissRegistrationNotice();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [registrationNotice, dismissRegistrationNotice]);

  const isError = registrationNotice?.outcome === "error";
  const failureMeta =
    FAILURE_HEADINGS[registrationNotice?.failureReason ?? "network"] ??
    FAILURE_HEADINGS.network!;

  return (
    <AnimatePresence>
      {registrationNotice && (
        <motion.div
          key={`reg-backdrop-${registrationNotice.id}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.12 : 0.2, ease: EASE_OUT }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="registration-outcome-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) dismissRegistrationNotice();
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 75,
            background: "rgba(11, 13, 17, 0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <motion.div
            key={`reg-panel-${registrationNotice.id}`}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 8, scale: 0.97 }
            }
            transition={{ duration: prefersReduced ? 0.12 : 0.26, ease: EASE_OUT }}
            style={{
              position: "relative",
              width: "100%",
              maxWidth: 460,
              borderRadius: 14,
              border: isError
                ? "1px solid var(--danger-fg)"
                : "1px solid var(--border-subtle)",
              background: "var(--bg-surface)",
              boxShadow: "var(--card-shadow)",
              padding: "32px 28px 28px",
              color: "var(--text-primary)",
              textAlign: "center",
            }}
          >
            <button
              type="button"
              onClick={dismissRegistrationNotice}
              aria-label="Close dialog"
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                width: 36,
                height: 36,
                background: "var(--bg-elevated)",
                color: "var(--text-secondary)",
                fontSize: 18,
                lineHeight: 1,
                cursor: "pointer",
              }}
            >
              ×
            </button>

            <AnimatedOutcomeIcon outcome={registrationNotice.outcome} />

            <h2
              id="registration-outcome-title"
              style={{
                margin: "20px 0 8px",
                fontSize: 24,
                fontWeight: 600,
                letterSpacing: "-0.02em",
              }}
            >
              {isError ? failureMeta.title : "Private Beta waitlist confirmed"}
            </h2>

            <p
              style={{
                margin: "0 auto 22px",
                maxWidth: 360,
                fontSize: 14,
                lineHeight: 1.55,
                color: "var(--text-secondary)",
              }}
            >
              {isError
                ? failureMeta.subtitle
                : "Your email is saved for early v1 access with full Studio access and unlimited worker models per stage."}
            </p>

            <div
              style={{
                border: "1px solid var(--border-subtle)",
                borderRadius: 12,
                background: "var(--bg-subtle)",
                padding: "4px 16px",
                textAlign: "left",
                marginBottom: 22,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  padding: "11px 0",
                  borderBottom: "1px solid var(--border-subtle)",
                  fontSize: 14,
                }}
              >
                <span style={{ color: "var(--text-secondary)" }}>Email</span>
                <span style={{ fontWeight: 500, wordBreak: "break-all" }}>
                  {registrationNotice.email}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  padding: "11px 0",
                  borderBottom: "1px solid var(--border-subtle)",
                  fontSize: 14,
                }}
              >
                <span style={{ color: "var(--text-secondary)" }}>
                  {isError ? "Attempted" : "Status"}
                </span>
                <span
                  style={{
                    ...mono,
                    fontSize: 12,
                    fontWeight: 600,
                    color: isError ? "var(--danger-fg)" : "var(--success-fg)",
                  }}
                >
                  {isError ? "WAITLIST REQUEST" : "PRIVATE BETA WAITLIST"}
                </span>
              </div>

              {isError ? (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "11px 0",
                    fontSize: 14,
                  }}
                >
                  <span style={{ color: "var(--text-secondary)", flexShrink: 0 }}>
                    Reason
                  </span>
                  <span
                    style={{
                      color: "var(--danger-fg)",
                      fontWeight: 500,
                      textAlign: "right",
                    }}
                  >
                    {registrationNotice.message}
                  </span>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    padding: "11px 0",
                    fontSize: 14,
                  }}
                >
                  <span style={{ color: "var(--text-secondary)" }}>Access</span>
                  <span style={{ ...mono, fontWeight: 500 }}>
                    Full Studio · Unlimited workers
                  </span>
                </div>
              )}
            </div>

            <motion.button
              type="button"
              onClick={dismissRegistrationNotice}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.14, ease: EASE_OUT }}
              style={{
                width: "100%",
                height: 46,
                borderRadius: 8,
                border: 0,
                background: "var(--btn-primary-bg)",
                color: "var(--btn-primary-fg)",
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {isError ? failureMeta.cta : "Done"}
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EarlyAccessSection() {
  const { email, status, stats, syncError, resetVersion, reset } =
    useEarlyAccess();

  return (
    <section
      id="early-access"
      style={{
        borderTop: "1px solid var(--border-subtle)",
        background: "var(--bg-canvas)",
      }}
    >
      <div className="ol-security-inner">
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="ol-section-title"
          style={{
            marginBottom: 14,
            maxWidth: "24ch",
          }}
        >
          Claim early v1 access on the private beta waitlist.
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, delay: 0.06, ease: EASE_OUT }}
          style={{
            margin: "0 0 32px",
            fontSize: 16,
            lineHeight: 1.55,
            color: "var(--text-secondary)",
            maxWidth: "60ch",
          }}
        >
          Everything OpenLoom ships at launch lives on one waitlist: Stage
          Supervisor orchestration with unlimited worker models per stage, full
          Studio access, the 4-pass sandboxed CLI, local{" "}
          <code>[y/N]</code> approval gates, and zero-markup BYOK.
        </motion.p>

        <div className="ol-access-grid">
          {/* Unified Feature & Value Column */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0, ease: EASE_OUT }}
            style={{
              borderRadius: 14,
              padding: 28,
              background: "var(--bg-well)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                minHeight: 28,
                marginBottom: 10,
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                }}
              >
                Included at v1 launch
              </h3>
              <span
                style={{
                  ...mono,
                  fontSize: 12,
                  color: "var(--text-secondary)",
                  background: "var(--bg-surface)",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {stats.totalCount > 0
                  ? `${stats.totalCount} in queue`
                  : "Private beta"}
              </span>
            </div>
            <p
              style={{
                margin: "0 0 20px",
                fontSize: 14,
                lineHeight: 1.55,
                color: "var(--text-secondary)",
              }}
            >
              No stripped-down starter box. Reserve your address once and walk
              straight into the complete supervised workspace when v1 opens.
            </p>

            <ul
              style={{
                listStyle: "none",
                margin: 0,
                padding: 0,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <CheckLine text="Stage Supervisor with unlimited worker models per stage" />
              <CheckLine text="Full Studio access plus 4-pass CLI sandbox and [y/N] gates" />
              <CheckLine text="Zero-port TLS relay, BYOK (0% markup), and progressive SKILL.md" />
              <CheckLine text="Early v1 access the moment the private beta cohort opens" />
            </ul>
          </motion.div>

          {/* Unified Waitlist Form Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
            style={{
              border: "1px solid var(--border-subtle)",
              borderRadius: 14,
              padding: 28,
              background: "var(--bg-surface)",
              boxShadow: "var(--card-shadow)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                minHeight: 28,
                marginBottom: 10,
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: 22,
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                }}
              >
                Join the waitlist
              </h3>
              <span
                style={{
                  ...mono,
                  fontSize: 12,
                  color: "var(--accent-tint-fg)",
                  background: "var(--accent-tint-bg)",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                Early v1
              </span>
            </div>
            <p
              style={{
                margin: "0 0 20px",
                fontSize: 14,
                lineHeight: 1.55,
                color: "var(--text-secondary)",
              }}
            >
              Enter your email to lock in early v1 access, then match your
              4-pass preset so your workspace opens configured for your stack.
            </p>

            <div style={{ marginTop: "auto" }}>
              <AnimatePresence mode="popLayout" initial={false}>
                {status === "idle" ? (
                  <FreeWaitlistCardForm key={`waitlist-card-${resetVersion}`} />
                ) : (
                  <motion.div
                    key="card-waitlist-done"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: EASE_OUT }}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 14px",
                      borderRadius: 8,
                      background: "var(--success-bg)",
                      color: "var(--success-fg)",
                      fontSize: 13,
                      fontWeight: 500,
                    }}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <AnimatedCheckIcon />
                      {`On private beta waitlist: ${email}`}
                    </span>
                    <button
                      type="button"
                      onClick={reset}
                      style={{
                        border: 0,
                        background: "transparent",
                        color: "var(--success-fg)",
                        fontSize: 12,
                        textDecoration: "underline",
                        cursor: "pointer",
                      }}
                    >
                      Reset
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
              <ValidationError message={syncError} />
            </div>
          </motion.div>
        </div>

        <WaitlistAskFunnel />
      </div>
    </section>
  );
}
