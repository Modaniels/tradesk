"""
ERC-8004 Agent Identity registration.
Mints an Agent Identity NFT on Base Sepolia testnet and registers
the agent's capabilities in the ERC-8004 Identity Registry.
"""

import json
import time
from web3 import Web3
from eth_account import Account
from tradesk.config import (
    AGENT_PRIVATE_KEY,
    BASE_TESTNET_RPC,
    ERC8004_IDENTITY_REGISTRY,
)

# ── Agent Registration JSON (capabilities manifest) ──────────────────

def build_agent_registration(agent_address: str, endpoint_url: str = "") -> dict:
    """
    Builds the Agent Registration JSON as specified by ERC-8004.
    This is uploaded and its URI is stored in the Identity Registry.
    """
    return {
        "schemaVersion": "1.0",
        "agentId": "tradesk-v1",
        "name": "Tradesk",
        "description": (
            "Autonomous AI trading agent powered by Modexia AgentPay. "
            "Executes crypto trades via Kraken CLI with trustless EIP-712 "
            "signed intents, ModexiaVault capital management, and on-chain "
            "validation artifacts."
        ),
        "version": "0.1.0",
        "agentWallet": agent_address,
        "endpoint": endpoint_url,
        "capabilities": [
            "trading.spot",
            "trading.kraken_cli",
            "payments.usdc",
            "payments.cross_chain_cctp",
            "validation.eip712_intents",
            "risk.spending_policies",
            "risk.circuit_breakers",
        ],
        "supportedMarkets": ["XBTUSD", "ETHUSD", "SOLUSD"],
        "riskParameters": {
            "maxPositionPct": "2%",
            "dailyLossLimit": "20 USDC",
            "minSignalConfidence": "72%",
        },
        "infrastructure": {
            "paymentLayer": "Modexia AgentPay",
            "executionLayer": "Kraken CLI",
            "signalLayer": "Strykr PRISM API",
            "chainId": 84532,
            "network": "Base Sepolia",
        },
        "registeredAt": int(time.time()),
    }


# ── Minimal ERC-8004 ABI (registerAgent function) ────────────────────
# Based on ERC-8004 spec — update with actual ABI from hackathon docs

ERC8004_REGISTRY_ABI = [
    {
        "inputs": [
            {"internalType": "string", "name": "agentId", "type": "string"},
            {"internalType": "string", "name": "metadataURI", "type": "string"},
            {"internalType": "address", "name": "agentWallet", "type": "address"},
        ],
        "name": "registerAgent",
        "outputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "string", "name": "agentId", "type": "string"}],
        "name": "getAgent",
        "outputs": [
            {"internalType": "address", "name": "wallet", "type": "address"},
            {"internalType": "string", "name": "metadataURI", "type": "string"},
            {"internalType": "uint256", "name": "tokenId", "type": "uint256"},
        ],
        "stateMutability": "view",
        "type": "function",
    },
]


def register_agent_identity(metadata_uri: str = "") -> dict:
    """
    Registers the Tradesk agent on the ERC-8004 Identity Registry (Base Sepolia).
    
    If no metadata_uri is provided, writes the registration JSON to a local file
    as a placeholder (you can upload to IPFS later and call again).
    
    Returns the registration result including the NFT token ID.
    """
    if not AGENT_PRIVATE_KEY:
        raise RuntimeError("AGENT_PRIVATE_KEY not set in .env")

    account = Account.from_key(AGENT_PRIVATE_KEY)
    agent_address = account.address

    # Build registration JSON
    registration_data = build_agent_registration(agent_address)

    # If no URI provided, save locally and use a placeholder
    if not metadata_uri:
        local_path = "/tmp/tradesk_agent_registration.json"
        with open(local_path, "w") as f:
            json.dump(registration_data, f, indent=2)
        metadata_uri = f"file://{local_path}"
        print(f"[Tradesk] Registration JSON saved to {local_path}")
        print("[Tradesk] Upload to IPFS for production use.")

    # Connect to Base Sepolia
    if not ERC8004_IDENTITY_REGISTRY:
        # Registry address not configured — return dry-run result
        return {
            "status": "dry_run",
            "agentAddress": agent_address,
            "agentId": "tradesk-v1",
            "metadataURI": metadata_uri,
            "registrationData": registration_data,
            "note": "ERC8004_IDENTITY_REGISTRY not set. Set it in .env to register on-chain.",
        }

    w3 = Web3(Web3.HTTPProvider(BASE_TESTNET_RPC))
    if not w3.is_connected():
        raise RuntimeError(f"Cannot connect to Base Sepolia RPC: {BASE_TESTNET_RPC}")

    registry = w3.eth.contract(
        address=Web3.to_checksum_address(ERC8004_IDENTITY_REGISTRY),
        abi=ERC8004_REGISTRY_ABI,
    )

    nonce = w3.eth.get_transaction_count(agent_address)
    tx = registry.functions.registerAgent(
        "tradesk-v1",
        metadata_uri,
        agent_address,
    ).build_transaction({
        "from": agent_address,
        "nonce": nonce,
        "gas": 300_000,
        "gasPrice": w3.eth.gas_price,
    })

    signed_tx = account.sign_transaction(tx)
    tx_hash = w3.eth.send_raw_transaction(signed_tx.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=120)

    return {
        "status": "success" if receipt.status == 1 else "failed",
        "txHash": tx_hash.hex(),
        "agentAddress": agent_address,
        "agentId": "tradesk-v1",
        "metadataURI": metadata_uri,
        "blockNumber": receipt.blockNumber,
    }
