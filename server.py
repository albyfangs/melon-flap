#!/usr/bin/env python3
"""
Melon Flap: Cloud Hop — Production Static + SQLite Leaderboard Server (v3.0)
Zero external dependencies (Python 3 standard library + built-in sqlite3).

Persists EVERY player's game run and result-page stats into `data/melon_flap.db`
(SQLite WAL mode) and serves:
  - Static web game files (index.html, css/, js/, assets/, manifest.json)
  - GET   /api/health          -> Database status & total saved runs
  - GET   /api/leaderboard     -> Top 100 ranked runs + total saved run count
  - POST  /api/leaderboard     -> Save a completed run & return exact global rank + Top 100
  - PATCH /api/leaderboard/:id -> Update player's game username (requires run editToken)
  - GET   /api/runs/:id        -> Retrieve a single preserved run record by ID
"""

import argparse
import datetime
import json
import os
import re
import secrets
import sqlite3
import threading
import time
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = ROOT_DIR / "data" / "melon_flap.db"
MAX_LEVELS = 288
TOP_LIMIT = 100
MAX_BODY_BYTES = 16384

USERNAME_RE = re.compile(r"[^A-Z0-9_\- ]")
UID_RE = re.compile(r"^[A-Za-z0-9_\-]{4,64}$")
ALLOWED_DEVICES = {"mobile", "tablet", "desktop"}

# Lightweight in-memory rate limit per IP (seconds between POST writes)
RATE_LIMIT_SECONDS = 1.0
_rate_lock = threading.Lock()
_last_write_by_ip = {}


def sanitize_username(raw: str) -> str:
    clean = USERNAME_RE.sub("", str(raw or "").upper()).strip()[:14]
    return clean or "MELON_PRO"


def clamp_int(val, lo: int, hi: int, default: int = 0) -> int:
    try:
        n = int(val)
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, n))


def utc_now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")


class ScoreDatabase:
    def __init__(self, db_path: Path):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=10.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
        return conn

    def _init_schema(self) -> None:
        with self._lock, self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS melon_flap_runs (
                    run_uid      TEXT PRIMARY KEY,
                    edit_token   TEXT NOT NULL,
                    player_name  TEXT NOT NULL DEFAULT 'MELON_PRO',
                    score        INTEGER NOT NULL DEFAULT 0,
                    level        INTEGER NOT NULL DEFAULT 1,
                    gates        INTEGER NOT NULL DEFAULT 0,
                    stars        INTEGER NOT NULL DEFAULT 0,
                    best_streak  INTEGER NOT NULL DEFAULT 0,
                    perfects     INTEGER NOT NULL DEFAULT 0,
                    victory      INTEGER NOT NULL DEFAULT 0,
                    device_type  TEXT NOT NULL DEFAULT 'desktop',
                    created_at   TEXT NOT NULL,
                    updated_at   TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_melon_flap_rank
                    ON melon_flap_runs (score DESC, level DESC, gates DESC, created_at ASC);
                """
            )

    @staticmethod
    def _row_to_public_dict(row: sqlite3.Row) -> dict:
        return {
            "id": row["run_uid"],
            "name": row["player_name"],
            "score": int(row["score"]),
            "level": int(row["level"]),
            "gates": int(row["gates"]),
            "stars": int(row["stars"]),
            "bestStreak": int(row["best_streak"]),
            "perfects": int(row["perfects"]),
            "victory": bool(row["victory"]),
            "deviceType": row["device_type"],
            "createdAt": row["created_at"],
        }

    def get_leaderboard(self, limit: int = TOP_LIMIT) -> dict:
        safe_limit = clamp_int(limit, 1, TOP_LIMIT, TOP_LIMIT)
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                """
                SELECT run_uid, player_name, score, level, gates, stars,
                       best_streak, perfects, victory, device_type, created_at
                FROM melon_flap_runs
                ORDER BY score DESC, level DESC, gates DESC, created_at ASC
                LIMIT ?
                """,
                (safe_limit,),
            ).fetchall()
            total = conn.execute("SELECT COUNT(*) AS cnt FROM melon_flap_runs").fetchone()["cnt"]
        return {
            "entries": [self._row_to_public_dict(r) for r in rows],
            "totalRuns": int(total),
            "storageMode": "sqlite-db",
        }

    def get_run(self, run_uid: str):
        if not UID_RE.match(run_uid or ""):
            return None
        with self._lock, self._connect() as conn:
            row = conn.execute(
                """
                SELECT run_uid, player_name, score, level, gates, stars,
                       best_streak, perfects, victory, device_type, created_at
                FROM melon_flap_runs
                WHERE run_uid = ?
                """,
                (run_uid,),
            ).fetchone()
            if not row:
                return None
            rank = self._compute_rank_unlocked(conn, row)
            total = conn.execute("SELECT COUNT(*) AS cnt FROM melon_flap_runs").fetchone()["cnt"]
        return {
            "entry": self._row_to_public_dict(row),
            "rank": rank,
            "totalRuns": int(total),
        }

    def _compute_rank_unlocked(self, conn: sqlite3.Connection, row: sqlite3.Row) -> int:
        ahead = conn.execute(
            """
            SELECT COUNT(*) AS cnt
            FROM melon_flap_runs
            WHERE score > ?
               OR (score = ? AND level > ?)
               OR (score = ? AND level = ? AND gates > ?)
               OR (score = ? AND level = ? AND gates = ? AND created_at < ?)
            """,
            (
                row["score"],
                row["score"], row["level"],
                row["score"], row["level"], row["gates"],
                row["score"], row["level"], row["gates"], row["created_at"],
            ),
        ).fetchone()["cnt"]
        return int(ahead) + 1

    def insert_run(self, payload: dict) -> dict:
        raw_uid = str(payload.get("id") or "").strip()
        run_uid = raw_uid if UID_RE.match(raw_uid) else f"run_{int(time.time() * 1000)}_{secrets.token_hex(4)}"
        edit_token = secrets.token_hex(16)
        player_name = sanitize_username(payload.get("name", "MELON_PRO"))
        score = clamp_int(payload.get("score"), 0, 99999999, 0)
        level = clamp_int(payload.get("level"), 1, MAX_LEVELS, 1)
        gates = clamp_int(payload.get("gates"), 0, 50000, 0)
        stars = clamp_int(payload.get("stars"), 0, 50000, 0)
        best_streak = clamp_int(payload.get("bestStreak"), 0, 50000, 0)
        perfects = clamp_int(payload.get("perfects"), 0, 50000, 0)
        victory = 1 if payload.get("victory") else 0
        device_raw = str(payload.get("deviceType") or "desktop").lower()
        device_type = device_raw if device_raw in ALLOWED_DEVICES else "desktop"
        now_iso = utc_now_iso()

        with self._lock, self._connect() as conn:
            # Ensure unique run_uid even if client retried an ID
            exists = conn.execute("SELECT 1 FROM melon_flap_runs WHERE run_uid = ?", (run_uid,)).fetchone()
            if exists:
                run_uid = f"run_{int(time.time() * 1000)}_{secrets.token_hex(4)}"

            conn.execute(
                """
                INSERT INTO melon_flap_runs (
                    run_uid, edit_token, player_name, score, level, gates, stars,
                    best_streak, perfects, victory, device_type, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    run_uid, edit_token, player_name, score, level, gates, stars,
                    best_streak, perfects, victory, device_type, now_iso, now_iso,
                ),
            )
            row = conn.execute(
                """
                SELECT run_uid, player_name, score, level, gates, stars,
                       best_streak, perfects, victory, device_type, created_at
                FROM melon_flap_runs WHERE run_uid = ?
                """,
                (run_uid,),
            ).fetchone()
            rank = self._compute_rank_unlocked(conn, row)
            top_rows = conn.execute(
                """
                SELECT run_uid, player_name, score, level, gates, stars,
                       best_streak, perfects, victory, device_type, created_at
                FROM melon_flap_runs
                ORDER BY score DESC, level DESC, gates DESC, created_at ASC
                LIMIT ?
                """,
                (TOP_LIMIT,),
            ).fetchall()
            total = conn.execute("SELECT COUNT(*) AS cnt FROM melon_flap_runs").fetchone()["cnt"]

        return {
            "entry": self._row_to_public_dict(row),
            "editToken": edit_token,
            "rank": rank,
            "totalRuns": int(total),
            "entries": [self._row_to_public_dict(r) for r in top_rows],
            "storageMode": "sqlite-db",
        }

    def update_username(self, run_uid: str, edit_token: str, new_name: str):
        if not UID_RE.match(run_uid or "") or not edit_token:
            return None
        clean_name = sanitize_username(new_name)
        now_iso = utc_now_iso()

        with self._lock, self._connect() as conn:
            row = conn.execute(
                "SELECT edit_token FROM melon_flap_runs WHERE run_uid = ?",
                (run_uid,),
            ).fetchone()
            if not row or not secrets.compare_digest(row["edit_token"], str(edit_token)):
                return False

            conn.execute(
                "UPDATE melon_flap_runs SET player_name = ?, updated_at = ? WHERE run_uid = ?",
                (clean_name, now_iso, run_uid),
            )
            top_rows = conn.execute(
                """
                SELECT run_uid, player_name, score, level, gates, stars,
                       best_streak, perfects, victory, device_type, created_at
                FROM melon_flap_runs
                ORDER BY score DESC, level DESC, gates DESC, created_at ASC
                LIMIT ?
                """,
                (TOP_LIMIT,),
            ).fetchall()
            total = conn.execute("SELECT COUNT(*) AS cnt FROM melon_flap_runs").fetchone()["cnt"]

        return {
            "name": clean_name,
            "totalRuns": int(total),
            "entries": [self._row_to_public_dict(r) for r in top_rows],
            "storageMode": "sqlite-db",
        }


def make_handler(db: ScoreDatabase, static_dir: Path):
    class MelonFlapHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(static_dir), **kwargs)

        def log_message(self, format_str, *args):
            # Concise server log
            super().log_message(format_str, *args)

        def _send_json(self, status: int, data: dict) -> None:
            raw = json.dumps(data).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(raw)

        def _read_json_body(self):
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                return None, "Invalid Content-Length"
            if length <= 0 or length > MAX_BODY_BYTES:
                return None, "Payload size out of bounds"
            raw = self.rfile.read(length)
            try:
                parsed = json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                return None, "Invalid JSON body"
            if not isinstance(parsed, dict):
                return None, "JSON payload must be an object"
            return parsed, None

        def _check_rate_limit(self) -> bool:
            ip = self.client_address[0] if self.client_address else "unknown"
            now = time.monotonic()
            with _rate_lock:
                prev = _last_write_by_ip.get(ip, 0.0)
                if now - prev < RATE_LIMIT_SECONDS:
                    return False
                _last_write_by_ip[ip] = now
            return True

        def do_GET(self):
            parsed = urlparse(self.path)
            path = parsed.path

            if path == "/api/health":
                board = db.get_leaderboard(1)
                self._send_json(
                    HTTPStatus.OK,
                    {"status": "ok", "storageMode": "sqlite-db", "totalRuns": board["totalRuns"]},
                )
                return

            if path == "/api/leaderboard":
                self._send_json(HTTPStatus.OK, db.get_leaderboard(TOP_LIMIT))
                return

            if path.startswith("/api/runs/"):
                run_uid = path[len("/api/runs/"):].strip("/")
                found = db.get_run(run_uid)
                if not found:
                    self._send_json(HTTPStatus.NOT_FOUND, {"error": "Run not found"})
                    return
                self._send_json(HTTPStatus.OK, found)
                return

            # Protect database & server source files from static download
            blocked_prefixes = ("/data/", "/scripts/", "/database/", "/wordpress/", "/server.py", "/.git")
            if any(path.startswith(pref) for pref in blocked_prefixes):
                self.send_error(HTTPStatus.FORBIDDEN, "Access denied")
                return

            super().do_GET()

        def do_POST(self):
            parsed = urlparse(self.path)
            if parsed.path != "/api/leaderboard":
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Unknown endpoint"})
                return

            if not self._check_rate_limit():
                self._send_json(HTTPStatus.TOO_MANY_REQUESTS, {"error": "Too many submissions; please wait briefly"})
                return

            body, err = self._read_json_body()
            if err:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": err})
                return

            result = db.insert_run(body)
            self._send_json(HTTPStatus.CREATED, result)

        def do_PATCH(self):
            parsed = urlparse(self.path)
            if not parsed.path.startswith("/api/leaderboard/"):
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Unknown endpoint"})
                return

            run_uid = parsed.path[len("/api/leaderboard/"):].strip("/")
            body, err = self._read_json_body()
            if err:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": err})
                return

            res = db.update_username(run_uid, body.get("editToken", ""), body.get("name", ""))
            if res is None:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Invalid run ID or token"})
                return
            if res is False:
                self._send_json(HTTPStatus.FORBIDDEN, {"error": "Unauthorized edit token"})
                return

            self._send_json(HTTPStatus.OK, res)

    return MelonFlapHandler


def main():
    parser = argparse.ArgumentParser(description="Melon Flap: Cloud Hop Server with SQLite Leaderboard DB")
    parser.add_argument("--host", default="127.0.0.1", help="Bind host (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8765, help="Bind port (default: 8765)")
    parser.add_argument("--db", default=str(DEFAULT_DB_PATH), help="SQLite database path")
    args = parser.parse_args()

    db = ScoreDatabase(Path(args.db))
    handler_cls = make_handler(db, ROOT_DIR)
    httpd = ThreadingHTTPServer((args.host, args.port), handler_cls)
    print(f"Melon Flap Server listening on http://{args.host}:{args.port}/ (SQLite DB: {args.db})")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Melon Flap Server...")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
