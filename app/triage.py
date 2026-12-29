import json
import logging
import os
import time
from datetime import datetime

import anthropic

from .prompts import SYSTEM_PROMPT, TRIAGE_TOOL

DEFAULT_MODEL = "claude-sonnet-5-6"
TIMEOUT_SECONDS = 60
MIN_RETRY_SECONDS = 10  # not worth a second attempt with less time than this

log = logging.getLogger("uvicorn.error")


class TriageError(Exception):
    pass


def _quote(text):
    """JSON quoting keeps pasted text on one line, so it cannot pose as another part of the prompt."""
    return json.dumps(text, ensure_ascii=False)


def _history_line(incident):
    cost = "unknown" if incident["cost_ils"] is None else f"{incident['cost_ils']} ILS"
    message = _quote(incident["tenant_message"])
    return (
        f"- {incident['received_at'][:10]} | {incident['category']} | {message}"
        f" | outcome: {incident['outcome'] or 'unknown'} | cost: {cost}"
    )


def build_content(apartment, history, message, received_at: datetime, image=None):
    history_text = "\n".join(_history_line(i) for i in history) or "No previous incidents."
    text = (
        f"Received at: {received_at:%A %Y-%m-%d %H:%M} (Israel time)\n"
        f"Apartment: {apartment['name']}\n"
        f"Contract notes: {_quote(apartment['contract_notes']) if apartment['contract_notes'] else 'none'}\n\n"
        f"Apartment history (newest first):\n{history_text}\n\n"
        f"Tenant message: {_quote(message)}"
    )
    content = [{"type": "text", "text": text}]
    if image:
        source = {"type": "base64", "media_type": image["media_type"], "data": image["data"]}
        content.insert(0, {"type": "image", "source": source})
    return content


def _append_self_fix(result):
    """The self-fix steps go out with the message the landlord sends to the tenant."""
    self_fix = result["self_fix"]
    if self_fix["possible"] and self_fix["tenant_text"].strip():
        result["tenant_message"] = f"{result['tenant_message'].rstrip()}\n\n{self_fix['tenant_text'].strip()}"
    return result


def run_triage(apartment, history, message, received_at, image=None, on_usage=None) -> dict:
    """Ask Claude for a triage. Tries twice at most, within TIMEOUT_SECONDS overall.

    on_usage, if given, receives the token usage of every response (the evals use it to estimate cost).
    """
    deadline = time.monotonic() + TIMEOUT_SECONDS
    client = anthropic.Anthropic(max_retries=0)
    content = build_content(apartment, history, message, received_at, image)
    error = None

    for _ in range(2):
        remaining = deadline - time.monotonic()
        if error and remaining < MIN_RETRY_SECONDS:
            break
        try:
            response = client.with_options(timeout=remaining).messages.create(
                model=os.getenv("ANTHROPIC_MODEL") or DEFAULT_MODEL,
                # Thinking counts toward max_tokens, so leave room beyond the answer itself.
                max_tokens=8000,
                output_config={"effort": "low"},
                system=SYSTEM_PROMPT,
                tools=[TRIAGE_TOOL],
                # Current Claude models reject a forced tool call; the system prompt asks for it.
                tool_choice={"type": "auto", "disable_parallel_tool_use": True},
                messages=[{"role": "user", "content": content}],
            )
        except (anthropic.RateLimitError, anthropic.InternalServerError, anthropic.APIConnectionError) as exc:
            error = exc
            log.warning("Claude call failed: %r", exc)
            time.sleep(1)
            continue

        if on_usage:
            on_usage(response.usage)
        # The input is only complete and schema-valid when the model stopped to use the tool.
        if response.stop_reason == "tool_use":
            for block in response.content:
                if block.type == "tool_use" and block.name == TRIAGE_TOOL["name"]:
                    return _append_self_fix(block.input)
        error = TriageError(f"no triage result, stop_reason={response.stop_reason}")
        log.warning("Claude call failed: %s", error)

    raise error
