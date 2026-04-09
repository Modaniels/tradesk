import httpx
from langchain_core.tools import tool
from tradesk.config import PRISM_API_KEY, PRISM_BASE_URL

# ── Raw API functions ────────────────────────────────────────────────

def _prism_get(endpoint: str) -> dict:
    """Internal: make a GET request to PRISM API."""
    if not PRISM_API_KEY:
        raise RuntimeError(
            "PRISM_API_KEY not configured. "
            "Sign up at prismapi.ai and use code LABLAB for free credits."
        )
    with httpx.Client(timeout=10.0) as client:
        r = client.get(
            f"{PRISM_BASE_URL}{endpoint}",
            headers={"X-API-Key": PRISM_API_KEY}
        )
        r.raise_for_status()
        return r.json()


def get_signal_raw(symbol: str) -> dict:
    """Fetch raw AI signal for a symbol. Returns direction + confidence."""
    return _prism_get(f"/signals/{symbol}")


def get_price_raw(symbol: str) -> dict:
    """Fetch real-time price for a crypto symbol."""
    return _prism_get(f"/crypto/{symbol}/price")


def get_risk_metrics_raw(symbol: str) -> dict:
    """Fetch volatility and risk metrics for a symbol."""
    return _prism_get(f"/risk/{symbol}")


# ── LangGraph Tool ───────────────────────────────────────────────────

@tool
def get_prism_signal(symbol: str = "BTC") -> str:
    """
    Fetch AI-powered market signal from Strykr PRISM API.
    Returns direction (BUY/SELL/HOLD), confidence score (0–1),
    and risk metrics for the given symbol.
    
    Use this FIRST before deciding to trade.
    Only trade if confidence > MIN_SIGNAL_CONFIDENCE (0.72 by default).
    
    Common symbols: BTC, ETH, SOL, AVAX
    """
    try:
        signal = get_signal_raw(symbol)
        direction = signal.get("direction", signal.get("signal", "HOLD")).upper()
        confidence = signal.get("confidence", signal.get("score", 0.0))
        
        # Also grab price for context
        try:
            price_data = get_price_raw(symbol)
            price = price_data.get("price", price_data.get("last", "N/A"))
        except Exception:
            price = "N/A"

        from tradesk.config import MIN_SIGNAL_CONFIDENCE
        actionable = confidence >= MIN_SIGNAL_CONFIDENCE and direction != "HOLD"
        verdict = "✅ ACTIONABLE" if actionable else "⏸️ HOLD — confidence too low or neutral signal"

        return (
            f"PRISM Signal for {symbol}:\n"
            f"  Direction: {direction}\n"
            f"  Confidence: {confidence:.2%}\n"
            f"  Current Price: {price}\n"
            f"  Threshold: {MIN_SIGNAL_CONFIDENCE:.0%}\n"
            f"  Verdict: {verdict}"
        )
    except Exception as e:
        return f"Error fetching PRISM signal for {symbol}: {str(e)}"
