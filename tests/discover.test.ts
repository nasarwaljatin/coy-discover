import { describe, expect, it } from "vitest";
import {
  applySwipe,
  createInitialState,
  getFeed,
  getMatches,
  SwipeError,
  toPublicProfile,
} from "@/lib/discover";
import { SEED_PROFILES } from "@/lib/seed";
import type { DbState, SeedProfile } from "@/lib/types";

const PUBLIC_KEYS = ["age", "bio", "id", "interests", "location", "name", "photo"];

const liker = SEED_PROFILES.find((p) => p.likesUser)!;
const nonLiker = SEED_PROFILES.find((p) => !p.likesUser)!;

function swipe(state: DbState, id: unknown, action: unknown, at = "2026-01-01T00:00:00.000Z") {
  return applySwipe(SEED_PROFILES, state, id, action, new Date(at));
}

describe("seed data", () => {
  it("has at least 30 complete profiles with unique ids", () => {
    expect(SEED_PROFILES.length).toBeGreaterThanOrEqual(30);
    expect(new Set(SEED_PROFILES.map((p) => p.id)).size).toBe(SEED_PROFILES.length);
    for (const p of SEED_PROFILES) {
      expect(p.name).toBeTruthy();
      expect(p.age).toBeGreaterThanOrEqual(18);
      expect(p.photo).toMatch(/^https:\/\//);
      expect(p.bio).toBeTruthy();
      expect(p.location).toBeTruthy();
      expect(p.interests.length).toBeGreaterThan(0);
    }
  });

  it("includes some profiles that already liked the user", () => {
    expect(SEED_PROFILES.filter((p) => p.likesUser).length).toBeGreaterThanOrEqual(3);
  });
});

describe("toPublicProfile", () => {
  it("strips private fields, including ones added later", () => {
    const p = { ...liker, secret: "x" } as SeedProfile & { secret: string };
    expect(Object.keys(toPublicProfile(p)).sort()).toEqual(PUBLIC_KEYS);
  });
});

describe("getFeed", () => {
  it("returns every profile initially, with only public fields", () => {
    const feed = getFeed(SEED_PROFILES, createInitialState(SEED_PROFILES));
    expect(feed).toHaveLength(SEED_PROFILES.length);
    for (const p of feed) expect(Object.keys(p).sort()).toEqual(PUBLIC_KEYS);
    expect(JSON.stringify(feed)).not.toContain("likesUser");
  });

  it("never returns a profile that was swiped, whether liked or passed", () => {
    let s = createInitialState(SEED_PROFILES);
    s = swipe(s, liker.id, "pass").state;
    s = swipe(s, nonLiker.id, "like").state;
    const ids = getFeed(SEED_PROFILES, s).map((p) => p.id);
    expect(ids).not.toContain(liker.id);
    expect(ids).not.toContain(nonLiker.id);
    expect(ids).toHaveLength(SEED_PROFILES.length - 2);
  });

  it("is empty after every profile is swiped", () => {
    let s = createInitialState(SEED_PROFILES);
    for (const p of SEED_PROFILES) s = swipe(s, p.id, "pass").state;
    expect(getFeed(SEED_PROFILES, s)).toEqual([]);
  });
});

describe("applySwipe", () => {
  it("matches when the user likes someone who liked them", () => {
    const { state, result } = swipe(createInitialState(SEED_PROFILES), liker.id, "like");
    expect(result).toEqual({
      matched: true,
      match: { profile: toPublicProfile(liker), matchedAt: "2026-01-01T00:00:00.000Z" },
    });
    expect(state.matches).toEqual([{ profileId: liker.id, matchedAt: "2026-01-01T00:00:00.000Z" }]);
  });

  it("does not match a one-sided like", () => {
    const { state, result } = swipe(createInitialState(SEED_PROFILES), nonLiker.id, "like");
    expect(result).toEqual({ matched: false });
    expect(state.matches).toEqual([]);
  });

  it("does not match when the user passes on someone who liked them", () => {
    const { state, result } = swipe(createInitialState(SEED_PROFILES), liker.id, "pass");
    expect(result).toEqual({ matched: false });
    expect(state.matches).toEqual([]);
  });

  it("gives identical responses for pass-on-liker and one-sided like (no leak)", () => {
    const s = createInitialState(SEED_PROFILES);
    const a = swipe(s, liker.id, "pass").result;
    const b = swipe(s, nonLiker.id, "like").result;
    const c = swipe(s, nonLiker.id, "pass").result;
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(b)).toBe(JSON.stringify(c));
  });

  it("does not mutate the input state", () => {
    const s = createInitialState(SEED_PROFILES);
    const before = JSON.stringify(s);
    swipe(s, liker.id, "like");
    expect(JSON.stringify(s)).toBe(before);
  });

  it("rejects a second swipe on the same profile", () => {
    const s = swipe(createInitialState(SEED_PROFILES), nonLiker.id, "pass").state;
    expect(() => swipe(s, nonLiker.id, "like")).toThrowError(
      expect.objectContaining({ code: "ALREADY_SWIPED", status: 409 }),
    );
  });

  it("rejects a second like on a match without duplicating it", () => {
    const s = swipe(createInitialState(SEED_PROFILES), liker.id, "like").state;
    expect(() => swipe(s, liker.id, "like")).toThrow(SwipeError);
    expect(s.matches).toHaveLength(1);
  });

  it.each([
    [undefined, "like"],
    ["", "like"],
    [42, "like"],
    [nonLiker.id, "superlike"],
    [nonLiker.id, undefined],
  ])("rejects invalid input (%s, %s) with 400", (id, action) => {
    expect(() => swipe(createInitialState(SEED_PROFILES), id, action)).toThrowError(
      expect.objectContaining({ code: "INVALID_INPUT", status: 400 }),
    );
  });

  it.each(["nope", "__proto__", "constructor"])("rejects unknown profile %s with 404", (id) => {
    expect(() => swipe(createInitialState(SEED_PROFILES), id, "like")).toThrowError(
      expect.objectContaining({ code: "NOT_FOUND", status: 404 }),
    );
  });
});

describe("getMatches", () => {
  it("lists only mutual likes, newest first, with public fields only", () => {
    const likers = SEED_PROFILES.filter((p) => p.likesUser);
    let s = createInitialState(SEED_PROFILES);
    s = swipe(s, likers[0].id, "like", "2026-01-01T00:00:00.000Z").state;
    s = swipe(s, likers[1].id, "pass", "2026-01-02T00:00:00.000Z").state;
    s = swipe(s, likers[2].id, "like", "2026-01-03T00:00:00.000Z").state;
    s = swipe(s, nonLiker.id, "like", "2026-01-04T00:00:00.000Z").state;

    const matches = getMatches(SEED_PROFILES, s);
    expect(matches.map((m) => m.profile.id)).toEqual([likers[2].id, likers[0].id]);
    for (const m of matches) expect(Object.keys(m.profile).sort()).toEqual(PUBLIC_KEYS);
  });

  it("never reveals un-swiped admirers", () => {
    expect(getMatches(SEED_PROFILES, createInitialState(SEED_PROFILES))).toEqual([]);
  });
});
