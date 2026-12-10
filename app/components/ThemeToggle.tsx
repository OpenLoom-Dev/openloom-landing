"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import {
  COOKIE_CONSENT_NAME,
  THEME_PREF_COOKIE_NAME,
  parseCookieConsent,
  readCookie,
  writeCookie,
} from "@/lib/cookies";

export type ThemeMode = "light" | "system" | "dark";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "openloom.theme";
const EASE_OUT_CSS = "cubic-bezier(0.23, 1, 0.32, 1)";

const listeners = new Set<() => void>();

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  return mode === "system" ? getSystemTheme() : mode;
}

function applyDocumentTheme(resolved: ResolvedTheme) {
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.style.colorScheme = resolved;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  const onMediaChange = () => {
    const mode = getSnapshot();
    if (mode === "system") {
      applyDocumentTheme(media.matches ? "dark" : "light");
    }
    listener();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      applyDocumentTheme(resolveTheme(getSnapshot()));
      listener();
    }
  };

  media.addEventListener("change", onMediaChange);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onMediaChange);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // Ignore storage read restrictions.
  }
  return "system";
}

function getServerSnapshot(): ThemeMode {
  return "system";
}

function commitThemeMode(nextMode: ThemeMode) {
  const resolved = resolveTheme(nextMode);
  applyDocumentTheme(resolved);
  try {
    window.localStorage.setItem(STORAGE_KEY, nextMode);
    const consent = parseCookieConsent(readCookie(COOKIE_CONSENT_NAME));
    if (consent?.preferences) {
      writeCookie(THEME_PREF_COOKIE_NAME, nextMode);
    }
  } catch {
    // Ignore storage errors
  }
  listeners.forEach((listener) => listener());
}

const MODE_OPTIONS: readonly {
  id: ThemeMode;
  label: string;
}[] = [
  { id: "light", label: "Light mode" },
  { id: "system", label: "Device theme" },
  { id: "dark", label: "Dark mode" },
];

function ThemeIcon({ mode }: { mode: ThemeMode }) {
  if (mode === "light") {
    return (
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    );
  }

  if (mode === "system") {
    return (
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </svg>
    );
  }

  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function ThemeToggle({
  thumbId = "ol-theme-switch-thumb",
}: {
  thumbId?: string;
}) {
  const mode = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const prefersReduced = useReducedMotion();
  const groupRef = useRef<HTMLDivElement | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    // Keep DOM synchronized on mount if system preference drifted before hydration.
    applyDocumentTheme(resolveTheme(getSnapshot()));

    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      document.documentElement.classList.remove("ol-theme-transition");
    };
  }, []);

  async function selectMode(
    nextMode: ThemeMode,
    buttonEl: HTMLButtonElement | null
  ) {
    if (nextMode === mode) return;

    const prevResolved = resolveTheme(mode);
    const nextResolved = resolveTheme(nextMode);

    if (prevResolved === nextResolved) {
      commitThemeMode(nextMode);
      return;
    }

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => {
        ready: Promise<void>;
      };
    };

    if (typeof doc.startViewTransition === "function") {
      const rect = (buttonEl ?? groupRef.current)?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 64;
      const y = rect ? rect.top + rect.height / 2 : 32;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      let committed = false;
      try {
        const transition = doc.startViewTransition(() => {
          flushSync(() => {
            commitThemeMode(nextMode);
            committed = true;
          });
        });

        await transition.ready;

        if (prefersReduced) {
          document.documentElement.animate(
            { opacity: [0, 1] },
            {
              duration: 240,
              easing: EASE_OUT_CSS,
              pseudoElement: "::view-transition-new(root)",
            }
          );
        } else {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 620,
              easing: EASE_OUT_CSS,
              pseudoElement: "::view-transition-new(root)",
            }
          );
        }
        return;
      } catch {
        if (committed) return;
      }
    }

    if (!prefersReduced) {
      document.documentElement.classList.add("ol-theme-transition");
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      fallbackTimerRef.current = window.setTimeout(() => {
        document.documentElement.classList.remove("ol-theme-transition");
      }, 440);
    }
    commitThemeMode(nextMode);
  }

  return (
    <div
      ref={groupRef}
      role="radiogroup"
      aria-label="Color theme"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 2,
        padding: 3,
        height: 40,
        borderRadius: 8,
        border: "1px solid var(--border-subtle)",
        background: "var(--bg-well)",
      }}
    >
      {MODE_OPTIONS.map((option) => {
        const isActive = mode === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={option.label}
            title={option.label}
            onClick={(e) => selectMode(option.id, e.currentTarget)}
            style={{
              position: "relative",
              width: 32,
              height: 32,
              border: 0,
              padding: 0,
              borderRadius: 6,
              background: "transparent",
              color: isActive ? "var(--text-primary)" : "var(--text-secondary)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "color 150ms ease",
            }}
          >
            {isActive && (
              <motion.span
                layoutId={thumbId}
                aria-hidden="true"
                transition={
                  prefersReduced
                    ? { duration: 0.1 }
                    : { type: "spring", stiffness: 500, damping: 36 }
                }
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 6,
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  boxShadow: "0 1px 2px rgba(0, 0, 0, 0.08)",
                }}
              />
            )}
            <span
              style={{
                position: "relative",
                zIndex: 1,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ThemeIcon mode={option.id} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
