import { applySwipe, SwipeError } from "@/lib/discover";
import { error, json } from "@/lib/http";
import { SEED_PROFILES } from "@/lib/seed";
import { updateState } from "@/lib/store";

export const dynamic = "force-dynamic";

/**
 * POST /swipe — body { profileId, action: "like" | "pass" }.
 * Returns { matched: false } or { matched: true, match }.
 */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return error(400, "INVALID_INPUT", "Body must be JSON");
  }
  const { profileId, action } = (body ?? {}) as Record<string, unknown>;

  try {
    const result = await updateState((s) => applySwipe(SEED_PROFILES, s, profileId, action));
    return json(result);
  } catch (err) {
    if (err instanceof SwipeError) return error(err.status, err.code, err.message);
    throw err;
  }
}
