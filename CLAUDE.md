# FixIt – project guide for Claude Code

Keep it small: the simplest thing that works end to end. Do not add auth, frameworks or a build step.
Make sensible assumptions and note them in README.md.

## Product
Israeli landlords with 1–3 apartments. The landlord pastes a tenant's repair message (Hebrew or English).
The app returns, in seconds: urgency, what to do now, a safe fix the tenant can try first, who pays, a
ready-to-send message to the tenant asking for all missing info at once, who to call and what to tell them,
a fair price range, and a warning if the problem is recurring in that apartment.

The UI and all advice are in English. Only the texts sent to the tenant are in the tenant's language:
`tenant_message`, `if_unreachable` and `self_fix.tenant_text`.

## Stack (fixed — do not change)
- Python 3.11+, FastAPI, uvicorn
- SQLite via the built-in `sqlite3` module (no ORM)
- Anthropic Python SDK (`anthropic`), model from env `ANTHROPIC_MODEL` (default `claude-sonnet-5-6`)
- Frontend: plain `static/index.html` + `static/app.js` + `static/style.css`, served by FastAPI. No npm, no build step.
- One process serves both frontend and API. Deploy target: Render web service.

## Structure
```
app/
  main.py      # FastAPI app, routes, serves /static and / (index.html), calls init_db() on startup
  db.py        # get_conn(), init_db() creates tables + seeds if empty
  seed.py      # 6 apartments (two with contract notes) and the 15 research incidents
  triage.py    # builds the prompt, calls Claude, appends the self-fix steps to tenant_message
  prompts.py   # SYSTEM_PROMPT and TRIAGE_TOOL: the source of truth for rules and schema
static/index.html, static/app.js, static/style.css
tests/test_api.py      # pytest, Claude is faked: free, no key
evals/run_evals.py     # live Claude evals, cost real money
requirements.txt, requirements-dev.txt (adds pytest), pytest.ini
render.yaml            # Render Blueprint; a push to main redeploys
.env.example           # ANTHROPIC_API_KEY=, ANTHROPIC_MODEL=claude-sonnet-5-6, DB_PATH=fixit.db
README.md              # how to run, differences from the original spec, assumptions
```
API key is read ONLY on the server from env. Never send it to the browser, print it or commit it.

## Database (SQLite)
```sql
CREATE TABLE IF NOT EXISTS apartments (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, contract_notes TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS incidents (
  id INTEGER PRIMARY KEY,
  apartment_id INTEGER NOT NULL REFERENCES apartments(id),
  tenant_message TEXT NOT NULL,
  received_at TEXT NOT NULL,          -- ISO, local Israel time from the browser
  category TEXT, urgency TEXT, who_pays TEXT,
  result_json TEXT,                    -- full Claude result
  outcome TEXT DEFAULT '',             -- what happened (seed data only)
  cost_ils INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```
Seed apartments: id 1 "New apartment (no history)", 2 "L1 – Apt A", 3 "L2 – Apt", 4 "L3 – Apt A",
5 "L4 – Apt", 6 "L5 – Apt A". Apartments 3 and 4 are seeded with contract_notes: "Light bulbs, lost keys and
blocked drains caused by use are the tenant's responsibility." The incidents below are seeded with category
set by hand, result_json NULL. Seeding only happens when the database is empty.

| apt | tenant message | category | outcome | cost |
|---|---|---|---|---|
| 2 | The boiler isn't heating. No hot water since yesterday. | water_heater | Tenant brought own technician, landlord paid unchecked | 1200 |
| 2 | There's a leak. | plumbing | 6 messages over 2 days to find it (under kitchen sink), pipe replaced | 350 |
| 3 | The AC makes noise and doesn't cool. | hvac | Technician came without the part, fixed after 9 days | 650 |
| 4 | The bathroom light bulb burned out. Can you send someone? | electrical | Landlord paid handyman; by contract bulbs are tenant's job | 180 |
| 4 | Water is coming through the ceiling from the neighbor upstairs!! (23:10) | leak_from_neighbor | Seen 07:30, damage grew overnight | 2400 |
| 4 | The washing machine tap is dripping. | plumbing | Photo came a day later, fixed in one visit | 250 |
| 5 | The front door lock is stuck. I can't lock the door. | locks | No answer 5h, tenant called locksmith, high price | 950 |
| 5 | The shower drain is blocked again. | drain | Hair blockage, 3rd time this year | 300 |
| 6 | The oven doesn't work. | appliance | 4 messages to clarify, needed model number, fixed after 8 days | 700 |
| 6 | The boiler is leaking a little. | water_heater | Patched; same boiler patched twice before this year | 400 |
| 3 | I lost my key. | locks | Landlord paid; by contract lost keys are tenant's job | 450 |
| 2 | The intercom doesn't work. | building | Whole-building problem, committee fixed | 0 |
| 6 | No electricity in half the apartment. (Saturday) | electrical | Landlord abroad, tenant brought electrician at weekend price | 1800 |
| 4 | There is mold on the bedroom wall. | mold_moisture | 5 messages over a week, painted, mold back in a month, water source never checked | 800 |
| 5 | The toilet keeps running. | plumbing | No reply for a day, tenant's plumber, landlord paid | 600 |

## API
- `GET /api/apartments` → `[{id, name, contract_notes, incident_count}]`
- `PUT /api/apartments/{id}/contract` JSON `{contract_notes}` → `{id, contract_notes}` (max 4000 characters)
- `GET /api/apartments/{id}/incidents` → last 20 incidents, newest first
- `POST /api/triage` JSON `{apartment_id, message, received_at, image_base64?, image_media_type?}`
  → `{incident_id, result}`. Uses the apartment's last 10 incidents and saves a new one.
  Errors: 400 if the message is empty or too long; 502 with a friendly text if Claude fails. Timeout 60s.

## Claude call (triage.py)
- `tool_choice` is `auto` with a strict tool, because `claude-sonnet-5-6` rejects forced tool use. It retries
  once if no valid result comes back. Effort is `low`; max_tokens is 8000 because thinking counts toward it.
- The tenant message, contract notes and history are JSON-quoted in the prompt, so pasted text cannot pose as
  another field. Keep it that way for any new user-supplied text.
- `self_fix.steps` and `stop_if` are English, for the landlord. `self_fix.tenant_text` has the same steps in the
  tenant's language, and the server appends it to `tenant_message` when `possible` is true.

Rules that must keep holding (wording is in prompts.py):
- Who pays: a contract clause that covers the problem comes first and is quoted in `who_pays_reason`; otherwise
  the default law rules. A broken shared system (intercom) is the building committee's.
- Self-fix: at most 3 safe steps without tools. Never for a gas smell, sparks, water from the ceiling, or tools
  on electricity or gas.
- Mold always counts as recurring.
- In an emergency, at night or on a weekend, `approve_up_to_ils` is at least `after_hours_high_ils`.

## Frontend (one page, mobile-first, English, `dir="ltr"`)
- Every element that shows AI or tenant text has `dir="auto"`, so Hebrew displays correctly.
- Form: apartment select, "Contract notes" link that opens an inline editor, message, example chips, photo.
- Result cards in order: urgency banner · Do this now · Try this first (only if possible) · Message to tenant
  (Copy, WhatsApp) · Who pays · Who to call · Fair price · Recurring problem (only if recurring) · If you can't be
  reached (Copy). Then "New incident" and the collapsed apartment history.
- Design tokens are CSS variables at the top of style.css. Tap targets are at least 44px. No framework.

## Checks
- `python -m pytest` after every change.
- `python evals/run_evals.py` after a prompt or schema change (about $0.40; `--only ID ...` runs selected cases).
- After a UI change, look at it at 375px and desktop width, with a Hebrew and an English message.
