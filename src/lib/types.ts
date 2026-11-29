export type SwipeAction = "like" | "pass";

/** The only shape of a profile that ever leaves the server. */
export interface Profile {
  id: string;
  name: string;
  age: number;
  photo: string;
  bio: string;
  location: string;
  interests: string[];
}

/**
 * Server-only seed record. `likesUser` is private data: it must never be
 * serialized to the client except indirectly, via a mutual match.
 */
export interface SeedProfile extends Profile {
  likesUser: boolean;
}

export interface SwipeRecord {
  action: SwipeAction;
  at: string;
}

export interface MatchRecord {
  profileId: string;
  matchedAt: string;
}

export interface DbState {
  version: 1;
  /** Swipes made by the logged-in user, keyed by profile id. */
  swipes: Record<string, SwipeRecord>;
  /** Profile ids that have liked the logged-in user. Private. */
  inboundLikes: string[];
  matches: MatchRecord[];
}

export interface Match {
  profile: Profile;
  matchedAt: string;
}

export type SwipeResult = { matched: false } | { matched: true; match: Match };
