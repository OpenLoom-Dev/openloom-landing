import {
  EarlyAccessSection,
  HeroSection,
  PipelineSection,
  RegistrationSuccessDialog,
  StakesSection,
  SupervisorSection,
} from "./components/AnimatedSections";
import { BrandLogo } from "./components/BrandLogo";
import { EarlyAccessProvider } from "./components/EarlyAccessContext";
import { Footer } from "./components/Footer";
import { MobileMenu } from "./components/MobileMenu";
import { MotionProvider } from "./components/MotionProvider";
import { SmoothScrollHandler } from "./components/SmoothScrollHandler";
import { ThemeToggle } from "./components/ThemeToggle";

export default function Home() {
  return (
    <MotionProvider>
      <EarlyAccessProvider>
        <SmoothScrollHandler />
        <div
          style={{
            fontFamily: "var(--font-sans)",
            color: "var(--text-primary)",
            background: "var(--bg-canvas)",
            width: "100%",
            minHeight: "100vh",
          }}
        >
          <header className="ol-header">
            <a
              href="#"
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
            </a>

            <nav className="ol-nav" aria-label="Primary">
              <a href="#why">Why 4 passes</a>
              <a href="#pipeline">Pipeline</a>
              <a href="#supervisor">Stage Supervisor</a>
            </nav>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <MobileMenu />
              <div className="ol-header-theme">
                <ThemeToggle />
              </div>
              <a
                className="btn ol-header-cta"
                href="#early-access"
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
              </a>
            </div>
          </header>

          <HeroSection />
          <StakesSection />
          <PipelineSection />
          <SupervisorSection />
          <EarlyAccessSection />

          <Footer />
        </div>
        <RegistrationSuccessDialog />
      </EarlyAccessProvider>
    </MotionProvider>
  );
}
