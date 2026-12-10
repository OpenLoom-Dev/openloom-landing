import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "../components/BrandLogo";
import { Footer } from "../components/Footer";
import { MobileMenu } from "../components/MobileMenu";
import { ThemeToggle } from "../components/ThemeToggle";

export const metadata: Metadata = {
  title: "Privacy Policy · OpenLoom",
  description:
    "How OpenLoom collects, uses, stores, and protects waitlist and website information, and the privacy rights available to you.",
};

const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

type PolicySection = {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: { label: string; detail: string }[];
  after?: string;
};

const SECTIONS: readonly PolicySection[] = [
  {
    id: "scope",
    title: "1. Scope and Role",
    paragraphs: [
      "This Privacy Policy describes how OpenLoom (\"OpenLoom,\" \"we,\" \"our,\" or \"us\") collects, uses, stores, shares, and protects personal information when you visit our website, join our private beta waitlist, complete optional onboarding preference questions, or communicate with us.",
      "Unless otherwise stated, OpenLoom acts as the data controller for personal information processed in connection with our website and waitlist operations.",
    ],
  },
  {
    id: "information-collected",
    title: "2. Information We Collect",
    paragraphs: [
      "We collect information in three ways: directly from you, automatically through your browser and server logs, and within local application boundaries when you run our CLI.",
    ],
    bullets: [
      {
        label: "Waitlist registration data",
        detail:
          "Your email address and confirmation of your consent to this Privacy Policy when you submit a waitlist form.",
      },
      {
        label: "Optional onboarding preferences",
        detail:
          "If you complete the optional preset questionnaire after joining the waitlist, we collect your selected primary project type, primary coding workflow bottleneck, and any free-text workflow notes you choose to share.",
      },
      {
        label: "Communications and support inquiries",
        detail:
          "Your contact details and the contents of messages if you email us regarding privacy requests, waitlist status, or product support.",
      },
      {
        label: "Technical and server log information",
        detail:
          "When you load pages or submit forms, our hosting and security infrastructure automatically receives standard technical metadata such as IP address, browser user-agent, device or operating system attributes, referring URL, timestamps, and request status codes for reliability and abuse prevention.",
      },
      {
        label: "Browser local storage",
        detail:
          "Essential client-side storage keys (such as theme selection and active waitlist session state) used solely so your browser remembers your display mode and confirmation screen without needing third-party ad cookies.",
      },
    ],
    after:
      "Local CLI boundary: OpenLoom CLI is architected to execute locally inside your development sandbox. Bring-your-own-key (BYOK) provider credentials configured locally stay in your operating system keychain and are not collected through this waitlist website.",
  },
  {
    id: "how-we-use",
    title: "3. How We Use Your Information",
    paragraphs: [
      "We process personal information only for specific, clearly defined purposes:",
    ],
    bullets: [
      {
        label: "Waitlist and beta access management",
        detail:
          "Recording your queue spot, preventing duplicate registrations, verifying eligibility, and sending private beta invitations when v1 opens.",
      },
      {
        label: "Product onboarding and workflow matching",
        detail:
          "Using your optional questionnaire responses to understand aggregate developer needs and pre-configure starter 4-pass Studio presets.",
      },
      {
        label: "Transactional and product communications",
        detail:
          "Sending waitlist confirmations, onboarding instructions, important launch notices, and updates about material changes to this Privacy Policy.",
      },
      {
        label: "Security, fraud, and abuse prevention",
        detail:
          "Detecting automated bot submissions, rate-limit violations, unauthorized access attempts, and infrastructure errors.",
      },
      {
        label: "Legal compliance and enforcement",
        detail:
          "Complying with applicable laws, responding to valid legal requests, and protecting the rights, property, and safety of OpenLoom and our users.",
      },
    ],
  },
  {
    id: "legal-bases",
    title: "4. Legal Bases for Processing (EEA, UK, and Switzerland)",
    paragraphs: [
      "If you are located in the European Economic Area, the United Kingdom, or Switzerland, we rely on the following legal bases under applicable data protection law:",
    ],
    bullets: [
      {
        label: "Consent",
        detail:
          "You explicitly check the consent box before joining our waitlist and voluntarily submit optional onboarding details. You may withdraw consent at any time.",
      },
      {
        label: "Contract or pre-contractual steps",
        detail:
          "Processing necessary to evaluate, provision, and deliver the private beta access you requested.",
      },
      {
        label: "Legitimate interests",
        detail:
          "Securing our web services, preventing spam and duplicate abuse, maintaining reliable infrastructure, and improving product quality in ways that do not override your fundamental privacy rights.",
      },
      {
        label: "Legal obligation",
        detail:
          "Retaining or disclosing records when strictly required by applicable law or regulatory process.",
      },
    ],
  },
  {
    id: "sharing",
    title: "5. How We Share Information (We Do Not Sell Your Data)",
    paragraphs: [
      "OpenLoom does not sell your personal information, rent email lists to third parties, or share waitlist data for cross-context behavioral advertising.",
      "We disclose information only in the following limited circumstances:",
    ],
    bullets: [
      {
        label: "Infrastructure and service providers",
        detail:
          "Trusted subprocessors that provide cloud database storage (such as Supabase), web application hosting and edge delivery, transactional email delivery, and security monitoring. These providers are contractually permitted to process personal information solely on our documented instructions.",
      },
      {
        label: "Legal compliance and safety",
        detail:
          "To courts, regulators, or law enforcement when required by a valid subpoena, warrant, or applicable law, or when necessary to investigate fraud, security incidents, or harm.",
      },
      {
        label: "Business transfers",
        detail:
          "In connection with a merger, acquisition, financing, reorganization, or sale of assets, provided any successor honors commitments consistent with this Privacy Policy or gives advance notice.",
      },
    ],
  },
  {
    id: "cookies-storage",
    title: "6. Cookies, Local Storage, and Privacy Signals",
    paragraphs: [
      "We aim to minimize client-side tracking. Our landing application stores functional preferences in browser local storage (including theme selection and your local waitlist confirmation UI state) and sets first-party consent and preference cookies only in accordance with your choices in our Cookie Policy (/cookies).",
      "We do not deploy third-party ad networks or retargeting pixels on the waitlist page. You can update your cookie choices anytime via Cookie settings in the footer or block cookies in your browser settings.",
    ],
  },
  {
    id: "retention",
    title: "7. Data Retention",
    paragraphs: [
      "We retain waitlist email addresses and optional onboarding preferences only for as long as necessary to administer the private beta waitlist, invite cohorts into OpenLoom v1, maintain security logs, and satisfy legal obligations.",
      "If you ask to unsubscribe or delete your waitlist record, we permanently delete or irreversibly anonymize your personal information within a reasonable operational window, unless limited retention is required by law or for active security audit logs.",
    ],
  },
  {
    id: "security",
    title: "8. Data Security",
    paragraphs: [
      "We implement administrative, technical, and physical safeguards appropriate to the sensitivity of the information we collect, including TLS encryption in transit, managed database encryption at rest, environment-isolated credentials, and strict access controls.",
      "No online transmission or electronic storage system can be guaranteed completely risk-free. You should avoid submitting sensitive personal data, proprietary source code, or private API keys into free-text waitlist feedback fields.",
    ],
  },
  {
    id: "transfers",
    title: "9. International Data Transfers",
    paragraphs: [
      "OpenLoom and its infrastructure providers may process and store data in the United States and other jurisdictions where our cloud providers operate. Where personal information is transferred across borders from the EEA, UK, or Switzerland, we rely on recognized transfer mechanisms such as Standard Contractual Clauses or adequacy decisions where required by law.",
    ],
  },
  {
    id: "your-rights",
    title: "10. Your Privacy Rights and Choices",
    paragraphs: [
      "Depending on where you live (including under GDPR, UK GDPR, CCPA/CPRA, and other regional privacy laws), you may have the following rights regarding your personal information:",
    ],
    bullets: [
      {
        label: "Access and portability",
        detail:
          "Request confirmation of whether we hold personal information about you and obtain a portable copy of the data you provided.",
      },
      {
        label: "Correction",
        detail:
          "Ask us to update or correct inaccurate waitlist details or preferences.",
      },
      {
        label: "Deletion and erasure",
        detail:
          "Request permanent removal of your email address and associated questionnaire entries from our waitlist database.",
      },
      {
        label: "Withdraw consent and opt out",
        detail:
          "Unsubscribe from waitlist emails or withdraw previously granted consent at any time without affecting prior lawful processing.",
      },
      {
        label: "Restriction, objection, and non-discrimination",
        detail:
          "Object to or restrict processing based on legitimate interests, lodge a complaint with your local data protection authority, and exercise your rights without discriminatory treatment.",
      },
    ],
    after:
      "To exercise any of these rights, email shivangmdev@gmail.com from the address associated with your waitlist registration so we can verify your request.",
  },
  {
    id: "children",
    title: "11. Children's Privacy",
    paragraphs: [
      "OpenLoom is designed for software engineers and technical teams and is not directed to individuals under the age of 13 (or under 16 where required by local law). We do not knowingly collect personal information from children. If you believe a child has submitted personal data to our waitlist, contact us so we can delete it promptly.",
    ],
  },
  {
    id: "changes",
    title: "12. Changes to This Privacy Policy",
    paragraphs: [
      "We may update this Privacy Policy periodically as OpenLoom evolves from private beta into general availability. When we make updates, we revise the effective date at the top of this page and, for material changes affecting how your waitlist data is handled, provide prominent notice on our website or by email.",
    ],
  },
  {
    id: "contact",
    title: "13. Contact Us",
    paragraphs: [
      "If you have questions about this Privacy Policy, our data handling practices, or wish to submit a data access or deletion request, contact our privacy team at shivangmdev@gmail.com.",
    ],
  },
];

export default function PrivacyPage() {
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
          <Link href="/#supervisor">Stage Supervisor</Link>
          <Link href="/#early-access">Waitlist</Link>
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <MobileMenu
            links={[
              { href: "/", label: "Home" },
              { href: "/#supervisor", label: "Stage Supervisor" },
              { href: "/cookies", label: "Cookie Policy" },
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
            Privacy Policy
          </h1>

          <p
            style={{
              margin: 0,
              fontSize: 16,
              lineHeight: 1.6,
              color: "var(--text-secondary)",
              maxWidth: "62ch",
            }}
          >
            Clear terms on what OpenLoom collects when you visit our site or
            join the private beta waitlist, how we protect it, and how you stay
            in control.
          </p>
        </div>

        <section
          aria-label="Privacy highlights"
          style={{
            borderRadius: 14,
            background: "var(--bg-well)",
            padding: 24,
            marginBottom: 40,
          }}
        >
          <h2
            style={{
              margin: "0 0 12px",
              fontSize: 17,
              fontWeight: 600,
              fontFamily: "var(--font-display)",
            }}
          >
            Key commitments at a glance
          </h2>
          <ul
            style={{
              margin: 0,
              paddingLeft: 18,
              display: "grid",
              gap: 8,
              fontSize: 14,
              lineHeight: 1.55,
              color: "var(--text-secondary)",
            }}
          >
            <li>
              <strong style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Minimum waitlist data:
              </strong>{" "}
              We only require your email address and consent checkbox to save
              your spot; onboarding questions are completely optional.
            </li>
            <li>
              <strong style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                No data sales or ad trackers:
              </strong>{" "}
              We never sell personal information, share email lists, or run
              third-party advertising trackers on our pages.
            </li>
            <li>
              <strong style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                Deletion anytime:
              </strong>{" "}
              Email{" "}
              <a
                href="mailto:shivangmdev@gmail.com"
                style={{
                  color: "var(--accent)",
                  textDecoration: "underline",
                  textUnderlineOffset: 3,
                }}
              >
                shivangmdev@gmail.com
              </a>{" "}
              at any time to access, update, or erase your waitlist record.
            </li>
          </ul>
        </section>

        <nav
          aria-label="Policy contents"
          style={{
            border: "1px solid var(--border-subtle)",
            borderRadius: 14,
            background: "var(--bg-surface)",
            padding: "20px 24px",
            marginBottom: 40,
          }}
        >
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "var(--text-primary)",
              marginBottom: 12,
            }}
          >
            Contents
          </div>
          <ol
            style={{
              margin: 0,
              padding: 0,
              listStyle: "none",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "8px 16px",
              fontSize: 13.5,
            }}
          >
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  style={{
                    color: "var(--text-secondary)",
                    textDecoration: "none",
                  }}
                >
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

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

              {section.paragraphs?.map((text, idx) => (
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

              {section.bullets && (
                <ul
                  style={{
                    margin: "14px 0 0",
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

              {section.after && (
                <p
                  style={{
                    margin: "14px 0 0",
                    fontSize: 14.5,
                    lineHeight: 1.6,
                    color: "var(--text-secondary)",
                    padding: "12px 14px",
                    borderRadius: 10,
                    background: "var(--bg-well)",
                  }}
                >
                  {section.after}
                </p>
              )}
            </section>
          ))}
        </div>
      </main>

      <Footer statusLabel="Last updated December 10, 2026" />
    </div>
  );
}
