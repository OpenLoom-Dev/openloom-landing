"use client";

import { useEffect, useRef } from "react";
import { ThemeToggle } from "./ThemeToggle";

export type MobileMenuLink = {
  href: string;
  label: string;
};

const DEFAULT_LINKS: readonly MobileMenuLink[] = [
  { href: "#why", label: "Why 4 passes" },
  { href: "#pipeline", label: "Pipeline" },
  { href: "#supervisor", label: "Stage Supervisor" },
  { href: "#early-access", label: "Join Waitlist" },
];

export function MobileMenu({
  links = DEFAULT_LINKS,
}: {
  links?: readonly MobileMenuLink[];
}) {
  const detailsRef = useRef<HTMLDetailsElement | null>(null);

  useEffect(() => {
    function handleOutsidePointerDown(event: PointerEvent) {
      const details = detailsRef.current;
      if (!details || !details.open) return;
      if (event.target instanceof Node && !details.contains(event.target)) {
        details.open = false;
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && detailsRef.current?.open) {
        detailsRef.current.open = false;
      }
    }

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <details ref={detailsRef} className="ol-menu">
      <summary aria-label="Toggle navigation menu" title="Menu">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </svg>
      </summary>
      <div
        className="ol-menu-panel"
        onClick={(event) => {
          if (!(event.target instanceof Element) || !event.target.closest("a")) return;
          event.currentTarget.closest("details")?.removeAttribute("open");
        }}
      >
        <nav aria-label="Primary, compact" style={{ display: "grid", gap: 2 }}>
          {links.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div
          style={{
            marginTop: 6,
            paddingTop: 10,
            paddingLeft: 10,
            paddingRight: 4,
            paddingBottom: 2,
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <span
            style={{
              fontSize: 13.5,
              color: "var(--text-secondary)",
              fontWeight: 500,
            }}
          >
            Theme
          </span>
          <ThemeToggle thumbId="ol-theme-switch-thumb-mobile" />
        </div>
      </div>
    </details>
  );
}
