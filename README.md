# Fix-It Triage

A landlord pastes a tenant's repair message (Hebrew or English) and gets back the urgency, what to do now,
a safe fix the tenant can try first, who pays, a ready-to-send reply, who to call, a fair price range, and a
warning if the problem keeps coming back. The app is in English; the texts sent to the tenant are in the tenant's language.

Each apartment can have contract notes. When a clause covers the problem, it decides who pays.

## Run locally

Python 3.11+.

```
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env          # macOS/Linux: cp .env.example .env
```

Put your Anthropic API key in `.env`, then:

```
uvicorn app.main:app --reload
```

Open http://127.0.0.1:8000. The database is created and seeded on first start. Delete `fixit.db` to reset it.

## Tests

```
pip install -r requirements-dev.txt
python -m pytest                       # Claude is faked: free, no key needed
python evals/run_evals.py              # 21 live calls, about $0.40
python evals/run_evals.py --only 5 N1  # selected cases
```

The evals replay each logged incident with only the history that existed before it. Case 10 also gets the two
earlier boiler patches that its logged outcome mentions.

## Deploy to Render

Push the repo, create a Blueprint from `render.yaml`, and enter `ANTHROPIC_API_KEY` when asked.
SQLite sits on Render's temporary disk, so new incidents are lost on every restart or deploy (the seed data
comes back). To keep them, add a persistent disk and point `DB_PATH` at it.

There is no login. Anyone with the URL can see the history and spend your API credit, so set a spend limit.

## Differences from the spec

- **Tool choice:** the spec forces the `triage_result` tool, but `claude-sonnet-5-6` rejects forced tool use with
  a 400. The app uses `tool_choice: auto` with a strict schema, and retries once if no valid result comes back.
- **max_tokens:** 8000 instead of 2000, because the model's thinking counts toward the limit. Effort is `low` for
  speed. `ANTHROPIC_MODEL` must be a model that supports `effort` and strict tools.
- **Approval cap:** the system prompt has one added rule: in an emergency, at night or on a weekend, the
  "approve up to" amount is at least the top after-hours price.
- **Language:** the interface and all advice are in English. Only the texts sent to the
  tenant (the message, its self-fix steps and the "if you can't be reached" rule) are in the tenant's language.
- **Self-fix:** `self_fix.tenant_text` holds the steps in the tenant's language. The server appends it to
  `tenant_message`.

## Assumptions

- The research incidents had no dates, so the seed dates are invented. They match the 23:10 and Saturday incidents.
- Seeded contract notes are only added to a new database. For an older `fixit.db`, delete it or add them in the app.
- Images can be up to 3.7 MB, which is 5 MB once base64-encoded.
- New incidents have no cost or outcome, because the spec has no screen for entering them.
- The browser's clock is taken as Israel time.
- `.gitignore` was added to keep the API key and database out of git.
