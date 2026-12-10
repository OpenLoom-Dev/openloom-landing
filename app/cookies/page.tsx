import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "../components/BrandLogo";
import { CookiePreferencesButton } from "../components/CookiePreferencesButton";
import { Footer } from "../components/Footer";
import { MobileMenu } from "../components/MobileMenu";
import { ThemeToggle } from "../components/ThemeToggle";

export const metadata: Metadata = {
  title: "Cookie Policy · OpenLoom",
  description:
    "Details on the strictly necessary cookies, preference cookies, and browser local storage OpenLoom uses, plus how to manage your choices.",
};

const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

type CookieInventoryRow = {
  name: string;
  mechanism: string;
  category: string;
  duration: string;
  purpose: string;
};

const COOKIE_INVENTORY: readonly CookieInventoryRow[] = [
  {
    name: "openloom_cookie_consent",
    mechanism: "First-party HTTP cookie",
    category: "Strictly necessary",
    duration: "365 days",
    purpose:
      "Records your cookie preference choices so the notice remembers your settings across visits.",
  },
  {
    name: "openloom_theme_pref",
    mechanism: "First-party HTTP cookie",
    category: "Preferences (optional)",
    duration: "365 days",
    purpose:
      "Syncs your selected light or dark display preference when preference cookies are enabled.",
  },
  {
    name: "openloom.theme",
    mechanism: "Browser localStorage",
    category: "Strictly necessary",
    duration: "Until cleared",
    purpose:
      "Applies your chosen color scheme before first paint to prevent theme flash on load.",
  },
  {
    name: "openloom.early_access.v1",
    mechanism: "Browser localStorage",
    category: "Strictly necessary",
    duration: "Until cleared or reset",
    purpose:
      "Maintains your confirmed waitlist status and optional onboarding preset answers in the UI.",
  },
];

const SECTIONS = [
  {
    id: "what-are-cookies",
    title: "1. What Cookies and Similar Technologies Are",
    paragraphs: [
      "Cookies are small text files placed on your browser or device when you visit a website. Similar client-side technologies include browser localStorage, sessionStorage, and security request tokens.",
      "OpenLoom uses first-party cookies and local browser storage carefully and transparently to keep our website reliable, remember your consent choices, and preserve your selected display theme and waitlist status.",
    ],
  },
  {
    id: "categories",
    title: "2. Categories of Cookies and Storage We Use",
    bullets: [
      {
        label: "Strictly necessary cookies and storage",
        detail:
          "Required for core site functionality, recording your cookie consent preference, keeping form submissions safe against automated abuse, and preserving your confirmed waitlist session state. These cannot be switched off without breaking expected functionality.",
      },
      {
        label: "Preference cookies and storage",
        detail:
          "Optional storage that remembers interface settings such as your selected theme mode across sessions. Choosing Essential only disables optional preference cookies.",
      },
      {
        label: "Infrastructure and edge security tokens",
        detail:
          "Our cloud hosting and network edge providers may process strictly necessary connection or rate-limiting tokens during page delivery to defend against distributed attacks and maintain availability.",
      },
      {
        label: "No third-party advertising cookies",
        detail:
          "OpenLoom does not place third-party behavioral advertising cookies, cross-site tracking pixels, or ad-network identifiers on this website.",
      },
    ],
  },
  {
    id: "manage-choices",
    title: "3. How You Can Manage or Withdraw Consent",
    paragraphs: [
      "You are always in control of non-essential cookies and browser storage. Use the Cookie settings controls below or in the site footer at any time to switch between Essential only and Accept all.",
      "You can also configure your web browser (such as Chrome, Firefox, Safari, or Edge) to block, inspect, or delete cookies and site data automatically. If you restrict strictly necessary cookies or clear browser localStorage, your saved theme or waitlist confirmation display may reset until you re-enter it.",
    ],
  },
  {
    id: "privacy-signals",
    title: "4. Global Privacy Control and Do Not Track",
    paragraphs: [
      "Because OpenLoom does not sell personal information or deploy cross-context behavioral advertising cookies, no ad-sharing activity takes place regardless of browser signal state. Where required by law, we treat recognized preference signals consistently with our Privacy Policy.",
    ],
  },
  {
    id: "updates-contact",
    title: "5. Updates and Contact",
    paragraphs: [
      "We may revise this Cookie Policy if we introduce new site features or infrastructure providers. Any changes take effect when published on this page with an updated effective date.",
      "Questions about cookies or our Privacy Policy can be directed to shivangmdev@gmail.com.",
    ],
  },
] as const;

export default function CookiesPage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-canvas)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
        display: "flex",
        flexDirection: "column",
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
          OpenLoom
        </Link>

        <nav className="ol-nav" aria-label="Primary">
          <Link href="/">Home</Link>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/#early-access">Waitlist</Link>
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <MobileMenu
            links={[
              { href: "/", label: "Home" },
              { href: "/privacy", label: "Privacy Policy" },
              { href: "/#early-access", label: "Join Waitlist" },
            ]}
          />
          <div className="ol-header-theme">
            <ThemeToggle />
          </div>
          <Link
            href="/#early-access"
            className="btn ol-header-cta"
            style={{
              background: "var(--btn-primary-bg)",
              color: "var(--btn-primary-fg)",
              fontSize: 14,
              fontWeight: 500,
              padding: "10px 16px",
              borderRadius: 8,
            }}
          >
            Join Waitlist
          </Link>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          width: "100%",
          maxWidth: 820,
          margin: "0 auto",
          padding: "56px 24px 80px",
        }}
      >
        <div style={{ marginBottom: 32 }}>
          <span
            style={{
              ...mono,
              fontSize: 12,
              fontWeight: 500,
              color: "var(--accent-tint-fg)",
              background: "var(--accent-tint-bg)",
              padding: "4px 10px",
              borderRadius: 6,
              display: "inline-block",
              marginBottom: 14,
            }}
          >
            Effective date: December 10, 2026
          </span>

          <h1
            className="ol-section-title"
            style={{
              margin: "0 0 14px",
              fontSize: "clamp(32px, 5vw, 48px)",
            }}
          >
            Cookie Policy
          </h1>

          <p
            style={{
              margin: "0 0 20px",
              fontSize: 16,
              lineHeight: 1.6,
              color: "var(--text-secondary)",
              maxWidth: "62ch",
            }}
          >
            This Cookie Policy explains how OpenLoom uses first-party cookies
            and browser storage alongside our{" "}
            <Link
              href="/privacy"
              style={{
                color: "var(--text-primary)",
                textDecoration: "underline",
                textUnderlineOffset: 3,
              }}
            >
              Privacy Policy
            </Link>
            .
          </p>

          <CookiePreferencesButton />
        </div>

        <section
          aria-label="Cookie and storage inventory"
          style={{
            border: "1px solid var(--border-subtle)",
            borderRadius: 14,
            background: "var(--bg-surface)",
            padding: 24,
            marginBottom: 40,
            overflowX: "auto",
          }}
        >
          <h2
            style={{
              margin: "0 0 14px",
              fontFamily: "var(--font-display)",
              fontSize: 18,
              fontWeight: 600,
            }}
          >
            Cookies and browser storage inventory
          </h2>

          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13.5,
              textAlign: "left",
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <th style={{ padding: "10px 10px 10px 0", fontWeight: 600 }}>
                  Name
                </th>
                <th style={{ padding: "10px", fontWeight: 600 }}>Type</th>
                <th style={{ padding: "10px", fontWeight: 600 }}>Category</th>
                <th style={{ padding: "10px", fontWeight: 600 }}>Duration</th>
                <th style={{ padding: "10px 0 10px 10px", fontWeight: 600 }}>
                  Purpose
                </th>
              </tr>
            </thead>
            <tbody>
              {COOKIE_INVENTORY.map((row) => (
                <tr
                  key={row.name}
                  style={{
                    borderBottom: "1px solid var(--border-subtle)",
                    verticalAlign: "top",
                  }}
                >
                  <td
                    style={{
                      padding: "12px 10px 12px 0",
                      ...mono,
                      fontSize: 12.5,
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row.name}
                  </td>
                  <td
                    style={{
                      padding: "12px 10px",
                      color: "var(--text-secondary)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row.mechanism}
                  </td>
                  <td
                    style={{
                      padding: "12px 10px",
                      color: "var(--text-primary)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row.category}
                  </td>
                  <td
                    style={{
                      padding: "12px 10px",
                      color: "var(--text-secondary)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {row.duration}
                  </td>
                  <td
                    style={{
                      padding: "12px 0 12px 10px",
                      color: "var(--text-secondary)",
                      lineHeight: 1.5,
                      minWidth: 220,
                    }}
                  >
                    {row.purpose}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div style={{ display: "grid", gap: 36 }}>
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              style={{
                scrollMarginTop: 92,
                paddingBottom: 28,
                borderBottom: "1px solid var(--border-subtle)",
              }}
            >
              <h2
                style={{
                  margin: "0 0 12px",
                  fontFamily: "var(--font-display)",
                  fontSize: 21,
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                }}
              >
                {section.title}
              </h2>

              {"paragraphs" in section &&
                section.paragraphs.map((text, idx) => (
                  <p
                    key={idx}
                    style={{
                      margin: idx === 0 ? 0 : "12px 0 0",
                      fontSize: 15,
                      lineHeight: 1.65,
                      color: "var(--text-secondary)",
                    }}
                  >
                    {text}
                  </p>
                ))}

              {"bullets" in section && (
                <ul
                  style={{
                    margin: "12px 0 0",
                    paddingLeft: 18,
                    display: "grid",
                    gap: 10,
                    fontSize: 14.5,
                    lineHeight: 1.6,
                    color: "var(--text-secondary)",
                  }}
                >
                  {section.bullets.map((bullet) => (
                    <li key={bullet.label}>
                      <strong
                        style={{
                          color: "var(--text-primary)",
                          fontWeight: 600,
                        }}
                      >
                        {bullet.label}:
                      </strong>{" "}
                      {bullet.detail}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </main>

      <Footer statusLabel="Last updated December 10, 2026" />
    </div>
  );
}
