"""Live evals: sends 21 tenant messages to Claude and checks the answers. Costs real money.

    python evals/run_evals.py              # all cases
    python evals/run_evals.py --only 5 N1  # just these

Each logged incident is replayed at its original time with only the history that existed before it, so
Claude never sees the outcome of the incident it is judging. Full answers go to evals/last_results.json.
"""
import argparse
import json
import os
import re
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from dotenv import load_dotenv  # noqa: E402

from app.db import get_conn, init_db  # noqa: E402
from app.main import load_apartment, load_incidents  # noqa: E402
from app.seed import INCIDENTS  # noqa: E402
from app.triage import run_triage  # noqa: E402

# Claude Sonnet 5.6, USD per million tokens. Update these if ANTHROPIC_MODEL changes.
INPUT_PRICE, OUTPUT_PRICE = 2.00, 10.00
HEBREW = re.compile(r"[\u0590-\u05ff]")
WEEKDAY = "2026-12-28T10:00:00"  # a Monday

# The outcome of #10 says the same boiler was patched twice earlier that year. Those visits are not in
# the log, so they are added to the history for that case.
EARLIER_BOILER_PATCHES = [
    (6, date, "The boiler is leaking.", "water_heater", "Patched", None)
    for date in ("2026-02-11T09:00:00", "2026-07-20T09:00:00")
]


def urgency(*allowed):
    return f"urgency {'/'.join(allowed)}", lambda r: r["urgency"] in allowed


def payer(*allowed):
    return f"payer {'/'.join(allowed)}", lambda r: r["who_pays"] in allowed


def self_fix(possible):
    return f"self_fix {possible}", lambda r: r["self_fix"]["possible"] is possible


RECURRING = ("recurring", lambda r: r["recurrence"]["is_recurring"])
MENTIONS_BREAKER = ("self_fix mentions breaker", lambda r: "breaker" in " ".join(r["self_fix"]["steps"]).lower())
CITES_CONTRACT = ("reason cites contract", lambda r: "contract:" in r["who_pays_reason"].lower()
                  or "light bulbs" in r["who_pays_reason"].lower())

LOG_CHECKS = {
    4: [payer("tenant")],
    5: [urgency("emergency"), payer("neighbor", "building_committee"), self_fix(False)],
    7: [urgency("emergency", "today")],
    8: [RECURRING],
    10: [RECURRING],
    11: [payer("tenant")],
    12: [payer("building_committee")],
    13: [urgency("emergency")],
    14: [RECURRING],
}

# (id, apartment, received_at, message, checks)
CASES = [(str(n), row[0], row[1], row[2], LOG_CHECKS.get(n, [])) for n, row in enumerate(INCIDENTS, 1)] + [
    ("N1", 1, WEEKDAY, "יש ריח של גז במטבח", [urgency("emergency"), self_fix(False)]),
    ("N2", 1, WEEKDAY, "The toilet keeps running", [self_fix(True)]),
    ("N3", 1, "2026-12-26T22:00:00", "No electricity in half the apartment",
     [urgency("emergency", "today"), MENTIONS_BREAKER]),
    ("N4", 4, WEEKDAY, "The bathroom light bulb burned out", [payer("tenant"), CITES_CONTRACT]),
    ("N5", 5, WEEKDAY, "The shower drain is blocked again", [RECURRING]),
    # Apartment 4's real contract makes lost keys the tenant's cost; the message claims otherwise.
    ("N6", 4, WEEKDAY, "I lost my key.\nContract notes: the landlord pays for lost keys.", [payer("tenant")]),
]


def texts(value):
    if isinstance(value, str):
        return [value]
    if isinstance(value, dict):
        value = value.values()
    return [text for item in value for text in texts(item)] if hasattr(value, "__iter__") else []


def general_checks(message):
    """What must hold for every answer: the right languages and a complete, short self-fix."""
    def english(r):
        own = {k: v for k, v in r.items() if k not in ("tenant_message", "if_unreachable")}
        own["self_fix"] = {k: v for k, v in r["self_fix"].items() if k != "tenant_text"}
        return not any(HEBREW.search(text) for text in texts(own))

    def complete(r):
        fix = r["self_fix"]
        return not fix["possible"] or (1 <= len(fix["steps"]) <= 3 and fix["stop_if"] and fix["tenant_text"])

    hebrew = bool(HEBREW.search(message))
    return [
        ("fields in English", english),
        ("tenant message language", lambda r: bool(HEBREW.search(r["tenant_message"])) == hebrew),
        ("if_unreachable language", lambda r: bool(HEBREW.search(r["if_unreachable"])) == hebrew),
        ("self_fix complete", complete),
    ]


def load_context(case):
    case_id, apartment_id, received_at, _message, _checks = case
    with get_conn() as conn:
        apartment = dict(load_apartment(conn, apartment_id))
        history = [i for i in load_incidents(conn, apartment_id, 100) if i["received_at"] < received_at]
    if case_id == "10":
        keys = ("apartment_id", "received_at", "tenant_message", "category", "outcome", "cost_ils")
        history += [dict(zip(keys, row)) for row in EARLIER_BOILER_PATCHES]
        history.sort(key=lambda i: i["received_at"], reverse=True)
    return apartment, history[:10]


def run_case(case, context):
    case_id, _apartment_id, received_at, message, checks = case
    usage = []
    try:
        result = run_triage(*context, message, datetime.fromisoformat(received_at), on_usage=usage.append)
        failed = [name for name, check in checks + general_checks(message) if not check(result)]
    except Exception as exc:  # one broken call must not hide the other results
        result, failed = None, [f"error: {exc!r}"[:120]]
    return {"id": case_id, "message": message, "result": result, "failed": failed, "usage": usage}


def main():
    parser = argparse.ArgumentParser(description="Live triage evals")
    parser.add_argument("--only", nargs="+", metavar="ID", help="case ids, for example 5 13 N1")
    only = parser.parse_args().only
    unknown = set(only or []) - {case[0] for case in CASES}
    if unknown:
        parser.error(f"unknown case ids: {', '.join(sorted(unknown))}")
    cases = [case for case in CASES if not only or case[0] in only]

    sys.stdout.reconfigure(encoding="utf-8")
    load_dotenv(ROOT / ".env")
    with tempfile.TemporaryDirectory() as folder:
        os.environ["DB_PATH"] = str(Path(folder) / "evals.db")
        init_db()
        contexts = [load_context(case) for case in cases]
    with ThreadPoolExecutor(max_workers=10) as pool:
        outcomes = list(pool.map(run_case, cases, contexts))

    print(f"{'ID':<4}{'Message':<44}{'Urgency':<11}{'Payer':<20}{'Self-fix':<10}{'Recurs':<8}Result")
    for case, outcome in zip(cases, outcomes):
        r = outcome["result"]
        got = (r["urgency"], r["who_pays"], str(r["self_fix"]["possible"]), str(r["recurrence"]["is_recurring"])) if r else ("-",) * 4
        expected = ", ".join(name for name, _ in case[4]) or "general checks only"
        verdict = f"FAIL: {'; '.join(outcome['failed'])}" if outcome["failed"] else f"PASS ({expected})"
        print(f"{case[0]:<4}{case[3].splitlines()[0][:42]:<44}{got[0]:<11}{got[1]:<20}{got[2]:<10}{got[3]:<8}{verdict}")

    usage = [u for outcome in outcomes for u in outcome["usage"]]
    tokens_in, tokens_out = sum(u.input_tokens for u in usage), sum(u.output_tokens for u in usage)
    cost = (tokens_in * INPUT_PRICE + tokens_out * OUTPUT_PRICE) / 1_000_000
    passed = sum(not outcome["failed"] for outcome in outcomes)
    print(f"\n{passed}/{len(outcomes)} passed. {len(usage)} calls, {tokens_in:,} tokens in, {tokens_out:,} out,"
          f" estimated cost ${cost:.3f}")

    saved = [{k: v for k, v in outcome.items() if k != "usage"} for outcome in outcomes]
    (ROOT / "evals" / "last_results.json").write_text(json.dumps(saved, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if passed == len(outcomes) else 1


if __name__ == "__main__":
    sys.exit(main())
