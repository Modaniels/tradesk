from langchain_core.tools import tool
from modexia import ModexiaClient
from tradesk.config import MODEXIA_API_KEY, MODEXIA_BASE_URL

def _client() -> ModexiaClient:
    if not MODEXIA_API_KEY:
        raise RuntimeError(
            "MODEXIA_API_KEY not set. Run: cp .env.example .env and fill it in."
        )
    return ModexiaClient(api_key=MODEXIA_API_KEY, base_url=MODEXIA_BASE_URL)


@tool
def check_modexia_balance() -> str:
    """
    Check the agent's USDC balance on the Modexia wallet.
    Call this before every trade to verify capital availability.
    """
    try:
        balance = _client().retrieve_balance()
        return f"Modexia Wallet: {float(balance):.4f} USDC available"
    except Exception as e:
        return f"Error checking Modexia balance: {str(e)}"


@tool
def get_trade_history(limit: int = 10) -> str:
    """
    Fetch recent transaction history from the Modexia wallet.
    Useful for auditing past trades and verifying on-chain proofs.
    """
    try:
        resp = _client().get_history(limit=limit)
        txs = resp.transactions
        if not txs:
            return "No transaction history found."
        lines = [f"Last {len(txs)} transactions:"]
        for t in txs:
            lines.append(
                f"  [{getattr(t, 'state', '?')}] {getattr(t, 'amount', '?')} USDC "
                f"→ {getattr(t, 'providerAddress', '?')} | ID: {getattr(t, 'txId', '?')}"
            )
        return "\n".join(lines)
    except Exception as e:
        return f"Error fetching transaction history: {str(e)}"


@tool
def open_trading_vault(provider_address: str, deposit_usdc: float, duration_hours: float = 24.0) -> str:
    """
    Open a ModexiaVault payment channel for the trading session.
    Locks USDC for the session. Use settle_trading_vault to close it.
    
    Args:
        provider_address: The address that will receive the settlement (e.g. risk router)
        deposit_usdc: Amount of USDC to lock in the vault
        duration_hours: How long the vault stays open (default 24h)
    """
    try:
        result = _client().open_channel(provider_address, deposit_usdc, duration_hours)
        channel_id = result.get("channelId", "unknown") if isinstance(result, dict) else str(result)
        return (
            f"✅ Trading vault opened!\n"
            f"  Channel ID: {channel_id}\n"
            f"  Deposit: {deposit_usdc} USDC\n"
            f"  Duration: {duration_hours}h\n"
            f"  Provider: {provider_address}\n"
            f"  Save the Channel ID — you'll need it to settle."
        )
    except Exception as e:
        return f"Error opening trading vault: {str(e)}"


@tool
def settle_trading_vault(channel_id: str) -> str:
    """
    Settle the ModexiaVault at end of trading session.
    Pays the provider for consumed amounts. Refunds remainder to agent wallet.
    """
    try:
        result = _client().settle_channel(channel_id)
        return f"✅ Trading vault settled. Channel ID: {channel_id}\n{result}"
    except Exception as e:
        return f"Error settling trading vault {channel_id}: {str(e)}"
