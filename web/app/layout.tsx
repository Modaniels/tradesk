import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tradesk — Trustless AI Trading Agent",
  description:
    "Autonomous AI trading agent powered by Modexia AgentPay, Kraken CLI, and ERC-8004 trustless identity. Execute verified trades with on-chain proof.",
  keywords: ["AI trading agent", "trustless", "ERC-8004", "Kraken", "Modexia", "crypto trading"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="grid-bg min-h-screen">
        {/* ── Nav ── */}
        <nav
          style={{
            borderBottom: "1px solid var(--border)",
            background: "rgba(5,10,20,0.85)",
            backdropFilter: "blur(20px)",
            position: "sticky",
            top: 0,
            zIndex: 100,
          }}
        >
          <div
            style={{
              maxWidth: 1200,
              margin: "0 auto",
              padding: "0 1.5rem",
              height: 56,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {/* Logo */}
            <Link href="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: "0.625rem" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M3 17L9 11L13 15L21 7" stroke="var(--cyan)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="21" cy="7" r="2" fill="var(--green)"/>
                <path d="M3 21H21" stroke="var(--border-glow)" strokeWidth="1" strokeLinecap="round"/>
              </svg>
              <span style={{ fontFamily: "var(--font-data)", fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)" }}>
                Trade<span style={{ color: "var(--cyan)" }}>sk</span>
              </span>
            </Link>

            {/* Links */}
            <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
              <Link href="/dashboard" className="nav-link">Dashboard</Link>
              <Link href="/agent" className="nav-link">Agent</Link>
              <Link href="/audit" className="nav-link">Audit Log</Link>
              <span
                style={{
                  fontFamily: "var(--font-data)",
                  fontSize: "0.65rem",
                  color: "var(--text-dim)",
                  border: "1px solid var(--border)",
                  padding: "0.2rem 0.5rem",
                  borderRadius: 4,
                }}
              >
                Powered by <span style={{ color: "var(--cyan)" }}>Modexia</span>
              </span>
            </div>
          </div>
        </nav>

        {/* ── Page content ── */}
        <main style={{ maxWidth: 1200, margin: "0 auto", padding: "2rem 1.5rem" }}>
          {children}
        </main>

        {/* ── Footer ── */}
        <footer
          style={{
            borderTop: "1px solid var(--border)",
            padding: "1.5rem",
            textAlign: "center",
            fontFamily: "var(--font-data)",
            fontSize: "0.72rem",
            color: "var(--text-dim)",
          }}
        >
          Tradesk v0.1.0 · Built on{" "}
          <span style={{ color: "var(--cyan)" }}>Modexia AgentPay</span> ·{" "}
          <span style={{ color: "var(--green)" }}>ERC-8004</span> ·{" "}
          <span style={{ color: "var(--text-muted)" }}>Kraken CLI</span>
        </footer>
      </body>
    </html>
  );
}
