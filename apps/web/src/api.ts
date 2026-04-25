import {
  LeaderboardRow,
  SessionEndPayload,
  SessionEventPayload,
  SessionStartResponse
} from "./types";

const API_BASE = process.env.REACT_APP_API_URL ?? "http://127.0.0.1:8000";

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(detail || `Request failed with ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function startSession(userId: string): Promise<SessionStartResponse> {
  const res = await fetch(`${API_BASE}/session/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: userId })
  });
  return handleJson<SessionStartResponse>(res);
}

export async function sendEvent(payload: SessionEventPayload): Promise<{ ok: true }> {
  const res = await fetch(`${API_BASE}/session/event`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return handleJson<{ ok: true }>(res);
}

export async function endSession(payload: SessionEndPayload): Promise<{ ok: true }> {
  const res = await fetch(`${API_BASE}/session/end`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  return handleJson<{ ok: true }>(res);
}

export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  const res = await fetch(`${API_BASE}/leaderboard?limit=10`);
  return handleJson<LeaderboardRow[]>(res);
}
