import { getMatches } from "@/lib/discover";
import { json } from "@/lib/http";
import { SEED_PROFILES } from "@/lib/seed";
import { readState } from "@/lib/store";

export const dynamic = "force-dynamic";

/** GET /matches — the user's mutual matches, newest first. */
export async function GET() {
  const state = await readState();
  return json({ matches: getMatches(SEED_PROFILES, state) });
}
