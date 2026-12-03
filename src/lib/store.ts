import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import path from "node:path";
import { seed, migrateDemoCopy } from "./seed";
import type { Database } from "./types";
export const demoEnabled = () => process.env.HOBLY_DEMO_MODE === "true";
const dir = () =>
  path.resolve(
    /* turbopackIgnore: true */ process.env.HOBLY_DATA_DIR || "data",
  );
export async function transact<T>(
  operation: (db: Database) => T | Promise<T>,
): Promise<T> {
  if (!demoEnabled())
    throw new Error(
      "Local demo is disabled. Start with HOBLY_DEMO_MODE=true. Connected mode requires configuration.",
    );
  await mkdir(dir(), { recursive: true });
  const lock = path.join(dir(), "store.lock");
  let acquired = false;
  for (let i = 0; i < 200; i++) {
    try {
      await mkdir(lock);
      acquired = true;
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      await new Promise((r) => setTimeout(r, 25));
    }
  }
  if (!acquired) throw new Error("The demo is busy. Please try again.");
  try {
    const file = path.join(dir(), "demo.json");
    let db: Database;
    try {
      db = JSON.parse(await readFile(file, "utf8"));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      db = seed();
    }
    migrateDemoCopy(db);
    const result = await operation(db);
    const tmp = file + "." + process.pid + ".tmp";
    await writeFile(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
    await rename(tmp, file);
    return result;
  } finally {
    await rm(lock, { recursive: true, force: true });
  }
}
