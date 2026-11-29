import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GET as getFeed } from "@/app/api/feed/route";
import { GET as getMatches } from "@/app/api/matches/route";
import { POST as reset } from "@/app/api/reset/route";
import { POST as postSwipe } from "@/app/api/swipe/route";
import { SEED_PROFILES } from "@/lib/seed";

const liker = SEED_PROFILES.find((p) => p.likesUser)!;
const nonLiker = SEED_PROFILES.find((p) => !p.likesUser)!;

let dir: string;

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "coy-"));
  process.env.COY_DB_PATH = path.join(dir, "db.json");
});

afterEach(async () => {
  delete process.env.COY_DB_PATH;
  await fs.rm(dir, { recursive: true, force: true });
});

function swipe(body: unknown) {
  return postSwipe(
    new Request("http://test/api/swipe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

async function feedIds(): Promise<string[]> {
  const res = await getFeed();
  return (await res.json()).profiles.map((p: { id: string }) => p.id);
}

describe("GET /feed", () => {
  it("returns all seeded profiles with no private fields and no caching", async () => {
    const res = await getFeed();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const text = await res.text();
    expect(JSON.parse(text).profiles).toHaveLength(SEED_PROFILES.length);
    expect(text).not.toContain("likesUser");
    expect(text).not.toContain("inboundLikes");
  });
});

describe("POST /swipe", () => {
  it("records a like that creates a match", async () => {
    const res = await swipe({ profileId: liker.id, action: "like" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.matched).toBe(true);
    expect(body.match.profile.id).toBe(liker.id);
    expect(body.match.profile).not.toHaveProperty("likesUser");
  });

  it("returns byte-identical responses for a one-sided like and a pass on an admirer", async () => {
    const a = await (await swipe({ profileId: nonLiker.id, action: "like" })).text();
    const b = await (await swipe({ profileId: liker.id, action: "pass" })).text();
    expect(a).toBe('{"matched":false}');
    expect(b).toBe(a);
  });

  it("returns 409 on a repeat swipe", async () => {
    await swipe({ profileId: nonLiker.id, action: "pass" });
    const res = await swipe({ profileId: nonLiker.id, action: "like" });
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("ALREADY_SWIPED");
  });

  it.each([
    ["not json", 400],
    [{}, 400],
    [null, 400],
    [{ profileId: nonLiker.id, action: "superlike" }, 400],
    [{ profileId: "missing", action: "like" }, 404],
  ])("rejects %j with %i and changes nothing", async (body, status) => {
    const res = await swipe(body);
    expect(res.status).toBe(status);
    expect(await feedIds()).toHaveLength(SEED_PROFILES.length);
  });
});

describe("GET /matches", () => {
  it("lists only mutual matches", async () => {
    await swipe({ profileId: liker.id, action: "like" });
    await swipe({ profileId: nonLiker.id, action: "like" });
    const { matches } = await (await getMatches()).json();
    expect(matches.map((m: { profile: { id: string } }) => m.profile.id)).toEqual([liker.id]);
  });
});

describe("persistence", () => {
  it("writes swipes and matches to disk so they survive a reload", async () => {
    await swipe({ profileId: liker.id, action: "like" });
    await swipe({ profileId: nonLiker.id, action: "pass" });

    const saved = JSON.parse(await fs.readFile(process.env.COY_DB_PATH!, "utf8"));
    expect(Object.keys(saved.swipes).sort()).toEqual([liker.id, nonLiker.id].sort());
    expect(saved.matches).toHaveLength(1);

    const ids = await feedIds();
    expect(ids).not.toContain(liker.id);
    expect(ids).not.toContain(nonLiker.id);
  });

  it("does not lose writes under concurrent swipes", async () => {
    const results = await Promise.all(
      SEED_PROFILES.map((p) => swipe({ profileId: p.id, action: "like" })),
    );
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(await feedIds()).toEqual([]);
    const { matches } = await (await getMatches()).json();
    expect(matches).toHaveLength(SEED_PROFILES.filter((p) => p.likesUser).length);
  });

  it("allows exactly one of two racing swipes on the same profile", async () => {
    const [a, b] = await Promise.all([
      swipe({ profileId: liker.id, action: "like" }),
      swipe({ profileId: liker.id, action: "like" }),
    ]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const { matches } = await (await getMatches()).json();
    expect(matches).toHaveLength(1);
  });

  it("reset restores the seed", async () => {
    await swipe({ profileId: liker.id, action: "like" });
    await reset();
    expect(await feedIds()).toHaveLength(SEED_PROFILES.length);
    expect((await (await getMatches()).json()).matches).toEqual([]);
  });
});
