"""
Tradesk entry point.
Run with: python -m tradesk
Or:       tradesk (if installed via pip/uv)
"""

import sys
from rich.console import Console
from rich.prompt import Prompt

console = Console()


def main():
    console.print("[bold cyan]Tradesk[/bold cyan] — Trustless AI Trading Agent")
    console.print("Type your instruction, or [bold]'exit'[/bold] to quit.\n")

    try:
        from tradesk.agent import build_agent, run_agent
        graph = build_agent()
    except SystemExit:
        sys.exit(1)
    except Exception as e:
        console.print(f"[bold red]Failed to start agent:[/bold red] {e}")
        sys.exit(1)

    while True:
        try:
            user_input = Prompt.ask("[bold yellow]You[/bold yellow]")
        except (KeyboardInterrupt, EOFError):
            console.print("\n[dim]Shutting down Tradesk.[/dim]")
            break

        if user_input.strip().lower() in ("exit", "quit", "q"):
            console.print("[dim]Goodbye.[/dim]")
            break

        if not user_input.strip():
            continue

        console.print("[dim]Tradesk is thinking...[/dim]")
        try:
            response = run_agent(graph, user_input)
            console.print(f"\n[bold cyan]Tradesk:[/bold cyan] {response}\n")
        except Exception as e:
            console.print(f"[bold red]Agent error:[/bold red] {e}\n")


if __name__ == "__main__":
    main()
