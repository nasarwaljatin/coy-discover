import { getFeed } from "@/lib/discover";
import { json } from "@/lib/http";
import { SEED_PROFILES } from "@/lib/seed";
import { readState } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /feed — profiles the user has not swiped on yet. */
export async function GET() {
  const state = await readState();
  return json({ profiles: getFeed(SEED_PROFILES, state) });
}
