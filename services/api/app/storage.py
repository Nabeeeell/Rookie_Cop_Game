from __future__ import annotations

import json
import threading
from pathlib import Path
from typing import Any

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
STORE_PATH = DATA_DIR / "store.json"
LOCK = threading.Lock()


def _default_store() -> dict[str, Any]:
    return {
        "sessions": {},
        "leaderboard": [],
        "profiles": {},
        "meta": {"content_version": "v1"},
    }


def load_store() -> dict[str, Any]:
    with LOCK:
        if not STORE_PATH.exists():
            DATA_DIR.mkdir(parents=True, exist_ok=True)
            data = _default_store()
            STORE_PATH.write_text(json.dumps(data, indent=2), encoding="utf-8")
            return data
        return json.loads(STORE_PATH.read_text(encoding="utf-8"))


def save_store(data: dict[str, Any]) -> None:
    with LOCK:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        STORE_PATH.write_text(json.dumps(data, indent=2), encoding="utf-8")
