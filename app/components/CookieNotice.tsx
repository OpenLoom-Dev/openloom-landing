"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  COOKIE_CONSENT_NAME,
  OPEN_COOKIE_SETTINGS_EVENT,
  THEME_PREF_COOKIE_NAME,
  eraseCookie,
  parseCookieConsent,
  readCookie,
  writeCookie,
  type CookieConsentRecord,
} from "@/lib/cookies";

type ConsentSnapshot = "server" | "unset" | "essential" | "all";

const consentListeners = new Set<() => void>();

function notifyConsentListeners() {
  consentListeners.forEach((listener) => listener());
}

function subscribeConsent(listener: () => void) {
  consentListeners.add(listener);
  return () => {
    consentListeners.delete(listener);
  };
}

function getConsentSnapshot(): ConsentSnapshot {
  const existing = parseCookieConsent(readCookie(COOKIE_CONSENT_NAME));
  if (!existing) return "unset";
  return existing.preferences ? "all" : "essential";
}

function getServerConsentSnapshot(): ConsentSnapshot {
  return "server";
}

export function CookieNotice() {
  const consentSnapshot = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );
  const [forceOpen, setForceOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [draftPreferences, setDraftPreferences] = useState<boolean | null>(
    null
  );

  useEffect(() => {
    const handleOpen = () => {
      const current = getConsentSnapshot();
      setDraftPreferences(current === "essential" ? false : true);
      setDismissed(false);
      setShowCustomize(true);
      setForceOpen(true);
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);
    return () =>
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpen);
  }, []);

  const visible =
    consentSnapshot !== "server" &&
    (forceOpen || (consentSnapshot === "unset" && !dismissed));

  if (!visible) return null;

  const allowPreferences =
    draftPreferences ?? (consentSnapshot === "essential" ? false : true);

  function closeNotice() {
    setForceOpen(false);
    setDismissed(true);
    setShowCustomize(false);
    setDraftPreferences(null);
  }

  function saveConsent(preferencesEnabled: boolean) {
    const payload: CookieConsentRecord = {
      essential: true,
      preferences: preferencesEnabled,
      updatedAt: new Date().toISOString(),
    };
    writeCookie(COOKIE_CONSENT_NAME, JSON.stringify(payload));

    if (preferencesEnabled) {
      try {
        const theme = localStorage.getItem("openloom.theme");
        if (theme === "light" || theme === "dark") {
          writeCookie(THEME_PREF_COOKIE_NAME, theme);
        }
      } catch {
        // Ignore storage read restrictions.
      }
    } else {
      eraseCookie(THEME_PREF_COOKIE_NAME);
    }

    notifyConsentListeners();
    closeNotice();
  }

  return (
    <aside
      role="region"
      aria-label="Cookie preferences"
      style={{
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: 65,
        width: "calc(100% - 32px)",
        maxWidth: 420,
        borderRadius: 14,
        border: "1px solid var(--border-subtle)",
        background: "var(--bg-surface)",
        boxShadow: "var(--card-shadow)",
        padding: 20,
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          marginBottom: 8,
        }}
      >
        <h2
          style={{
            margin: 0,
            fontFamily: "var(--font-display)",
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          Cookies and storage preferences
        </h2>
        <button
          type="button"
          onClick={closeNotice}
          aria-label="Dismiss cookie notice"
          style={{
            border: "1px solid var(--border-subtle)",
            borderRadius: 8,
            width: 30,
            height: 30,
            background: "var(--bg-elevated)",
            color: "var(--text-secondary)",
            fontSize: 16,
            lineHeight: 1,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          ×
        </button>
      </div>

      <p
        style={{
          margin: 0,
          fontSize: 13,
          lineHeight: 1.55,
          color: "var(--text-secondary)",
        }}
      >
        OpenLoom uses strictly necessary cookies and local storage to preserve
        waitlist security and site state, plus optional preference storage. Read
        our{" "}
        <Link
          href="/cookies"
          style={{
            color: "var(--text-primary)",
            textDecoration: "underline",
            textUnderlineOffset: 3,
          }}
        >
          Cookie Policy
        </Link>
        .
      </p>

      {showCustomize && (
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 12,
            border: "1px solid var(--border-subtle)",
            background: "var(--bg-well)",
            display: "grid",
            gap: 10,
            fontSize: 13,
          }}
        >
          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
              color: "var(--text-secondary)",
            }}
          >
            <input
              type="checkbox"
              checked
              disabled
              style={{ marginTop: 2, accentColor: "var(--accent)" }}
            />
            <span>
              <strong style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Strictly necessary
              </strong>{" "}
              (always active for consent state, session safety, and waitlist forms)
            </span>
          </label>

          <label
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
              color: "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={allowPreferences}
              onChange={(e) => setDraftPreferences(e.target.checked)}
              style={{
                marginTop: 2,
                accentColor: "var(--accent)",
                cursor: "pointer",
              }}
            />
            <span>
              <strong style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Preferences
              </strong>{" "}
              (remembers optional interface and theme display preferences)
            </span>
          </label>
        </div>
      )}

      <div
        style={{
          marginTop: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setShowCustomize((prev) => !prev)}
          style={{
            border: 0,
            padding: 0,
            background: "transparent",
            color: "var(--text-secondary)",
            fontSize: 12.5,
            textDecoration: "underline",
            textUnderlineOffset: 3,
            cursor: "pointer",
          }}
        >
          {showCustomize ? "Hide options" : "Manage options"}
        </button>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => saveConsent(false)}
            style={{
              height: 36,
              padding: "0 12px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-elevated)",
              color: "var(--text-primary)",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Essential only
          </button>

          {showCustomize ? (
            <button
              type="button"
              onClick={() => saveConsent(allowPreferences)}
              style={{
                height: 36,
                padding: "0 14px",
                borderRadius: 8,
                border: 0,
                background: "var(--btn-primary-bg)",
                color: "var(--btn-primary-fg)",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Save choices
            </button>
          ) : (
            <button
              type="button"
              onClick={() => saveConsent(true)}
              style={{
                height: 36,
                padding: "0 14px",
                borderRadius: 8,
                border: 0,
                background: "var(--btn-primary-bg)",
                color: "var(--btn-primary-fg)",
                fontSize: 13,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Accept all
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
