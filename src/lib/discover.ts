import type {
  DbState,
  Match,
  Profile,
  SeedProfile,
  SwipeAction,
  SwipeResult,
} from "./types";

export class SwipeError extends Error {
  constructor(
    public readonly code: "INVALID_INPUT" | "NOT_FOUND" | "ALREADY_SWIPED",
    message: string,
  ) {
    super(message);
    this.name = "SwipeError";
  }

  get status(): number {
    return this.code === "INVALID_INPUT" ? 400 : this.code === "NOT_FOUND" ? 404 : 409;
  }
}

/**
 * Whitelist the public fields. Anything else on the record (like `likesUser`)
 * is dropped, so new private fields can't leak by accident.
 */
export function toPublicProfile(p: SeedProfile | Profile): Profile {
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    photo: p.photo,
    bio: p.bio,
    location: p.location,
    interests: [...p.interests],
  };
}

export function createInitialState(profiles: SeedProfile[]): DbState {
  return {
    version: 1,
    swipes: {},
    inboundLikes: profiles.filter((p) => p.likesUser).map((p) => p.id),
    matches: [],
  };
}

/** Profiles the user has not swiped on yet, in a stable order. */
export function getFeed(profiles: SeedProfile[], state: DbState): Profile[] {
  return profiles.filter((p) => !Object.hasOwn(state.swipes, p.id)).map(toPublicProfile);
}

/** Mutual matches, newest first. */
export function getMatches(profiles: SeedProfile[], state: DbState): Match[] {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  return state.matches
    .flatMap((m) => {
      const p = byId.get(m.profileId);
      return p ? [{ profile: toPublicProfile(p), matchedAt: m.matchedAt }] : [];
    })
    .sort((a, b) => b.matchedAt.localeCompare(a.matchedAt));
}

export function isSwipeAction(v: unknown): v is SwipeAction {
  return v === "like" || v === "pass";
}

/**
 * Record a swipe. Pure: returns the next state instead of mutating.
 *
 * Privacy: a like that does not match and a pass produce the exact same
 * response (`{ matched: false }`), so the client can never learn that someone
 * liked the user unless the like is mutual.
 */
export function applySwipe(
  profiles: SeedProfile[],
  state: DbState,
  profileId: unknown,
  action: unknown,
  now: Date = new Date(),
): { state: DbState; result: SwipeResult } {
  if (typeof profileId !== "string" || profileId.length === 0) {
    throw new SwipeError("INVALID_INPUT", "profileId must be a non-empty string");
  }
  if (!isSwipeAction(action)) {
    throw new SwipeError("INVALID_INPUT", 'action must be "like" or "pass"');
  }
  const profile = profiles.find((p) => p.id === profileId);
  if (!profile) {
    throw new SwipeError("NOT_FOUND", "Profile not found");
  }
  if (Object.hasOwn(state.swipes, profileId)) {
    throw new SwipeError("ALREADY_SWIPED", "Profile already swiped");
  }

  const at = now.toISOString();
  const next: DbState = {
    ...state,
    swipes: { ...state.swipes, [profileId]: { action, at } },
  };

  const mutual = action === "like" && state.inboundLikes.includes(profileId);
  if (!mutual) {
    return { state: next, result: { matched: false } };
  }

  next.matches = [...state.matches, { profileId, matchedAt: at }];
  return {
    state: next,
    result: { matched: true, match: { profile: toPublicProfile(profile), matchedAt: at } },
  };
}
