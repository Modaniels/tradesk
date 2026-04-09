"""
Tradesk Agent — LangGraph ReAct brain.
Wires all tools together into an autonomous trading loop.
"""

from langchain_groq import ChatGroq
from langgraph.prebuilt import create_react_agent
from langgraph.checkpoint.memory import MemorySaver
from rich.console import Console
from rich.panel import Panel
from pathlib import Path

from tradesk.config import GROQ_API_KEY, PAPER_MODE_LABEL, validate_config
from tradesk.kraken_tools import (
    kraken_get_ticker,
    kraken_place_order,
    kraken_get_open_orders,
    kraken_get_balance,
    kraken_cancel_order,
)
from tradesk.market_signals import get_prism_signal
from tradesk.modexia_tools import (
    check_modexia_balance,
    get_trade_history,
    open_trading_vault,
    settle_trading_vault,
)
from tradesk.erc8004.intent_signer import sign_trade_intent
from tradesk.erc8004.validator import post_validation_artifact

_console = Console()

# ── All tools the agent can use ──────────────────────────────────────
TOOLS = [
    # Market data
    kraken_get_ticker,
    get_prism_signal,
    # Execution
    kraken_place_order,
    kraken_get_open_orders,
    kraken_get_balance,
    kraken_cancel_order,
    # Capital management (Modexia)
    check_modexia_balance,
    get_trade_history,
    open_trading_vault,
    settle_trading_vault,
    # ERC-8004 trust layer
    sign_trade_intent,
    post_validation_artifact,
]

# ── Load system prompt ───────────────────────────────────────────────
def _load_soul() -> str:
    try:
        soul_path = Path(__file__).parent / "soul.md"
        return soul_path.read_text()
    except FileNotFoundError:
        return (
            "You are Tradesk, an autonomous AI trading agent. "
            "Always sign trade intents before executing. "
            "Never exceed 2% of balance per trade."
        )

# ── Build the agent graph ────────────────────────────────────────────
def build_agent():
    missing = validate_config()
    if missing:
        _console.print(
            Panel(
                f"Missing required environment variables:\n"
                + "\n".join(f"  • {k}" for k in missing)
                + "\n\nCopy .env.example to .env and fill in your credentials.",
                title="⚠️  Configuration Error",
                border_style="bold red",
            )
        )
        raise SystemExit(1)

    llm = ChatGroq(
        model="llama-3.3-70b-versatile",
        temperature=0,
        api_key=GROQ_API_KEY,
    )

    memory = MemorySaver()
    soul = _load_soul()

    graph = create_react_agent(
        llm,
        TOOLS,
        prompt=soul,
        checkpointer=memory,
    )

    _console.print(
        Panel(
            f"[bold cyan]Tradesk[/bold cyan] is online\n"
            f"Mode: [bold yellow]{PAPER_MODE_LABEL}[/bold yellow]\n"
            f"Powered by [bold green]Modexia AgentPay[/bold green] + "
            f"[bold blue]Kraken CLI[/bold blue] + "
            f"[bold magenta]ERC-8004[/bold magenta]\n"
            f"Tools loaded: {len(TOOLS)}",
            title="🚀 Tradesk Agent",
            border_style="bold cyan",
        )
    )

    return graph


# ── Run a single agent turn ──────────────────────────────────────────
def run_agent(graph, message: str, thread_id: str = "tradesk-main") -> str:
    config = {"configurable": {"thread_id": thread_id}}
    result = graph.invoke(
        {"messages": [{"role": "user", "content": message}]},
        config=config,
    )
    messages = result.get("messages", [])
    if messages:
        last = messages[-1]
        return last.content if hasattr(last, "content") else str(last)
    return "No response."
