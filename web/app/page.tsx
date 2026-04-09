"use client";
import Link from "next/link";

const steps = [
  {
    num: "01",
    title: "Signal",
    desc: "Strykr PRISM AI analyzes market conditions and emits a directional signal with a confidence score.",
    icon: "📡",
    color: "var(--cyan)",
  },
  {
    num: "02",
    title: "Sign Intent",
    desc: "Before any trade, the agent signs an EIP-712 TradeIntent — cryptographic proof of intent, on-chain.",
    icon: "🔐",
    color: "var(--green)",
  },
  {
    num: "03",
    title: "Execute",
    desc: "Kraken CLI executes the trade. Modexia spending policies enforce risk limits. Validation artifact posted.",
    icon: "⚡",
    color: "var(--yellow)",
  },
];

const features = [
  { label: "Agent Wallet", desc: "Non-custodial MPC wallet via Modexia AgentPay. No private key management.", icon: "💳" },
  { label: "ERC-8004 Identity", desc: "Agent NFT on Base testnet with on-chain reputation and capabilities manifest.", icon: "🪪" },
  { label: "EIP-712 Intents", desc: "Every trade is cryptographically signed before execution. Fully auditable.", icon: "✍️" },
  { label: "Risk Controls", desc: "Daily loss limits, max position size, and circuit breakers enforced server-side.", icon: "🛡️" },
  { label: "Cross-chain Capital", desc: "USDC funding via Modexia CCTP — funds arrive automatically, gas abstracted.", icon: "🌉" },
  { label: "Validation Artifacts", desc: "Post-trade proofs feed the ERC-8004 reputation registry score.", icon: "📋" },
];

export default function LandingPage() {
  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>

      {/* ── Hero ── */}
      <div style={{ textAlign: "center", padding: "4rem 0 3rem" }}>
        {/* Badge */}
        <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.5rem" }}>
          <span className="badge badge-cyan">🏆 Hackathon Submission</span>
          <span className="badge badge-dim">Kraken + ERC-8004 Combined</span>
        </div>

        <h1 style={{ fontSize: "3.5rem", fontWeight: 800, lineHeight: 1.1, marginBottom: "1rem", letterSpacing: "-0.02em" }}>
          Trustless{" "}
          <span className="glow-cyan">AI Trading</span>
          <br />
          Built on <span className="glow-green">Modexia</span>
        </h1>

        <p style={{ color: "var(--text-muted)", fontSize: "1.1rem", maxWidth: 560, margin: "0 auto 2.5rem", lineHeight: 1.7 }}>
          An autonomous agent that holds its own wallet, signs every trade cryptographically,
          and builds verifiable on-chain reputation — all enforced by Modexia spending policies.
        </p>

        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/dashboard" className="btn-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
            </svg>
            Live Dashboard
          </Link>
          <Link href="/agent" className="btn-primary" style={{ color: "var(--green)", borderColor: "rgba(0,255,135,0.35)" }}>
            <span>⚡</span> Agent Status
          </Link>
        </div>
      </div>

      {/* ── Live stats strip ── */}
      <div
        className="glass-card"
        style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 0, marginBottom: "3rem", overflow: "hidden" }}
      >
        {[
          { label: "Trading Mode", value: "PAPER", sub: "Kraken sandbox", color: "var(--yellow)" },
          { label: "Chain", value: "Base Sepolia", sub: "ERC-8004 testnet", color: "var(--cyan)" },
          { label: "Payment Layer", value: "Modexia", sub: "USDC + CCTP", color: "var(--green)" },
          { label: "Agent Status", value: "ONLINE", sub: "ERC-8004 registered", color: "var(--green)" },
        ].map((s, i) => (
          <div
            key={i}
            style={{
              padding: "1.5rem",
              borderRight: i < 3 ? "1px solid var(--border)" : "none",
              textAlign: "center",
            }}
          >
            <div className="stat-value" style={{ color: s.color, fontSize: "1.1rem" }}>{s.value}</div>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginTop: "0.25rem" }}>{s.label}</div>
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── How it works ── */}
      <div style={{ marginBottom: "3rem" }}>
        <h2 style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "1rem" }}>
          / HOW IT WORKS
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "1rem" }}>
          {steps.map((s) => (
            <div key={s.num} className="glass-card" style={{ padding: "1.75rem" }}>
              <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: s.color, marginBottom: "0.75rem", opacity: 0.7 }}>
                STEP {s.num}
              </div>
              <div style={{ fontSize: "1.75rem", marginBottom: "0.75rem" }}>{s.icon}</div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, color: s.color, marginBottom: "0.5rem" }}>{s.title}</div>
              <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: 1.6 }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Features grid ── */}
      <div style={{ marginBottom: "3rem" }}>
        <h2 style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "1rem" }}>
          / INFRASTRUCTURE
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "1rem" }}>
          {features.map((f) => (
            <div key={f.label} className="glass-card" style={{ padding: "1.25rem" }}>
              <div style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>{f.icon}</div>
              <div style={{ fontWeight: 600, fontSize: "0.9rem", marginBottom: "0.35rem" }}>{f.label}</div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.5 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Powered by ── */}
      <div className="glass-card gradient-border" style={{ padding: "2rem", textAlign: "center" }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "1rem" }}>
          BUILT WITH
        </div>
        <div style={{ display: "flex", gap: "2rem", justifyContent: "center", flexWrap: "wrap", alignItems: "center" }}>
          {[
            { name: "Modexia AgentPay", color: "var(--cyan)", desc: "Wallet + Payments" },
            { name: "Kraken CLI", color: "var(--text-primary)", desc: "Trade Execution" },
            { name: "ERC-8004", color: "var(--green)", desc: "Trustless Identity" },
            { name: "Strykr PRISM", color: "var(--yellow)", desc: "Market Signals" },
            { name: "Base Sepolia", color: "#6272ff", desc: "Settlement Chain" },
          ].map((p) => (
            <div key={p.name} style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "var(--font-data)", fontWeight: 700, color: p.color, fontSize: "0.9rem" }}>{p.name}</div>
              <div style={{ fontSize: "0.72rem", color: "var(--text-dim)" }}>{p.desc}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
