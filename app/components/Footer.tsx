"use client";

import Link from "next/link";
import { openCookieSettings } from "@/lib/cookies";
import { BrandLogo } from "./BrandLogo";

const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

export function Footer({
  statusLabel = "Private beta in development",
}: {
  statusLabel?: string;
}) {
  return (
    <footer className="ol-footer">
      <Link
        href="/"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          fontFamily: "var(--font-display)",
          fontWeight: 600,
          fontSize: 16,
          color: "var(--text-primary)",
        }}
      >
        <BrandLogo />
        <span>OpenLoom</span>
      </Link>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <Link
          href="/privacy"
          style={{
            textDecoration: "underline",
            textUnderlineOffset: 3,
          }}
        >
          Privacy Policy
        </Link>
        <Link
          href="/cookies"
          style={{
            textDecoration: "underline",
            textUnderlineOffset: 3,
          }}
        >
          Cookie Policy
        </Link>
        <button
          type="button"
          onClick={openCookieSettings}
          style={{
            border: 0,
            padding: 0,
            background: "transparent",
            color: "inherit",
            font: "inherit",
            textDecoration: "underline",
            textUnderlineOffset: 3,
            cursor: "pointer",
          }}
        >
          Cookie settings
        </button>
        <span style={mono}>{statusLabel}</span>
      </div>
    </footer>
  );
}
