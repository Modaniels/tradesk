import subprocess
import json
from langchain_core.tools import tool
from tradesk.config import KRAKEN_CLI_PATH, KRAKEN_PAPER_TRADING

# ── Internal helper ──────────────────────────────────────────────────

def _run_kraken(args: list[str]) -> dict:
    """
    Runs the Kraken CLI binary with the given arguments.
    In paper trading mode, prepends --paper flag automatically.
    Returns parsed JSON output or raises RuntimeError.
    """
    cmd = [KRAKEN_CLI_PATH]
    if KRAKEN_PAPER_TRADING:
        cmd.append("--paper")
    cmd.extend(args)

    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
    except FileNotFoundError:
        raise RuntimeError(
            f"Kraken CLI not found at '{KRAKEN_CLI_PATH}'. "
            "Install it from: https://github.com/kraken-cli/kraken-cli"
        )
    except subprocess.TimeoutExpired:
        raise RuntimeError("Kraken CLI timed out after 30 seconds.")

    if result.returncode != 0:
        raise RuntimeError(f"Kraken CLI error: {result.stderr.strip() or result.stdout.strip()}")

    try:
        return json.loads(result.stdout)
    except json.JSONDecodeError:
        # Some CLI commands return plain text (e.g. confirmation messages)
        return {"raw": result.stdout.strip()}


# ── LangGraph Tools ──────────────────────────────────────────────────

@tool
def kraken_get_ticker(pair: str = "XBTUSD") -> str:
    """
    Get the current bid/ask/last price for a trading pair.
    Common pairs: XBTUSD (Bitcoin), ETHUSD (Ethereum), SOLUSD (Solana).
    Call this first before deciding whether to trade.
    """
    try:
        data = _run_kraken(["ticker", "--pair", pair])
        # Kraken CLI returns ticker data; extract relevant fields
        if "raw" in data:
            return data["raw"]
        result = data.get(pair, data)
        ask = result.get("a", ["N/A"])[0] if isinstance(result.get("a"), list) else result.get("ask", "N/A")
        bid = result.get("b", ["N/A"])[0] if isinstance(result.get("b"), list) else result.get("bid", "N/A")
        last = result.get("c", ["N/A"])[0] if isinstance(result.get("c"), list) else result.get("last", "N/A")
        return f"{pair} | Last: {last} | Bid: {bid} | Ask: {ask}"
    except Exception as e:
        return f"Error fetching ticker for {pair}: {str(e)}"


@tool
def kraken_place_order(pair: str, side: str, volume: float, order_type: str = "market") -> str:
    """
    Place a buy or sell order via Kraken CLI.
    
    Args:
        pair: Trading pair, e.g. 'XBTUSD', 'ETHUSD'
        side: 'buy' or 'sell'
        volume: Amount of the base asset to buy/sell (e.g. 0.001 for 0.001 BTC)
        order_type: 'market' (default) or 'limit'
    
    IMPORTANT: Always call sign_trade_intent BEFORE calling this tool.
    IMPORTANT: Always call get_prism_signal and verify confidence > threshold first.
    DO NOT retry on failure without user confirmation.
    """
    if side not in ("buy", "sell"):
        return "Error: side must be 'buy' or 'sell'. DO NOT retry."
    if volume <= 0:
        return "Error: volume must be positive. DO NOT retry."

    mode = "PAPER" if KRAKEN_PAPER_TRADING else "LIVE"
    print(f"[Tradesk] Placing {mode} {side.upper()} order: {volume} {pair} @ {order_type}")

    try:
        data = _run_kraken([
            "order", "add",
            "--pair", pair,
            "--type", side,
            "--ordertype", order_type,
            "--volume", str(volume)
        ])
        if "raw" in data:
            return f"Order placed ({mode}): {data['raw']}"
        txid = data.get("txid", data.get("result", {}).get("txid", ["unknown"]))
        if isinstance(txid, list):
            txid = txid[0]
        return f"✅ Order placed ({mode}) | Pair: {pair} | Side: {side} | Volume: {volume} | TxID: {txid}"
    except Exception as e:
        return f"❌ Order failed: {str(e)}. DO NOT retry — report to user."


@tool
def kraken_get_open_orders() -> str:
    """
    List all currently open orders on the Kraken account.
    Call this to check for existing positions before placing new ones.
    """
    try:
        data = _run_kraken(["order", "list", "--open"])
        if "raw" in data:
            return data["raw"] or "No open orders."
        orders = data.get("open", {})
        if not orders:
            return "No open orders found."
        lines = [f"Open Orders ({len(orders)}):"]
        for txid, order in orders.items():
            desc = order.get("descr", {})
            lines.append(
                f"  {txid}: {desc.get('type','?').upper()} {desc.get('volume','?')} "
                f"{desc.get('pair','?')} @ {desc.get('ordertype','?')}"
            )
        return "\n".join(lines)
    except Exception as e:
        return f"Error fetching open orders: {str(e)}"


@tool
def kraken_get_balance() -> str:
    """
    Get current asset balances on the Kraken account.
    Shows USD, BTC, ETH etc. balances available for trading.
    """
    try:
        data = _run_kraken(["balance"])
        if "raw" in data:
            return data["raw"]
        result = data.get("result", data)
        lines = ["Kraken Balances:"]
        for asset, amount in result.items():
            if float(amount) > 0:
                lines.append(f"  {asset}: {float(amount):.6f}")
        return "\n".join(lines) if len(lines) > 1 else "No non-zero balances found."
    except Exception as e:
        return f"Error fetching Kraken balance: {str(e)}"


@tool
def kraken_cancel_order(txid: str) -> str:
    """
    Cancel an open order by its transaction ID.
    Use this to exit positions or cancel stale orders.
    """
    if not txid or len(txid) < 5:
        return "Error: invalid txid. DO NOT retry."
    try:
        data = _run_kraken(["order", "cancel", "--txid", txid])
        if "raw" in data:
            return f"Cancel result: {data['raw']}"
        count = data.get("count", 1)
        return f"✅ Cancelled {count} order(s) with txid: {txid}"
    except Exception as e:
        return f"Error cancelling order {txid}: {str(e)}"
