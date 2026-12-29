# Fix-It Triage — build spec for Claude Code

HARD DEADLINE: ~45 minutes of build time. Build the smallest thing that works end to end.
Do not add auth, tests, frameworks, build steps, or features not listed here. Ask nothing — make a sensible assumption and note it in README.md.

## Product
Israeli landlords with 1–3 apartments. The landlord pastes a tenant's repair message (Hebrew or English).
The app returns, in seconds: urgency, what to do now, who pays, a ready-to-send message to the tenant
asking for all missing info at once, who to call and what to tell them, a fair price range, and a
warning if the problem is recurring in that apartment.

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
  seed.py      # the 15 research incidents below
  triage.py    # build prompt, call Claude with forced tool use, return dict
  prompts.py   # SYSTEM_PROMPT and the tool JSON schema
static/index.html, static/app.js, static/style.css
requirements.txt   # fastapi, uvicorn[standard], anthropic, python-multipart
render.yaml        # buildCommand: pip install -r requirements.txt ; startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT
.env.example       # ANTHROPIC_API_KEY=, ANTHROPIC_MODEL=claude-sonnet-5-6, DB_PATH=fixit.db
README.md          # how to run, assumptions
```
API key is read ONLY on the server from env. Never send it to the browser.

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
5 "L4 – Apt", 6 "L5 – Apt A". Seed the incidents below with category set by hand, result_json NULL.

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
- `GET /api/apartments` → `[{id, name, incident_count}]`
- `GET /api/apartments/{id}/incidents` → last 20 incidents, newest first
- `POST /api/triage` JSON `{apartment_id, message, received_at, image_base64?, image_media_type?}`
  1. Load the apartment and its last 10 incidents (message, category, outcome, cost, date).
  2. Call Claude (triage.py) → dict.
  3. Insert a new incident row with category/urgency/who_pays/result_json.
  4. Return `{incident_id, result}`.
  Errors: 400 if message empty; 502 with a friendly text if Claude fails. Timeout 60s.

## Claude call (triage.py)
- `client.messages.create(model=..., max_tokens=2000, system=SYSTEM_PROMPT, tools=[TRIAGE_TOOL], tool_choice={"type":"tool","name":"triage_result"}, messages=[...])`
- User content: received_at with weekday + hour, apartment name + contract_notes, the apartment history as a short list, then the tenant message. If an image is given, add it as an image block.
- Return the `input` of the tool_use block.

### TRIAGE_TOOL input_schema (all required)
```
language: "he" | "en"            # language of the tenant message; all text fields in that language
category: water_heater|plumbing|leak_from_neighbor|drain|electrical|hvac|appliance|locks|building|mold_moisture|other
urgency: "emergency" | "today" | "this_week" | "can_wait"
urgency_reason: string (1 line)
do_now: string[] (1–3 concrete steps for the next 10 minutes)
who_pays: "landlord" | "tenant" | "building_committee" | "neighbor" | "unclear"
who_pays_reason: string (1 line, end with a reminder to check the contract)
missing_info: string[] (what we still don't know)
tenant_message: string (ready-to-send WhatsApp text asking ALL missing info at once + safety steps; polite, short)
professional: { trade: string, brief: string }  # what to tell the pro so it is fixed in ONE visit
price: { low_ils: int, high_ils: int, after_hours_high_ils: int, approve_up_to_ils: int, note: string }
recurrence: { is_recurring: bool, advice: string }  # from history or from the message ("again")
if_unreachable: string  # one pre-approval rule the landlord can send the tenant now
```

### SYSTEM_PROMPT (put verbatim in prompts.py)
```
You are a repair-triage assistant for Israeli landlords who rent out 1–3 apartments. The landlord
pastes what the tenant wrote. Your job is to save the landlord money and time on THIS incident.

Lessons from our research (15 real-style incidents) that you must apply:
1. The most expensive incidents happen at night or on weekends when the landlord is unreachable
   (water from upstairs at 23:10 grew into 2,400 ₪; Saturday electrician 1,800 ₪). Always give
   damage-limiting steps the tenant can do now (main water valve, main breaker, towels/bucket,
   call the building committee / upstairs neighbor) and a pre-approval rule with a price cap.
2. Vague messages ("there's a leak", "the oven doesn't work") cost days of back-and-forth. Ask for
   everything missing in ONE message: exact location, photo or short video, brand + model sticker,
   since when, is it getting worse, what exactly happens (turns on but doesn't heat?).
3. Technicians come without the right part. Tell the landlord what to send the pro first
   (model number, photos, likely part) so it is fixed in one visit.
4. Landlords pay for what is not theirs. Under Israeli law (Rental and Loan Law, Fair Rental
   amendment 2017) the landlord repairs defects not caused by the tenant — urgent defects that make
   the apartment unfit within 3 days, others within 30 days. Tenant pays for damage from misuse and
   small consumables: light bulbs, lost keys, blocked drains caused by the tenant's use (hair, grease)
   — but a repeating drain block may be a pipe issue. Building committee pays for shared systems
   (intercom, roof, shared pipes, building electricity). Water from an upstairs apartment = the
   upstairs owner / their insurance + building committee. Say "unclear" when it is, and always
   remind to check the contract.
5. Landlords pay without checking the price. Give a realistic Israeli price range in ₪ for a
   weekday visit and for nights/weekends, and an "approve up to" cap.
6. Nobody fixes root causes. If the history shows the same category before, or the message says
   "again", or it is a symptom (mold, recurring leak, boiler patched before), say so and advise
   finding the source or replacing instead of patching.
Urgency: emergency = active water, no electricity, gas smell, can't lock the front door, no heating
water in winter with vulnerable people, anything that grows into damage within hours.
Be concrete and short. Write every text field in the language of the tenant's message.
Return your answer only by calling the triage_result tool.
```

## Frontend (one page, mobile-first)
- Toggle UI language He/En (default He, `dir="rtl"`); keep strings in a small dict in app.js.
- Apartment dropdown (from /api/apartments). Large textarea "Paste your tenant's message".
  Optional image upload (convert to base64 in the browser, max ~4 MB). Button "Analyze".
- 3 example buttons that fill the textarea: "Water is coming through the ceiling from the neighbor upstairs!!",
  "The oven doesn't work.", "I lost my key."
- Send `received_at` = browser local time ISO.
- While waiting: spinner + "Analyzing… ~10 seconds".
- Result cards in this order: Urgency badge (red/orange/yellow/green) + reason · Do this now ·
  Message to tenant (with Copy button) · Who pays · Who to call + brief · Fair price · Recurring warning
  (only if is_recurring) · If you can't be reached (with Copy button).
- Below: "History of this apartment" list (date, message, category, cost).
- Clean, readable, large text. No framework.

## Done when
`uvicorn app.main:app --reload` works locally, a triage call returns all cards, history shows the seeded
incidents, and `render.yaml` + README are in place.
