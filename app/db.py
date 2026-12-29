import os
import sqlite3
from contextlib import contextmanager

from .seed import APARTMENTS, INCIDENTS

SCHEMA = """
CREATE TABLE IF NOT EXISTS apartments (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, contract_notes TEXT DEFAULT ''
);
CREATE TABLE IF NOT EXISTS incidents (
  id INTEGER PRIMARY KEY,
  apartment_id INTEGER NOT NULL REFERENCES apartments(id),
  tenant_message TEXT NOT NULL,
  received_at TEXT NOT NULL,
  category TEXT, urgency TEXT, who_pays TEXT,
  result_json TEXT,
  outcome TEXT DEFAULT '',
  cost_ils INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
"""


@contextmanager
def get_conn():
    """Open a connection, commit on success, always close."""
    conn = sqlite3.connect(os.getenv("DB_PATH") or "fixit.db")
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        with conn:
            yield conn
    finally:
        conn.close()


def init_db():
    with get_conn() as conn:
        conn.executescript(SCHEMA)
        if conn.execute("SELECT COUNT(*) FROM apartments").fetchone()[0] == 0:
            conn.executemany("INSERT INTO apartments (id, name, contract_notes) VALUES (?, ?, ?)", APARTMENTS)
            conn.executemany(
                "INSERT INTO incidents (apartment_id, received_at, tenant_message, category, outcome, cost_ils)"
                " VALUES (?, ?, ?, ?, ?, ?)",
                INCIDENTS,
            )
