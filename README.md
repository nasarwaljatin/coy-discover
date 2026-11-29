# Coy — Discover tab

A swipe-based **Discover** tab built as a standalone Next.js app for the Coy SDE intern assignment (Part B).
It has a simple tab bar with a blank **Home** tab (standing in for Coy's existing experience) and the **Discover** tab.

Part A (two suggested features) is in [PART_A.md](PART_A.md).

## Run it

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # backend unit + API tests (Vitest)
npm run build && npm start   # production build
```

`npm run reset` (or the **Reset demo data** button on the empty state) wipes swipes and matches back to the seed.

## What's in it

| Requirement | Where |
| --- | --- |
| 32 seeded profiles (name, age, photo, bio, city/college, interests) | [src/lib/seed.ts](src/lib/seed.ts) |
| 10 of them have already liked the user, so demo matches happen | `likesUser` in the seed, `inboundLikes` in the DB |
| One card at a time; drag on mobile, buttons (and ← → keys) on desktop | [src/components/SwipeCard.tsx](src/components/SwipeCard.tsx) |
| Smooth animations, LIKE / NOPE stamps while dragging, toast after each swipe | SwipeCard + [DiscoverTab.tsx](src/components/DiscoverTab.tsx) |
| A swiped profile never appears again | `getFeed` in [src/lib/discover.ts](src/lib/discover.ts); repeat swipes are rejected with 409 |
| Empty state | "You're all caught up" in DiscoverTab |
| "It's a match!" screen | [src/components/MatchModal.tsx](src/components/MatchModal.tsx) |
| Matches view | Discover → Matches ([MatchesList.tsx](src/components/MatchesList.tsx)) |
| `GET /feed`, `POST /swipe`, `GET /matches` | [src/app/api](src/app/api), also served at the exact paths via rewrites in [next.config.ts](next.config.ts) |
| Persists across reloads | JSON file DB at `data/db.json` ([src/lib/store.ts](src/lib/store.ts)) |

**Stack:** Next.js (App Router, API routes) · React · TypeScript · framer-motion · Vitest. No external auth; one logged-in user is assumed.

## API

```http
GET  /feed      → { "profiles": Profile[] }            # not yet swiped, public fields only
POST /swipe     { "profileId": "p02", "action": "like" | "pass" }
                → { "matched": false }
                → { "matched": true, "match": { "profile": Profile, "matchedAt": ISO } }
GET  /matches   → { "matches": Match[] }                # mutual only, newest first
POST /api/reset → { "ok": true }                        # demo helper
```

Errors are `{ "error": { "code", "message" } }` with `400 INVALID_INPUT`, `404 NOT_FOUND` or `409 ALREADY_SWIPED`.

```ts
type Profile = { id; name; age; photo; bio; location; interests: string[] }
```

## Privacy: never reveal who liked you

Coy's core promise is that a like stays secret unless it's mutual. The backend enforces that rather than trusting the UI:

- **Whitelisted output.** Every profile goes through `toPublicProfile`, which copies only the seven public fields. Who has liked the user (`likesUser` / `inboundLikes`) is never serialized, and a private field added later can't leak by accident.
- **Indistinguishable responses.** A one-sided like, a pass on someone who liked you, and a pass on someone who didn't all return the identical body `{"matched":false}`. The only way to learn about an admirer is to like them back.
- **Feed order leaks nothing.** The feed keeps a fixed order with admirers spread through it; they are not boosted to the top, which would give them away.
- **No re-swipe probing.** Once swiped, a profile is gone for good and a second swipe gets `409`, so you can't pass, then like, to test someone.
- **`Cache-Control: no-store`** on every API response, so nothing personal sits in shared caches.

Tests check each of these ([tests/discover.test.ts](tests/discover.test.ts), [tests/api.test.ts](tests/api.test.ts)).

## Backend design

- **Pure core.** [src/lib/discover.ts](src/lib/discover.ts) holds all the rules (`getFeed`, `applySwipe`, `getMatches`) as pure functions over a `DbState`, so they are easy to test without a server or disk.
- **Safe storage.** [src/lib/store.ts](src/lib/store.ts) runs every read-modify-write through a single queue, so concurrent swipes can't overwrite each other or create a duplicate match. It writes to a temp file and renames, so a crash can't leave a half-written DB. The DB is created from the seed on first use. Tests point it at a temp file through `COY_DB_PATH`.
- **Optimistic UI.** The card leaves at once and the next one is swipeable while the request saves. If the save fails, the card comes back with an error toast.

## Tests

37 tests across two files:

- `discover.test.ts`: seed shape, field whitelisting, feed filtering, match rules, identical non-match responses, immutability, input validation (including `__proto__`-style ids), match ordering.
- `api.test.ts`: the real route handlers against a temp DB, covering status codes, byte-identical non-match bodies, persistence to disk, 32 concurrent swipes, a race between two swipes on the same profile, and reset.

## Limits and next steps

- A JSON file suits a single-user demo. With real users this becomes a `swipes(user_id, target_id, action)` table with a unique key, and a match is created in the same transaction as the second like.
- Photos are random placeholders from randomuser.me; the card falls back to an initial if one fails to load.
- No undo: undoing a like after a match (or a pass) needs product rules about what the other person has already seen.
