"""
Risk Guard — enforces spending limits and circuit breakers before any trade executes.
All limits come from config.py (env vars), so the operator can tune without code changes.
"""

import time
from dataclasses import dataclass, field
from tradesk.config import MAX_POSITION_PCT, DAILY_LOSS_LIMIT

@dataclass
class RiskState:
    """In-memory session risk state. Resets when agent restarts."""
    daily_loss: float = 0.0
    daily_trades: int = 0
    halted: bool = False
    halt_reason: str = ""
    trade_log: list[dict] = field(default_factory=list)

# Module-level singleton — shared across all tools in the session
_state = RiskState()


def get_state() -> RiskState:
    return _state


def check_trade_allowed(amount_usdc: float, pair: str, balance_usdc: float) -> tuple[bool, str]:
    """
    Returns (allowed: bool, reason: str).
    Called before EVERY trade. If False is returned, the agent MUST NOT proceed.
    """
    global _state

    # 1. Circuit breaker: hard halt
    if _state.halted:
        return False, f"🛑 AGENT HALTED: {_state.halt_reason}. Requires manual reset."

    # 2. Daily loss limit
    if _state.daily_loss >= DAILY_LOSS_LIMIT:
        _state.halted = True
        _state.halt_reason = f"Daily loss limit of ${DAILY_LOSS_LIMIT:.2f} USDC reached"
        return False, f"🛑 Daily loss limit hit (${_state.daily_loss:.2f} lost today). Trading halted."

    # 3. Position size limit
    max_allowed = balance_usdc * MAX_POSITION_PCT
    if amount_usdc > max_allowed:
        return False, (
            f"⚠️ Position size ${amount_usdc:.2f} exceeds max allowed "
            f"${max_allowed:.2f} ({MAX_POSITION_PCT:.0%} of ${balance_usdc:.2f} balance). "
            f"Reduce position size to proceed."
        )

    # 4. Zero or negative trade
    if amount_usdc <= 0:
        return False, "⚠️ Trade amount must be positive."

    return True, "✅ Risk checks passed."


def record_trade_result(pair: str, side: str, amount_usdc: float, pnl: float, txid: str) -> None:
    """
    Records a completed trade result. Updates daily loss if negative.
    Call this after every trade execution.
    """
    global _state
    _state.daily_trades += 1
    if pnl < 0:
        _state.daily_loss += abs(pnl)

    _state.trade_log.append({
        "timestamp": int(time.time()),
        "pair": pair,
        "side": side,
        "amount_usdc": amount_usdc,
        "pnl": pnl,
        "txid": txid,
        "cumulative_loss": _state.daily_loss,
    })

    # Auto-halt if we've now exceeded the daily limit
    if _state.daily_loss >= DAILY_LOSS_LIMIT and not _state.halted:
        _state.halted = True
        _state.halt_reason = f"Daily loss limit of ${DAILY_LOSS_LIMIT:.2f} USDC reached after {_state.daily_trades} trades"


def reset_halt() -> str:
    """Manually reset the circuit breaker. Only call after user confirms."""
    global _state
    _state.halted = False
    _state.halt_reason = ""
    return "✅ Circuit breaker reset. Trading re-enabled."


def get_risk_summary() -> str:
    """Returns a human-readable summary of the current session risk state."""
    s = _state
    return (
        f"Risk Summary:\n"
        f"  Status: {'🛑 HALTED' if s.halted else '🟢 ACTIVE'}\n"
        f"  Daily Loss: ${s.daily_loss:.2f} / ${DAILY_LOSS_LIMIT:.2f} limit\n"
        f"  Trades Today: {s.daily_trades}\n"
        f"  Max Position: {MAX_POSITION_PCT:.0%} of balance\n"
        + (f"  Halt Reason: {s.halt_reason}" if s.halted else "")
    )
