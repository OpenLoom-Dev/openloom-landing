"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { WaitlistRecord, WaitlistStats } from "@/lib/waitlist/types";
import { BrandLogo } from "../../components/BrandLogo";

const mono = {
  fontFamily: "var(--font-mono)",
  fontVariantNumeric: "tabular-nums",
} as const;

interface AdminPayload {
  backend: "sqlite" | "supabase";
  stats: WaitlistStats;
  entries: WaitlistRecord[];
}

export default function AdminWaitlistPage() {
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tokenInput, setTokenInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [tierFilter, setTierFilter] = useState<
    "all" | "waitlist" | "founding_cohort"
  >("all");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<AdminPayload | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const loadWaitlist = useCallback(async (tier: string, query: string) => {
    setLoadingData(true);
    try {
      const params = new URLSearchParams();
      if (tier !== "all") params.set("tier", tier);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/waitlist?${params.toString()}`);
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminPayload;
        setData(json);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((res) => res.json())
      .then((status: { configured?: boolean; authenticated?: boolean }) => {
        setConfigured(Boolean(status.configured));
        const isAuthed = Boolean(status.authenticated);
        setAuthenticated(isAuthed);
        if (isAuthed) {
          void loadWaitlist("all", "");
        }
      })
      .catch(() => undefined)
      .finally(() => setCheckingAuth(false));
  }, [loadWaitlist]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError("");
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tokenInput }),
    });
    const body = (await res.json()) as {
      authenticated?: boolean;
      error?: string;
    };
    if (!res.ok || !body.authenticated) {
      setAuthError(body.error || "Sign in failed.");
      return;
    }
    setTokenInput("");
    setAuthenticated(true);
    void loadWaitlist(tierFilter, search);
  }

  async function handleSignOut() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
    setData(null);
  }

  function handleFilterChange(nextTier: "all" | "waitlist" | "founding_cohort") {
    setTierFilter(nextTier);
    void loadWaitlist(nextTier, search);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void loadWaitlist(tierFilter, search);
  }

  const stats = data?.stats;
  const entries = data?.entries ?? [];
  const foundingConversion =
    stats && stats.totalCount > 0
      ? Math.round((stats.foundingCount / stats.totalCount) * 100)
      : 0;
  const askRate =
    stats && stats.totalCount > 0
      ? Math.round((stats.askAnsweredCount / stats.totalCount) * 100)
      : 0;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-canvas)",
        color: "var(--text-primary)",
        fontFamily: "var(--font-sans)",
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
          <span>OpenLoom · Beta Waitlist Console</span>
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {data && (
            <span
              style={{
                ...mono,
                fontSize: 11.5,
                color: "var(--accent-tint-fg)",
                background: "var(--accent-tint-bg)",
                padding: "4px 8px",
                borderRadius: 4,
              }}
            >
              STORE: {data.backend.toUpperCase()}
            </span>
          )}
          {authenticated && (
            <>
              <a
                href="/api/admin/waitlist/export"
                style={{
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 8,
                  padding: "8px 14px",
                  fontSize: 13.5,
                  fontWeight: 500,
                  background: "var(--bg-surface)",
                }}
              >
                Export CSV
              </a>
              <button
                type="button"
                onClick={handleSignOut}
                style={{
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 8,
                  padding: "8px 14px",
                  fontSize: 13.5,
                  background: "transparent",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                }}
              >
                Sign out
              </button>
            </>
          )}
        </div>
      </header>

      <main style={{ maxWidth: 1184, margin: "0 auto", padding: "36px 24px" }}>
        {checkingAuth ? (
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            Checking admin session…
          </p>
        ) : !authenticated ? (
          <div
            style={{
              maxWidth: 440,
              margin: "48px auto",
              border: "1px solid var(--border-subtle)",
              borderRadius: 14,
              background: "var(--bg-surface)",
              padding: 24,
            }}
          >
            <div style={{ ...mono, fontSize: 11.5, color: "var(--accent)" }}>
              FOUNDER ACCESS
            </div>
            <h1 style={{ margin: "8px 0 8px", fontSize: 22, fontWeight: 700 }}>
              Open Beta Waitlist Database
            </h1>
            {!configured ? (
              <p
                style={{
                  margin: "10px 0 0",
                  fontSize: 14,
                  lineHeight: 1.55,
                  color: "var(--danger-fg)",
                }}
              >
                Set WAITLIST_ADMIN_TOKEN in your environment to access the
                admin waitlist console and CSV export.
              </p>
            ) : (
              <form onSubmit={handleLogin} style={{ marginTop: 16 }}>
                <label
                  htmlFor="admin-token-input"
                  style={{
                    display: "block",
                    fontSize: 13,
                    color: "var(--text-secondary)",
                    marginBottom: 8,
                  }}
                >
                  Enter WAITLIST_ADMIN_TOKEN
                </label>
                <input
                  id="admin-token-input"
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="••••••••••••"
                  style={{
                    width: "100%",
                    height: 44,
                    padding: "0 14px",
                    borderRadius: 8,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-elevated)",
                    color: "var(--text-primary)",
                    fontSize: 14,
                    boxSizing: "border-box",
                  }}
                />
                {authError && (
                  <p
                    style={{
                      margin: "8px 0 0",
                      fontSize: 12.5,
                      color: "var(--danger-fg)",
                    }}
                  >
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  style={{
                    marginTop: 14,
                    width: "100%",
                    height: 44,
                    borderRadius: 8,
                    border: 0,
                    background: "var(--btn-primary-bg)",
                    color: "var(--btn-primary-fg)",
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  Sign in
                </button>
              </form>
            )}
          </div>
        ) : (
          <>
            {stats && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 12,
                      padding: 18,
                      background: "var(--bg-surface)",
                    }}
                  >
                    <div style={{ ...mono, fontSize: 11.5, color: "var(--text-secondary)" }}>
                      TOTAL SIGNUPS
                    </div>
                    <div style={{ ...mono, fontSize: 28, fontWeight: 700, marginTop: 6 }}>
                      {stats.totalCount}
                    </div>
                  </div>
                  <div
                    style={{
                      border: "1px solid var(--accent)",
                      borderRadius: 12,
                      padding: 18,
                      background: "var(--bg-surface)",
                    }}
                  >
                    <div style={{ ...mono, fontSize: 11.5, color: "var(--accent)" }}>
                      FOUNDING COHORT ($5)
                    </div>
                    <div style={{ ...mono, fontSize: 28, fontWeight: 700, marginTop: 6 }}>
                      {stats.foundingCount} / {stats.foundingCap}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                      {foundingConversion}% of total signups
                    </div>
                  </div>
                  <div
                    style={{
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 12,
                      padding: 18,
                      background: "var(--bg-surface)",
                    }}
                  >
                    <div style={{ ...mono, fontSize: 11.5, color: "var(--text-secondary)" }}>
                      PRIVATE BETA ($0)
                    </div>
                    <div style={{ ...mono, fontSize: 28, fontWeight: 700, marginTop: 6 }}>
                      {stats.waitlistCount}
                    </div>
                  </div>
                  <div
                    style={{
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 12,
                      padding: 18,
                      background: "var(--bg-surface)",
                    }}
                  >
                    <div style={{ ...mono, fontSize: 11.5, color: "var(--text-secondary)" }}>
                      ASK FUNNEL COMPLETED
                    </div>
                    <div style={{ ...mono, fontSize: 28, fontWeight: 700, marginTop: 6 }}>
                      {stats.askAnsweredCount} ({askRate}%)
                    </div>
                  </div>
                </div>

                {/* ASK Method Segmentation Summary */}
                <div
                  style={{
                    marginTop: 20,
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 12,
                      padding: 18,
                      background: "var(--bg-subtle)",
                    }}
                  >
                    <div style={{ ...mono, fontSize: 11.5, color: "var(--accent)", marginBottom: 10 }}>
                      ASK Q1 · USE CASES
                    </div>
                    {Object.entries(stats.useCaseCounts).map(([k, v]) => (
                      <div
                        key={k}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 13.5,
                          padding: "4px 0",
                        }}
                      >
                        <span>{k}</span>
                        <span style={mono}>{v}</span>
                      </div>
                    ))}
                  </div>
                  <div
                    style={{
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 12,
                      padding: 18,
                      background: "var(--bg-subtle)",
                    }}
                  >
                    <div style={{ ...mono, fontSize: 11.5, color: "var(--accent)", marginBottom: 10 }}>
                      ASK Q2 · TOP BOTTLENECKS
                    </div>
                    {Object.entries(stats.bottleneckCounts).map(([k, v]) => (
                      <div
                        key={k}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 13.5,
                          padding: "4px 0",
                        }}
                      >
                        <span>{k}</span>
                        <span style={mono}>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Filters */}
            <div
              style={{
                marginTop: 24,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(["all", "founding_cohort", "waitlist"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleFilterChange(t)}
                    style={{
                      height: 38,
                      padding: "0 14px",
                      borderRadius: 8,
                      border:
                        tierFilter === t
                          ? "1px solid var(--accent)"
                          : "1px solid var(--border-subtle)",
                      background:
                        tierFilter === t
                          ? "var(--accent-tint-bg)"
                          : "var(--bg-surface)",
                      color:
                        tierFilter === t
                          ? "var(--accent-tint-fg)"
                          : "var(--text-primary)",
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    {t === "all"
                      ? "All tiers"
                      : t === "founding_cohort"
                        ? "Founding ($5)"
                        : "Waitlist ($0)"}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleSearchSubmit}
                style={{ display: "flex", gap: 8, flexWrap: "wrap" }}
              >
                <input
                  type="search"
                  placeholder="Filter email or frustration"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{
                    height: 38,
                    minWidth: 220,
                    padding: "0 12px",
                    borderRadius: 8,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-surface)",
                    color: "var(--text-primary)",
                    fontSize: 13.5,
                  }}
                />
                <button
                  type="submit"
                  style={{
                    height: 38,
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
                  Search
                </button>
              </form>
            </div>

            {/* Table */}
            <div
              style={{
                marginTop: 16,
                border: "1px solid var(--border-subtle)",
                borderRadius: 12,
                background: "var(--bg-surface)",
                overflowX: "auto",
              }}
            >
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
                      ...mono,
                      fontSize: 11.5,
                      color: "var(--text-secondary)",
                    }}
                  >
                    <th style={{ padding: "12px 14px" }}>Spot</th>
                    <th style={{ padding: "12px 14px" }}>Email</th>
                    <th style={{ padding: "12px 14px" }}>Tier</th>
                    <th style={{ padding: "12px 14px" }}>Source</th>
                    <th style={{ padding: "12px 14px" }}>Use Case / Pain</th>
                    <th style={{ padding: "12px 14px" }}>Frustration (SMQ)</th>
                    <th style={{ padding: "12px 14px" }}>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingData ? (
                    <tr>
                      <td
                        colSpan={7}
                        style={{ padding: 20, color: "var(--text-secondary)" }}
                      >
                        Loading signups…
                      </td>
                    </tr>
                  ) : entries.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        style={{ padding: 20, color: "var(--text-secondary)" }}
                      >
                        No waitlist entries match this filter yet.
                      </td>
                    </tr>
                  ) : (
                    entries.map((entry) => (
                      <tr
                        key={entry.id}
                        style={{
                          borderBottom: "1px solid var(--border-subtle)",
                        }}
                      >
                        <td style={{ padding: "12px 14px", ...mono }}>
                          #{entry.spotNumber}
                        </td>
                        <td style={{ padding: "12px 14px", fontWeight: 500 }}>
                          {entry.email}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <span
                            style={{
                              ...mono,
                              fontSize: 11,
                              padding: "3px 7px",
                              borderRadius: 4,
                              background:
                                entry.tier === "founding_cohort"
                                  ? "var(--accent-tint-bg)"
                                  : "var(--success-bg)",
                              color:
                                entry.tier === "founding_cohort"
                                  ? "var(--accent-tint-fg)"
                                  : "var(--success-fg)",
                            }}
                          >
                            {entry.tier === "founding_cohort"
                              ? `FOUNDING #${entry.foundingNumber ?? ""}`
                              : "WAITLIST $0"}
                          </span>
                          {entry.payment && (
                            <div
                              style={{
                                ...mono,
                                fontSize: 10.5,
                                color: "var(--text-secondary)",
                                marginTop: 4,
                              }}
                            >
                              {entry.payment.sandbox
                                ? "RC SANDBOX PAID"
                                : "RC PAID"}
                              {entry.payment.productId
                                ? ` · ${entry.payment.productId}`
                                : ""}
                            </div>
                          )}
                        </td>
                        <td
                          style={{
                            padding: "12px 14px",
                            ...mono,
                            fontSize: 12,
                            color: "var(--text-secondary)",
                          }}
                        >
                          {entry.source}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          {entry.ask?.useCase || entry.ask?.bottleneck
                            ? `${entry.ask?.useCase ?? "-"} / ${entry.ask?.bottleneck ?? "-"}`
                            : "-"}
                        </td>
                        <td
                          style={{
                            padding: "12px 14px",
                            maxWidth: 320,
                            color: "var(--text-secondary)",
                          }}
                        >
                          {entry.ask?.frustration || "-"}
                        </td>
                        <td
                          style={{
                            padding: "12px 14px",
                            ...mono,
                            fontSize: 12,
                            color: "var(--text-secondary)",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {entry.createdAt.slice(0, 10)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
