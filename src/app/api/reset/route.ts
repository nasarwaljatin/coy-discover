import { json } from "@/lib/http";
import { resetState } from "@/lib/store";

export const dynamic = "force-dynamic";

/** POST /api/reset — demo helper: clears swipes and matches back to the seed. */
export async function POST() {
  await resetState();
  return json({ ok: true });
}
