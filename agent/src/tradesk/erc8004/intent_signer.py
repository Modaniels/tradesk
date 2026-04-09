"""
EIP-712 TradeIntent signer.
Signs structured trade data before execution — the cryptographic proof
that makes Tradesk a trustless agent for the ERC-8004 challenge.
"""

import time
import json
from eth_account import Account
from eth_account.messages import encode_typed_data
from langchain_core.tools import tool
from tradesk.config import AGENT_PRIVATE_KEY, BASE_TESTNET_RPC

# ── EIP-712 Domain ───────────────────────────────────────────────────

DOMAIN = {
    "name": "Tradesk",
    "version": "1",
    "chainId": 84532,  # Base Sepolia
}

TRADE_INTENT_TYPES = {
    "TradeIntent": [
        {"name": "agentId",    "type": "string"},
        {"name": "pair",       "type": "string"},
        {"name": "side",       "type": "string"},
        {"name": "volume",     "type": "string"},
        {"name": "maxSlippage","type": "string"},
        {"name": "timestamp",  "type": "uint256"},
        {"name": "nonce",      "type": "uint256"},
    ]
}

# ── Nonce manager (in-memory) ────────────────────────────────────────
_nonce = 0

def _next_nonce() -> int:
    global _nonce
    _nonce += 1
    return _nonce

# ── Core signing function ────────────────────────────────────────────

def sign_intent(
    pair: str,
    side: str,
    volume: float,
    max_slippage_pct: float = 0.5,
    agent_id: str = "tradesk-v1",
) -> dict:
    """
    Builds and signs a TradeIntent using EIP-712 typed data.
    Returns:
        {
            "intent": { ...fields... },
            "signature": "0x...",
            "intentHash": "0x...",
            "signerAddress": "0x..."
        }
    """
    if not AGENT_PRIVATE_KEY:
        raise RuntimeError(
            "AGENT_PRIVATE_KEY not set. Cannot sign TradeIntent. "
            "Add your agent wallet private key to .env"
        )

    nonce = _next_nonce()
    ts = int(time.time())

    message = {
        "agentId":     agent_id,
        "pair":        pair,
        "side":        side,
        "volume":      str(volume),
        "maxSlippage": f"{max_slippage_pct}%",
        "timestamp":   ts,
        "nonce":       nonce,
    }

    structured_data = {
        "types": {
            "EIP712Domain": [
                {"name": "name",    "type": "string"},
                {"name": "version", "type": "string"},
                {"name": "chainId", "type": "uint256"},
            ],
            **TRADE_INTENT_TYPES,
        },
        "primaryType": "TradeIntent",
        "domain": DOMAIN,
        "message": message,
    }

    encoded = encode_typed_data(full_message=structured_data)
    signed = Account.sign_message(encoded, private_key=AGENT_PRIVATE_KEY)

    return {
        "intent": message,
        "signature": signed.signature.hex(),
        "intentHash": signed.messageHash.hex(),
        "signerAddress": Account.from_key(AGENT_PRIVATE_KEY).address,
    }


# ── LangGraph Tool ───────────────────────────────────────────────────

@tool
def sign_trade_intent(pair: str, side: str, volume: float) -> str:
    """
    Sign a TradeIntent using EIP-712 before executing a trade.
    MUST be called before every kraken_place_order call.
    
    Returns the intentHash (on-chain proof anchor) and signature.
    Save the intentHash — it will be posted to the Validation Registry after trade execution.
    
    Args:
        pair: Trading pair, e.g. 'XBTUSD'
        side: 'buy' or 'sell'
        volume: Amount of base asset to trade
    """
    try:
        result = sign_intent(pair=pair, side=side, volume=volume)
        return (
            f"✅ TradeIntent signed (EIP-712)\n"
            f"  Intent Hash:   {result['intentHash']}\n"
            f"  Signature:     {result['signature'][:20]}...\n"
            f"  Signer:        {result['signerAddress']}\n"
            f"  Pair/Side:     {pair} {side.upper()} {volume}\n"
            f"  Nonce:         {result['intent']['nonce']}\n\n"
            f"Proceed with kraken_place_order. After execution, call post_validation_artifact "
            f"with this intentHash: {result['intentHash']}"
        )
    except Exception as e:
        return f"Error signing TradeIntent: {str(e)}"
