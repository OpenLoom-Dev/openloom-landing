"use client";

import { openCookieSettings } from "@/lib/cookies";

export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      style={{
        height: 40,
        padding: "0 16px",
        borderRadius: 8,
        border: "1px solid var(--border-subtle)",
        background: "var(--bg-surface)",
        color: "var(--text-primary)",
        fontSize: 13.5,
        fontWeight: 500,
        cursor: "pointer",
      }}
    >
      Manage cookie settings
    </button>
  );
}
