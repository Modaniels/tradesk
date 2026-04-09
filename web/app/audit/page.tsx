"use client";
import { useEffect, useState } from "react";

type Artifact = {
  tradeId: string;
  intentHash: string;
  pair: string;
  side: string;
  volume: number;
  realizedPnl: number;
  executionTimestamp: number;
  validatorScore: number;
  agentId: string;
  chainId: number;
};

function formatTs(ts: number) {
  return new Date(ts * 1000).toLocaleString([], {
    month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
}

export default function AuditPage() {
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Artifact | null>(null);

  useEffect(() => {
    fetch("/api/artifacts")
      .then((r) => r.json())
      .then((data) => setArtifacts([...data].reverse()))
      .catch(() => {})
      .finally(() => setLoading(false));
    const iv = setInterval(() => {
      fetch("/api/artifacts").then((r) => r.json()).then((d) => setArtifacts([...d].reverse())).catch(() => {});
    }, 10000);
    return () => clearInterval(iv);
  }, []);

  return (
    <div>
      <div style={{ marginBottom: "1.75rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.25rem" }}>Audit Log</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
          Full on-chain proof trail — every trade linked to its signed EIP-712 intent and validation artifact
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 340px" : "1fr", gap: "1rem" }}>

        {/* ── Artifact list ── */}
        <div className="glass-card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "1.25rem", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Validation Artifacts ({artifacts.length})
            </span>
            <span className="badge badge-cyan">ERC-8004</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Time</th>
                  <th>Pair</th>
                  <th>Side</th>
                  <th>PnL</th>
                  <th>V.Score</th>
                  <th>Intent Hash</th>
                  <th>Chain</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8} style={{ textAlign: "center", color: "var(--text-dim)", padding: "2rem" }}>Loading...</td></tr>
                ) : artifacts.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", color: "var(--text-dim)", padding: "3rem" }}>
                      No validation artifacts yet.<br/>
                      <span style={{ fontSize: "0.75rem" }}>Start the Tradesk agent to generate on-chain proofs.</span>
                    </td>
                  </tr>
                ) : (
                  artifacts.map((a, i) => (
                    <tr
                      key={a.tradeId}
                      onClick={() => setSelected(selected?.tradeId === a.tradeId ? null : a)}
                      style={{ cursor: "pointer", background: selected?.tradeId === a.tradeId ? "rgba(0,200,255,0.05)" : undefined }}
                    >
                      <td style={{ color: "var(--text-dim)" }}>{artifacts.length - i}</td>
                      <td style={{ fontSize: "0.7rem" }}>{formatTs(a.executionTimestamp)}</td>
                      <td style={{ color: "var(--cyan)" }}>{a.pair}</td>
                      <td>
                        <span className={`badge ${a.side === "buy" ? "badge-green" : "badge-red"}`}>{a.side.toUpperCase()}</span>
                      </td>
                      <td style={{ color: a.realizedPnl >= 0 ? "var(--green)" : "var(--red)", fontWeight: 600 }}>
                        {a.realizedPnl >= 0 ? "+" : ""}{a.realizedPnl.toFixed(4)}
                      </td>
                      <td style={{ color: "var(--yellow)" }}>{(a.validatorScore * 100).toFixed(1)}%</td>
                      <td style={{ color: "var(--text-dim)", fontSize: "0.68rem" }}>
                        {a.intentHash.slice(0, 12)}...
                      </td>
                      <td style={{ color: "var(--text-dim)" }}>Base:{a.chainId}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Detail panel ── */}
        {selected && (
          <div className="glass-card" style={{ padding: "1.5rem", fontSize: "0.8rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <span style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Artifact Detail
              </span>
              <button
                onClick={() => setSelected(null)}
                style={{ background: "none", border: "none", color: "var(--text-dim)", cursor: "pointer", fontSize: "1rem" }}>×</button>
            </div>
            {[
              { label: "Trade ID", value: selected.tradeId, mono: true },
              { label: "Agent ID", value: selected.agentId },
              { label: "Pair", value: selected.pair },
              { label: "Side", value: selected.side.toUpperCase() },
              { label: "Volume", value: String(selected.volume) },
              { label: "Realized PnL", value: `${selected.realizedPnl >= 0 ? "+" : ""}${selected.realizedPnl.toFixed(6)} USDC`, color: selected.realizedPnl >= 0 ? "var(--green)" : "var(--red)" },
              { label: "Validator Score", value: `${(selected.validatorScore * 100).toFixed(2)}%`, color: "var(--yellow)" },
              { label: "Chain ID", value: String(selected.chainId), color: "var(--cyan)" },
              { label: "Timestamp", value: formatTs(selected.executionTimestamp) },
            ].map((r) => (
              <div key={r.label} style={{ marginBottom: "0.75rem", paddingBottom: "0.75rem", borderBottom: "1px solid var(--border)" }}>
                <div style={{ fontSize: "0.65rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.2rem", fontFamily: "var(--font-data)" }}>{r.label}</div>
                <div className={r.mono ? "mono" : ""} style={{ color: r.color ?? "var(--text-primary)", wordBreak: "break-all", fontSize: r.mono ? "0.72rem" : "0.82rem" }}>{r.value}</div>
              </div>
            ))}

            {/* Intent Hash */}
            <div style={{ marginBottom: "0.75rem" }}>
              <div style={{ fontSize: "0.65rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "0.4rem", fontFamily: "var(--font-data)" }}>EIP-712 Intent Hash</div>
              <div className="mono" style={{ fontSize: "0.68rem", color: "var(--cyan)", wordBreak: "break-all", background: "var(--bg-card2)", padding: "0.5rem", borderRadius: 6 }}>
                {selected.intentHash}
              </div>
            </div>

            <a
              href={`https://sepolia.basescan.org/tx/${selected.tradeId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
              style={{ width: "100%", justifyContent: "center", marginTop: "0.5rem" }}
            >
              View on BaseScan ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
