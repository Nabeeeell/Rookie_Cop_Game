from __future__ import annotations

import random
import uuid
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .storage import load_store, save_store

app = FastAPI(title="Rookie Cop API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class StartSessionRequest(BaseModel):
    user_id: str = Field(min_length=1)


class StartSessionResponse(BaseModel):
    run_id: str
    seed: int
    content_version: str
    started_at: str


class SessionEventRequest(BaseModel):
    run_id: str
    event_type: Literal["move", "talk", "arrest", "ability", "custom"]
    payload: dict[str, Any]


class EndSessionRequest(BaseModel):
    run_id: str
    score: int
    rank_reached: str
    won: bool


class LeaderboardRow(BaseModel):
    run_id: str
    score: int
    rank_reached: str
    won: bool
    ended_at: str


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/session/start", response_model=StartSessionResponse)
def session_start(req: StartSessionRequest) -> StartSessionResponse:
    store = load_store()
    run_id = str(uuid.uuid4())
    seed = random.randint(1000, 999_999_999)
    started_at = now_iso()

    store["sessions"][run_id] = {
        "run_id": run_id,
        "user_id": req.user_id,
        "seed": seed,
        "started_at": started_at,
        "ended_at": None,
        "score": None,
        "rank_reached": None,
        "won": False,
        "events": [],
    }
    save_store(store)

    return StartSessionResponse(
        run_id=run_id,
        seed=seed,
        content_version=store["meta"]["content_version"],
        started_at=started_at,
    )


@app.post("/session/event")
def session_event(req: SessionEventRequest) -> dict[str, bool]:
    store = load_store()
    run = store["sessions"].get(req.run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    run["events"].append(
        {
            "ts": now_iso(),
            "event_type": req.event_type,
            "payload": req.payload,
        }
    )
    save_store(store)
    return {"ok": True}


@app.post("/session/end")
def session_end(req: EndSessionRequest) -> dict[str, bool]:
    store = load_store()
    run = store["sessions"].get(req.run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    ended_at = now_iso()
    run["ended_at"] = ended_at
    run["score"] = req.score
    run["rank_reached"] = req.rank_reached
    run["won"] = req.won

    store["leaderboard"].append(
        {
            "run_id": req.run_id,
            "score": req.score,
            "rank_reached": req.rank_reached,
            "won": req.won,
            "ended_at": ended_at,
        }
    )
    store["leaderboard"] = sorted(
        store["leaderboard"], key=lambda row: int(row["score"]), reverse=True
    )[:200]

    save_store(store)
    return {"ok": True}


@app.get("/leaderboard", response_model=list[LeaderboardRow])
def leaderboard(limit: int = Query(default=10, ge=1, le=100)) -> list[LeaderboardRow]:
    store = load_store()
    return [LeaderboardRow(**row) for row in store["leaderboard"][:limit]]


@app.put("/profile/settings/{user_id}")
def profile_settings(user_id: str, settings: dict[str, Any]) -> dict[str, bool]:
    store = load_store()
    store["profiles"][user_id] = settings
    save_store(store)
    return {"ok": True}
