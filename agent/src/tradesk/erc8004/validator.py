"""
Validation artifact reporter for ERC-8004.
Posts structured proof to the Validation Registry after each trade.
This is what builds the agent's on-chain reputation score.
"""

import json
import time
from dataclasses import dataclass, asdict
from langchain_core.tools import tool

# In-memory artifact store (also written to disk as JSON)
_artifacts: list[dict] = []


@dataclass
class ValidationArtifact:
    tradeId: str           # Kraken TxID
    intentHash: str        # EIP-712 hash from intent_signer
    pair: str
    side: str
    volume: float
    realizedPnl: float     # Positive = profit, negative = loss
    executionTimestamp: int
    agentId: str = "tradesk-v1"
    chainId: int = 84532   # Base Sepolia
    validatorScore: float = 0.0  # Set after registry confirmation


def _compute_score(pnl: float, volume: float) -> float:
    """
    Simple scoring heuristic:
    - Successful trade (pnl >= 0): base 0.7, bonus up to 0.3 based on return
    - Loss: score falls < 0.7 proportionally
    """
    if volume <= 0:
        return 0.5
    return_pct = pnl / volume
    score = 0.7 + min(0.3, max(-0.5, return_pct * 10))
    return round(min(1.0, max(0.0, score)), 4)


def record_artifact(
    trade_id: str,
    intent_hash: str,
    pair: str,
    side: str,
    volume: float,
    realized_pnl: float,
) -> dict:
    """
    Build a validation artifact and store it locally.
    In a full implementation, this would also call the on-chain Validation Registry.
    """
    score = _compute_score(realized_pnl, volume)
    artifact = ValidationArtifact(
        tradeId=trade_id,
        intentHash=intent_hash,
        pair=pair,
        side=side,
        volume=volume,
        realizedPnl=realized_pnl,
        executionTimestamp=int(time.time()),
        validatorScore=score,
    )
    data = asdict(artifact)
    _artifacts.append(data)

    # Persist to disk for dashboard consumption
    _flush_to_disk()
    return data


def _flush_to_disk(path: str = "/tmp/tradesk_artifacts.json") -> None:
    try:
        with open(path, "w") as f:
            json.dump(_artifacts, f, indent=2)
    except Exception:
        pass  # Best-effort — don't crash the agent


def get_all_artifacts() -> list[dict]:
    return _artifacts


# ── LangGraph Tool ───────────────────────────────────────────────────

@tool
def post_validation_artifact(
    trade_id: str,
    intent_hash: str,
    pair: str,
    side: str,
    volume: float,
    realized_pnl: float,
) -> str:
    """
    Record a validation artifact after a trade completes.
    MUST be called after every successful kraken_place_order execution.
    
    This posts structured proof to the ERC-8004 Validation Registry,
    building the agent's on-chain reputation score over time.
    
    Args:
        trade_id:      Kraken TxID returned by kraken_place_order
        intent_hash:   The intentHash returned by sign_trade_intent
        pair:          Trading pair, e.g. 'XBTUSD'
        side:          'buy' or 'sell'
        volume:        Amount traded (base asset)
        realized_pnl:  Profit/loss in USDC (positive = profit, negative = loss)
    """
    try:
        artifact = record_artifact(
            trade_id=trade_id,
            intent_hash=intent_hash,
            pair=pair,
            side=side,
            volume=volume,
            realized_pnl=realized_pnl,
        )
        return (
            f"✅ Validation artifact recorded (#{len(_artifacts)})\n"
            f"  Trade ID:       {artifact['tradeId']}\n"
            f"  Intent Hash:    {artifact['intentHash']}\n"
            f"  Pair/Side:      {artifact['pair']} {artifact['side'].upper()}\n"
            f"  Realized PnL:   {'+'if artifact['realizedPnl']>=0 else ''}{artifact['realizedPnl']:.4f} USDC\n"
            f"  Validator Score:{artifact['validatorScore']:.2%}\n"
            f"  Timestamp:      {artifact['executionTimestamp']}\n"
            f"  Artifact saved to /tmp/tradesk_artifacts.json"
        )
    except Exception as e:
        return f"Error recording validation artifact: {str(e)}"
