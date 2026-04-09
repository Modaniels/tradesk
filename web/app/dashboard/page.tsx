"use client";
import { useEffect, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

type Trade = {
  tradeId: string;
  intentHash: string;
  pair: string;
  side: string;
  volume: number;
  realizedPnl: number;
  executionTimestamp: number;
  validatorScore: number;
};

type BalanceData = { modexia: string; kraken: Record<string, string> };

function formatTime(ts: number) {
  return new Date(ts * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function formatDate(ts: number) {
  return new Date(ts * 1000).toLocaleDateString([], { month: "short", day: "numeric" });
}

export default function DashboardPage() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [balance, setBalance] = useState<BalanceData | null>(null);
  const [loading, setLoading] = useState(true);

  // Build cumulative PnL series for chart
  const pnlSeries = trades.reduce<{ time: string; pnl: number }[]>((acc, t, i) => {
    const prev = acc[i - 1]?.pnl ?? 0;
    acc.push({ time: formatTime(t.executionTimestamp), pnl: parseFloat((prev + t.realizedPnl).toFixed(4)) });
    return acc;
  }, []);

  const totalPnl = trades.reduce((s, t) => s + t.realizedPnl, 0);
  const winRate = trades.length ? (trades.filter((t) => t.realizedPnl >= 0).length / trades.length) * 100 : 0;
  const avgScore = trades.length ? trades.reduce((s, t) => s + t.validatorScore, 0) / trades.length : 0;

  useEffect(() => {
    async function load() {
      try {
        const [artRes, balRes] = await Promise.all([
          fetch("/api/artifacts"),
          fetch("/api/balance"),
        ]);
        if (artRes.ok) setTrades(await artRes.json());
        if (balRes.ok) setBalance(await balRes.json());
      } catch {}
      setLoading(false);
    }
    load();
    const interval = setInterval(load, 10000); // refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const pnlColor = totalPnl >= 0 ? "var(--green)" : "var(--red)";

  return (
    <div>
      {/* ── Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.75rem" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.25rem" }}>Dashboard</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Live trading performance and audit trail</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div className="pulse-dot" />
          <span style={{ fontFamily: "var(--font-data)", fontSize: "0.75rem", color: "var(--green)" }}>PAPER MODE</span>
        </div>
      </div>

      {/* ── Stat cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "1rem", marginBottom: "1.5rem" }}>
        {[
          { label: "Cumulative PnL", value: `${totalPnl >= 0 ? "+" : ""}${totalPnl.toFixed(4)} USDC`, color: pnlColor },
          { label: "Total Trades", value: String(trades.length), color: "var(--cyan)" },
          { label: "Win Rate", value: `${winRate.toFixed(1)}%`, color: winRate >= 50 ? "var(--green)" : "var(--red)" },
          { label: "Avg Validation Score", value: `${(avgScore * 100).toFixed(1)}%`, color: "var(--yellow)" },
        ].map((s) => (
          <div key={s.label} className="glass-card" style={{ padding: "1.25rem" }}>
            <div style={{ fontFamily: "var(--font-data)", fontSize: "0.65rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "0.5rem" }}>{s.label}</div>
            <div className="stat-value mono" style={{ color: s.color }}>{loading ? "—" : s.value}</div>
          </div>
        ))}
      </div>

      {/* ── PnL Chart ── */}
      <div className="glass-card" style={{ padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "1rem" }}>
          Cumulative PnL (USDC)
        </div>
        {pnlSeries.length === 0 ? (
          <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-dim)", fontFamily: "var(--font-data)", fontSize: "0.8rem" }}>
            {loading ? "Loading..." : "No trades yet — start the agent to see live data"}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={pnlSeries}>
              <defs>
                <linearGradient id="pnlGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={pnlColor} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={pnlColor} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="time" tick={{ fontFamily: "var(--font-data)", fontSize: 10, fill: "var(--text-dim)" }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fontFamily: "var(--font-data)", fontSize: 10, fill: "var(--text-dim)" }} axisLine={false} tickLine={false}/>
              <Tooltip
                contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, fontFamily: "var(--font-data)", fontSize: 12 }}
                labelStyle={{ color: "var(--text-muted)" }}
                itemStyle={{ color: pnlColor }}
              />
              <Area type="monotone" dataKey="pnl" stroke={pnlColor} strokeWidth={2} fill="url(#pnlGrad)" dot={false}/>
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Balances + Trade log ── */}
      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: "1rem" }}>
        {/* Balances */}
        <div className="glass-card" style={{ padding: "1.25rem" }}>
          <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "1rem" }}>
            Balances
          </div>
          <div style={{ marginBottom: "1rem", paddingBottom: "1rem", borderBottom: "1px solid var(--border)" }}>
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>Modexia Wallet</div>
            <div className="mono" style={{ color: "var(--cyan)", fontWeight: 700 }}>
              {loading ? "—" : balance ? `${parseFloat(balance.modexia || "0").toFixed(4)} USDC` : "—"}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.5rem" }}>Kraken (Paper)</div>
            {balance?.kraken
              ? Object.entries(balance.kraken)
                  .filter(([, v]) => parseFloat(v) > 0)
                  .map(([asset, amount]) => (
                    <div key={asset} style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.35rem" }}>
                      <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{asset}</span>
                      <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-primary)" }}>{parseFloat(amount).toFixed(6)}</span>
                    </div>
                  ))
              : <div style={{ color: "var(--text-dim)", fontSize: "0.75rem", fontFamily: "var(--font-data)" }}>—</div>
            }
          </div>
        </div>

        {/* Trade log */}
        <div className="glass-card" style={{ padding: "1.25rem", overflow: "hidden" }}>
          <div style={{ fontFamily: "var(--font-data)", fontSize: "0.7rem", color: "var(--text-dim)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "1rem" }}>
            Trade Log
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Pair</th>
                  <th>Side</th>
                  <th>Volume</th>
                  <th>PnL</th>
                  <th>Score</th>
                  <th>Intent Hash</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--text-dim)" }}>Loading...</td></tr>
                ) : trades.length === 0 ? (
                  <tr><td colSpan={7} style={{ textAlign: "center", color: "var(--text-dim)", padding: "2rem" }}>No trades recorded yet</td></tr>
                ) : (
                  [...trades].reverse().map((t) => (
                    <tr key={t.tradeId}>
                      <td>{formatTime(t.executionTimestamp)}</td>
                      <td style={{ color: "var(--cyan)" }}>{t.pair}</td>
                      <td>
                        <span className={`badge ${t.side === "buy" ? "badge-green" : "badge-red"}`}>
                          {t.side.toUpperCase()}
                        </span>
                      </td>
                      <td>{t.volume}</td>
                      <td style={{ color: t.realizedPnl >= 0 ? "var(--green)" : "var(--red)", fontWeight: 600 }}>
                        {t.realizedPnl >= 0 ? "+" : ""}{t.realizedPnl.toFixed(4)}
                      </td>
                      <td style={{ color: "var(--yellow)" }}>{(t.validatorScore * 100).toFixed(1)}%</td>
                      <td style={{ color: "var(--text-dim)", fontSize: "0.7rem" }}>
                        {t.intentHash.slice(0, 10)}...
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
