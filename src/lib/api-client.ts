import type { Match, Profile, SwipeAction, SwipeResult } from "./types";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = body?.error ?? {};
    throw new ApiError(res.status, e.code ?? "UNKNOWN", e.message ?? res.statusText);
  }
  return body as T;
}

export const api = {
  feed: () => request<{ profiles: Profile[] }>("/api/feed").then((r) => r.profiles),
  matches: () => request<{ matches: Match[] }>("/api/matches").then((r) => r.matches),
  swipe: (profileId: string, action: SwipeAction) =>
    request<SwipeResult>("/api/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId, action }),
    }),
  reset: () => request<{ ok: true }>("/api/reset", { method: "POST" }),
};
