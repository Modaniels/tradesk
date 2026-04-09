import os
from dotenv import load_dotenv

load_dotenv()

# ── Modexia ──────────────────────────────────────────────────────────
MODEXIA_API_KEY: str = os.getenv("MODEXIA_API_KEY", "")
MODEXIA_BASE_URL: str = os.getenv("MODEXIA_BASE_URL", "https://sandbox.modexia.software")

# ── Groq LLM ─────────────────────────────────────────────────────────
GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")

# ── Kraken CLI ───────────────────────────────────────────────────────
KRAKEN_CLI_PATH: str = os.getenv("KRAKEN_CLI_PATH", "kraken")
KRAKEN_PAPER_TRADING: bool = os.getenv("KRAKEN_PAPER_TRADING", "true").lower() == "true"

# ── Strykr PRISM ─────────────────────────────────────────────────────
PRISM_API_KEY: str = os.getenv("PRISM_API_KEY", "")
PRISM_BASE_URL: str = os.getenv("PRISM_BASE_URL", "https://api.prismapi.ai")

# ── Web3 / ERC-8004 ──────────────────────────────────────────────────
AGENT_PRIVATE_KEY: str = os.getenv("AGENT_PRIVATE_KEY", "")
BASE_TESTNET_RPC: str = os.getenv("BASE_TESTNET_RPC", "https://sepolia.base.org")
ERC8004_IDENTITY_REGISTRY: str = os.getenv("ERC8004_IDENTITY_REGISTRY", "")
ERC8004_VALIDATION_REGISTRY: str = os.getenv("ERC8004_VALIDATION_REGISTRY", "")
RISK_ROUTER_ADDRESS: str = os.getenv("RISK_ROUTER_ADDRESS", "")

# ── Risk Parameters ──────────────────────────────────────────────────
MAX_POSITION_PCT: float = float(os.getenv("MAX_POSITION_PCT", "0.02"))
DAILY_LOSS_LIMIT: float = float(os.getenv("DAILY_LOSS_LIMIT", "20.0"))
MIN_SIGNAL_CONFIDENCE: float = float(os.getenv("MIN_SIGNAL_CONFIDENCE", "0.72"))

# ── Derived ──────────────────────────────────────────────────────────
PAPER_MODE_LABEL = "📄 PAPER" if KRAKEN_PAPER_TRADING else "💰 LIVE"

def validate_config() -> list[str]:
    """Returns a list of missing required environment variables."""
    required = {
        "MODEXIA_API_KEY": MODEXIA_API_KEY,
        "GROQ_API_KEY": GROQ_API_KEY,
    }
    return [k for k, v in required.items() if not v]
