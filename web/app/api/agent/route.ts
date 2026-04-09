import { NextResponse } from "next/server";
import fs from "fs";

const ARTIFACTS_PATH = "/tmp/tradesk_artifacts.json";
const AGENT_PRIVATE_KEY = process.env.AGENT_PRIVATE_KEY ?? "";

function loadArtifacts(): any[] {
  try {
    if (!fs.existsSync(ARTIFACTS_PATH)) return [];
    return JSON.parse(fs.readFileSync(ARTIFACTS_PATH, "utf-8"));
  } catch {
    return [];
  }
}

export async function GET() {
  const artifacts = loadArtifacts();
  const avgScore = artifacts.length
    ? artifacts.reduce((s: number, a: any) => s + (a.validatorScore ?? 0), 0) / artifacts.length
    : 0;

  const totalLoss = artifacts
    .filter((a: any) => a.realizedPnl < 0)
    .reduce((s: number, a: any) => s + Math.abs(a.realizedPnl), 0);

  const agentAddress = AGENT_PRIVATE_KEY
    ? "(configured)"
    : "0x0000...0000 (not set)";

  return NextResponse.json({
    status: "active",
    mode: "PAPER",
    agentId: "tradesk-v1",
    agentAddress,
    chain: "Base Sepolia (84532)",
    dailyLoss: parseFloat(totalLoss.toFixed(4)),
    dailyLossLimit: 20.0,
    dailyTrades: artifacts.length,
    halted: totalLoss >= 20.0,
    validatorScore: parseFloat(avgScore.toFixed(4)),
    capabilities: [
      "trading.spot",
      "payments.usdc",
      "payments.cross_chain_cctp",
      "validation.eip712_intents",
      "risk.circuit_breakers",
    ],
  });
}
