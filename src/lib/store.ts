import { promises as fs } from "node:fs";
import path from "node:path";
import { createInitialState } from "./discover";
import { SEED_PROFILES } from "./seed";
import type { DbState } from "./types";

/**
 * A tiny JSON-file database. Writes are serialized through a promise queue
 * and written atomically (temp file + rename), so concurrent swipes can't
 * clobber each other and a crash mid-write can't corrupt the file.
 */

function dbPath(): string {
  return process.env.COY_DB_PATH ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "db.json");
}

let queue: Promise<unknown> = Promise.resolve();

function isDbState(v: unknown): v is DbState {
  if (!v || typeof v !== "object") return false;
  const s = v as Partial<DbState>;
  return (
    s.version === 1 &&
    !!s.swipes &&
    typeof s.swipes === "object" &&
    Array.isArray(s.inboundLikes) &&
    Array.isArray(s.matches)
  );
}

async function load(): Promise<DbState> {
  try {
    const raw = await fs.readFile(dbPath(), "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!isDbState(parsed)) throw new Error(`Malformed database at ${dbPath()}`);
    return parsed;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return createInitialState(SEED_PROFILES);
    }
    throw err;
  }
}

async function save(state: DbState): Promise<void> {
  const file = dbPath();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2), "utf8");
  try {
    await fs.rename(tmp, file);
  } catch {
    // Windows can refuse a rename onto a file another process holds open.
    await fs.writeFile(file, JSON.stringify(state, null, 2), "utf8");
    await fs.rm(tmp, { force: true });
  }
}

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export function readState(): Promise<DbState> {
  return enqueue(load);
}

/** Read-modify-write under the queue. `fn` may throw to abort without saving. */
export function updateState<T>(fn: (s: DbState) => { state: DbState; result: T }): Promise<T> {
  return enqueue(async () => {
    const { state, result } = fn(await load());
    await save(state);
    return result;
  });
}

export function resetState(): Promise<void> {
  return enqueue(() => save(createInitialState(SEED_PROFILES)));
}
