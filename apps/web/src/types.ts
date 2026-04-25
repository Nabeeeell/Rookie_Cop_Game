export type SessionStartResponse = {
  run_id: string;
  seed: number;
  content_version: string;
  started_at: string;
};

export type SessionEventPayload = {
  run_id: string;
  event_type: "move" | "talk" | "arrest" | "ability" | "custom";
  payload: Record<string, string | number | boolean | null>;
};

export type SessionEndPayload = {
  run_id: string;
  score: number;
  rank_reached: string;
  won: boolean;
};

export type LeaderboardRow = {
  run_id: string;
  score: number;
  rank_reached: string;
  won: boolean;
  ended_at: string;
};
