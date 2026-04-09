"use client";
import { useEffect, useState } from "react";

type AgentInfo = {
  status: string;
  mode: string;
  agentId: string;
  agentAddress: string;
  chain: string;
  dailyLoss: number;
  dailyLossLimit: number;
  dailyTrades: number;
  halted: boolean;
  validatorScore: number;
  capabilities: string[];
};

export default function AgentPage() {
  const [agent, setAgent] = useState<AgentInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/agent")
      .then((r) => r.json())
      .then(setAgent)
      .catch(() => {})
      .finally(() => setLoading(false));

    const iv = setInterval(() => {
      fetch("/api/agent").then((r) => r.json()).then(setAgent).catch(() => {});
    }, 5000);
    return () => clearInterval(iv);
  }, []);

  const statusColor = agent?.halted ? "var(--red)" : "var(--green)";
  const lossBarPct = agent ? Math.min(100, (agent.dailyLoss / agent.dailyLossLimit) * 100) : 0;

  return (
    <div>
      <div style={{ marginBottom: "1.75rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.25rem" }}>Agent Status</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>ERC-8004 identity, risk state, and validation reputation</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>

        {/* ── Identity card ── */}
        <div className="glass-card gradient-border" style={{ padding: "1.75rem" }}>
          <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "1.25rem" }}>
            ERC-8004 Identity
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.5rem" }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: "linear-gradient(135deg, var(--cyan)22, var(--green)22)", border: "1px solid var(--border-glow)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>
              🤖
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--cyan)" }}>{agent?.agentId ?? "tradesk-v1"}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{loading ? "Loading..." : agent?.chain ?? "Base Sepolia"}</div>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {[
              { label: "Agent Address", value: agent?.agentAddress ? `${agent.agentAddress.slice(0,10)}...${agent.agentAddress.slice(-6)}` : "—" },
              { label: "Mode", value: agent?.mode ?? "—" },
              { label: "Protocol", value: "ERC-8004 + EIP-712" },
            ].map((r) => (
              <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{r.label}</span>
                <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-primary)" }}>{r.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Status & Risk card ── */}
        <div className="glass-card" style={{ padding: "1.75rem" }}>
          <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "1.25rem" }}>
            Runtime Status
          </div>
          {/* Status badge */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1.5rem" }}>
            <div className={`pulse-dot${agent?.halted ? " red" : ""}`} />
            <span style={{ fontFamily: "var(--font-data)", fontWeight: 700, fontSize: "1.1rem", color: statusColor }}>
              {loading ? "—" : agent?.halted ? "HALTED" : "ACTIVE"}
            </span>
          </div>
          {/* Daily loss bar */}
          <div style={{ marginBottom: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Daily Loss</span>
              <span className="mono" style={{ fontSize: "0.75rem", color: lossBarPct > 70 ? "var(--red)" : "var(--text-primary)" }}>
                ${agent?.dailyLoss.toFixed(2) ?? "0.00"} / ${agent?.dailyLossLimit ?? "20.00"}
              </span>
            </div>
            <div style={{ height: 6, background: "var(--bg-card2)", borderRadius: 3, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${lossBarPct}%`, background: lossBarPct > 70 ? "var(--red)" : "var(--cyan)", borderRadius: 3, transition: "width 0.5s" }} />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
            <span style={{ color: "var(--text-muted)" }}>Trades today</span>
            <span className="mono" style={{ color: "var(--cyan)" }}>{agent?.dailyTrades ?? "—"}</span>
          </div>
        </div>
      </div>

      {/* ── Validation score ── */}
      <div className="glass-card" style={{ padding: "1.75rem", marginBottom: "1rem" }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "1.25rem" }}>
          ERC-8004 Reputation Score
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "2rem" }}>
          {/* Score ring */}
          <div style={{ position: "relative", width: 100, height: 100, flexShrink: 0 }}>
            <svg width="100" height="100" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="var(--bg-card2)" strokeWidth="8"/>
              <circle
                cx="50" cy="50" r="42" fill="none"
                stroke="var(--green)" strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 42}`}
                strokeDashoffset={`${2 * Math.PI * 42 * (1 - (agent?.validatorScore ?? 0))}`}
                strokeLinecap="round"
                transform="rotate(-90 50 50)"
                style={{ transition: "stroke-dashoffset 1s" }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
              <span className="mono" style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--green)" }}>
                {loading ? "—" : `${((agent?.validatorScore ?? 0) * 100).toFixed(0)}%`}
              </span>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.6, marginBottom: "1rem" }}>
              Reputation score is built from post-trade validation artifacts posted to the ERC-8004 Validation Registry.
              Each signed TradeIntent that results in a verifiable outcome increases this score.
            </p>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {(agent?.capabilities ?? ["trading.spot","payments.usdc","validation.eip712_intents","risk.circuit_breakers"]).map((c) => (
                <span key={c} className="badge badge-cyan" style={{ fontSize: "0.65rem" }}>{c}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
