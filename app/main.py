import base64
import binascii
import json
import logging
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv  # installed by uvicorn[standard]
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .db import get_conn, init_db
from .triage import run_triage

load_dotenv()

STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
IMAGE_TYPES = {"image/jpeg", "image/png", "image/gif", "image/webp"}
MAX_CONTRACT_CHARS = 4000
MAX_MESSAGE_CHARS = 4000  # also the textarea maxlength; keeps the cost of each call bounded
MAX_IMAGE_BASE64 = 5 * 1024 * 1024  # about 3.7 MB of image

log = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(_app):
    init_db()
    yield


app = FastAPI(title="Fix-It Triage", lifespan=lifespan)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class TriageRequest(BaseModel):
    apartment_id: int
    message: str = ""
    received_at: datetime
    image_base64: str | None = None
    image_media_type: str | None = None


class ContractUpdate(BaseModel):
    contract_notes: str


def parse_image(req: TriageRequest):
    if not req.image_base64:
        return None
    if req.image_media_type not in IMAGE_TYPES:
        raise HTTPException(400, "The image must be JPEG, PNG, GIF or WebP.")
    if len(req.image_base64) > MAX_IMAGE_BASE64:
        raise HTTPException(400, "The image is too large (max 3.7 MB).")
    try:
        base64.b64decode(req.image_base64, validate=True)
    except binascii.Error:
        raise HTTPException(400, "The image could not be read.")
    return {"media_type": req.image_media_type, "data": req.image_base64}


def load_apartment(conn, apartment_id: int):
    row = conn.execute("SELECT * FROM apartments WHERE id = ?", (apartment_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "Apartment not found.")
    return row


def load_incidents(conn, apartment_id: int, limit: int):
    rows = conn.execute(
        "SELECT * FROM incidents WHERE apartment_id = ? ORDER BY received_at DESC, id DESC LIMIT ?",
        (apartment_id, limit),
    )
    return [dict(row) for row in rows]


@app.get("/")
def index():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/apartments")
def list_apartments():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT a.id, a.name, a.contract_notes, COUNT(i.id) AS incident_count FROM apartments a"
            " LEFT JOIN incidents i ON i.apartment_id = a.id GROUP BY a.id ORDER BY a.id"
        )
        return [dict(row) for row in rows]


@app.get("/api/apartments/{apartment_id}/incidents")
def list_incidents(apartment_id: int):
    with get_conn() as conn:
        load_apartment(conn, apartment_id)
        return load_incidents(conn, apartment_id, 20)


@app.put("/api/apartments/{apartment_id}/contract")
def update_contract(apartment_id: int, update: ContractUpdate):
    notes = update.contract_notes.strip()
    if len(notes) > MAX_CONTRACT_CHARS:
        raise HTTPException(400, f"The contract notes are too long (max {MAX_CONTRACT_CHARS} characters).")
    with get_conn() as conn:
        load_apartment(conn, apartment_id)
        conn.execute("UPDATE apartments SET contract_notes = ? WHERE id = ?", (notes, apartment_id))
    return {"id": apartment_id, "contract_notes": notes}


@app.post("/api/triage")
def triage(req: TriageRequest):
    message = req.message.strip()
    if not message:
        raise HTTPException(400, "Please paste the tenant's message first.")
    if len(message) > MAX_MESSAGE_CHARS:
        raise HTTPException(400, f"The message is too long (max {MAX_MESSAGE_CHARS} characters).")
    image = parse_image(req)
    # The browser sends Israel wall-clock time; drop any offset so rows sort consistently.
    received_at = req.received_at.replace(tzinfo=None, microsecond=0)

    with get_conn() as conn:
        apartment = load_apartment(conn, req.apartment_id)
        history = load_incidents(conn, req.apartment_id, 10)

    try:
        result = run_triage(apartment, history, message, received_at, image)
    except Exception:
        # Whatever went wrong with Claude (key, network, refusal), the user gets one friendly answer.
        log.exception("Triage failed")
        raise HTTPException(502, "We couldn't analyze the message right now. Please try again in a minute.")

    with get_conn() as conn:
        cursor = conn.execute(
            "INSERT INTO incidents (apartment_id, tenant_message, received_at, category, urgency, who_pays, result_json)"
            " VALUES (?, ?, ?, ?, ?, ?, ?)",
            (req.apartment_id, message, received_at.isoformat(), result["category"], result["urgency"],
             result["who_pays"], json.dumps(result, ensure_ascii=False)),
        )
        incident_id = cursor.lastrowid
    return {"incident_id": incident_id, "result": result}
