import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { seed, migrateDemoCopy } from "../src/lib/seed";
import { allocate, remaining, validateCart } from "../src/lib/rules";
import { execute, snapshot } from "../src/lib/service";
import { transact } from "../src/lib/store";
import type { Cart } from "../src/lib/types";
import { fromBrussels, brusselsInput } from "../src/lib/time";
test("session input uses Brussels winter and summer time and rejects the DST gap", () => {
  assert.equal(fromBrussels("2027-01-15T12:00"), "2027-01-15T11:00:00.000Z");
  assert.equal(fromBrussels("2027-07-15T12:00"), "2027-07-15T10:00:00.000Z");
  assert.equal(brusselsInput("2027-07-15T10:00:00.000Z"), "2027-07-15T12:00");
  assert.throws(() => fromBrussels("2027-03-28T02:30"), /clock change/);
});
const fresh = () => seed();
test("demo copy migration updates legacy fixtures without changing edited records or bookings", () => {
  const db = fresh();
  const pottery = db.activities.find((activity) => activity.id === "pottery")!;
  const pasta = db.activities.find((activity) => activity.id === "pasta")!;
  pottery.title = "A little clay, a lot of possibility";
  pottery.description =
    "Get your hands messy and your mind quiet. Learn to shape a small bowl on the wheel, with a friendly guide right beside you.";
  pasta.title = "Provider custom title";
  const originalPrice = pottery.price;
  const originalSessions = structuredClone(pottery.sessions);
  migrateDemoCopy(db);
  assert.equal(pottery.title, "Shape your first pottery bowl");
  assert.match(pottery.description, /centre clay/);
  assert.equal(pasta.title, "Provider custom title");
  assert.equal(pottery.price, originalPrice);
  assert.deepEqual(pottery.sessions, originalSessions);
});
const cart = (ids = ["pottery"], extended = false): Cart => ({
  kind: ids.length === 1 ? "single" : extended ? "extended" : "discovery",
  items: ids.flatMap((activityId) =>
    (extended ? [0, 1] : [0]).map((n) => ({
      activityId,
      sessionId: activityId + "-" + n,
    })),
  ),
});
test("prices and deterministic cent allocations stay exact", () => {
  assert.deepEqual(allocate(3999, 3), [1333, 1333, 1333]);
  assert.deepEqual(allocate(7499, 6), [1250, 1250, 1250, 1250, 1250, 1249]);
  const db = fresh();
  assert.equal(
    validateCart(db, cart(["pottery", "pasta", "guitar"]), db.profiles[0]),
    3999,
  );
  assert.equal(
    validateCart(
      db,
      cart(["pottery", "pasta", "guitar"], true),
      db.profiles[0],
    ),
    7499,
  );
});
test("bundles require exactly three different hobbies and distinct sessions", () => {
  const db = fresh(),
    u = db.profiles[0];
  assert.throws(
    () => validateCart(db, { ...cart(["pottery"]), kind: "discovery" }, u),
    /three different/,
  );
  assert.throws(
    () =>
      validateCart(
        db,
        {
          kind: "extended",
          items: [
            ...cart(["pottery", "pasta", "guitar"]).items,
            ...cart(["pottery", "pasta", "guitar"]).items,
          ],
        },
        u,
      ),
    /only be selected once/,
  );
});
test("invalid activity, session, full and expired dates fail", () => {
  const db = fresh(),
    u = db.profiles[0];
  assert.throws(
    () =>
      validateCart(
        db,
        {
          kind: "single",
          items: [{ activityId: "missing", sessionId: "missing" }],
        },
        u,
      ),
    /no longer/,
  );
  assert.throws(
    () =>
      validateCart(
        db,
        {
          kind: "single",
          items: [{ activityId: "pottery", sessionId: "pottery-2" }],
        },
        u,
      ),
    /full/,
  );
  db.activities[0].sessions[0].start = "2000-01-01T10:00:00Z";
  assert.throws(() => validateCart(db, cart(), u), /new date/);
});
test("booking is idempotent and cancellation restores capacity", async () => {
  const db = fresh(),
    u = db.profiles[0];
  const before = remaining(db, "pottery-0");
  const a = await execute(db, u, "book", {
    cart: cart(),
    key: "same-order-key",
  });
  const b = await execute(db, u, "book", {
    cart: cart(),
    key: "same-order-key",
  });
  assert.deepEqual(a.value, b.value);
  assert.equal(db.bookings.length, 1);
  assert.equal(remaining(db, "pottery-0"), before - 1);
  await execute(db, u, "cancel", { id: db.bookings[0].id });
  assert.equal(remaining(db, "pottery-0"), before);
});
test("failed bundle leaves all other session capacity untouched", async () => {
  const db = fresh(),
    u = db.profiles[0];
  const c = cart(["pottery", "pasta", "guitar"]);
  c.items[2].sessionId = "guitar-2";
  await assert.rejects(
    execute(db, u, "book", { cart: c, key: "atomic-failure" }),
    /full/,
  );
  assert.equal(db.bookings.length, 0);
  assert.equal(remaining(db, "pottery-0"), 8);
});
test("customer cannot read or cancel someone else’s booking", async () => {
  const db = fresh();
  await execute(db, db.profiles[0], "book", {
    cart: cart(),
    key: "private-booking",
  });
  assert.equal(snapshot(db, db.profiles[2]).bookings.length, 0);
  await assert.rejects(
    execute(db, db.profiles[2], "cancel", { id: db.bookings[0].id }),
    /not found/,
  );
});
test("underage profiles cannot book 18+ activities or join/create crews", async () => {
  const db = fresh(),
    u = db.profiles[1];
  await assert.rejects(
    execute(db, u, "book", {
      cart: cart(["bouldering"]),
      key: "underage-booking",
    }),
    /ages 18/,
  );
  await assert.rejects(
    execute(db, u, "crewJoin", { id: "creative" }),
    /ages 18/,
  );
  await assert.rejects(
    execute(db, u, "crewCreate", {
      title: "My crew",
      category: "art",
      district: "Zuid",
      description: "Let us paint some lovely things together.",
      date: db.crews[0].date,
      capacity: 4,
    }),
    /ages 18/,
  );
});
test("crew membership is idempotent, capacity checked, leave and reports work", async () => {
  const db = fresh(),
    u = db.profiles[0];
  await execute(db, u, "crewJoin", { id: "creative" });
  await execute(db, u, "crewJoin", { id: "creative" });
  assert.equal(db.crews[1].members.filter((id) => id === u.id).length, 1);
  await execute(db, u, "crewLeave", { id: "creative" });
  assert(!db.crews[1].members.includes(u.id));
  await assert.rejects(
    execute(db, u, "crewJoin", { id: "music-makers" }),
    /full/,
  );
  await execute(db, u, "report", {
    id: "creative",
    reason: "A clear demo moderation report.",
  });
  assert.equal(db.reports.length, 1);
});
test("provider and administrator boundaries are checked on the server", async () => {
  const db = fresh(),
    customer = db.profiles[0],
    provider = db.profiles[3],
    admin = db.profiles[5];
  await assert.rejects(
    execute(db, provider, "providerActivity", {
      id: "pottery",
      title: "Not my activity",
      price: 1800,
      capacity: 8,
    }),
    /own activities/,
  );
  await assert.rejects(
    execute(db, customer, "adminUser", { id: "other" }),
    /Administrator/,
  );
  await execute(db, admin, "adminActivity", { id: "pottery" });
  assert.equal(db.audit.length, 1);
  assert.equal(db.audit[0].actorId, admin.id);
  assert.equal(db.activities[0].status, "hidden");
});
test("registration always creates a customer and hashes password", async () => {
  const db = fresh();
  await execute(db, null, "register", {
    name: "Test Person",
    email: "test@example.com",
    password: "a-long-demo-password",
    birthDate: "2005-04-12",
    role: "admin",
  });
  const u = db.profiles.at(-1)!;
  assert.equal(u.role, "customer");
  assert(u.passwordHash && !u.passwordHash.includes("a-long"));
  const result = await execute(db, null, "login", {
    email: "test@example.com",
    password: "a-long-demo-password",
  });
  assert.equal(result.login, u.id);
  assert.equal(snapshot(db, u).user?.passwordHash, undefined);
});
test("suspended accounts and guests cannot mutate protected state", async () => {
  const db = fresh(),
    u = db.profiles[0];
  u.status = "suspended";
  await assert.rejects(
    execute(db, u, "favorite", { id: "pottery" }),
    /suspended/,
  );
  await assert.rejects(
    execute(db, null, "book", { cart: cart(), key: "guest-order" }),
    /sign in/,
  );
});
test("separate concurrent transactions can confirm at most one last seat", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "hobly-test-"));
  process.env.HOBLY_DATA_DIR = dir;
  process.env.HOBLY_DEMO_MODE = "true";
  try {
    const results = await Promise.allSettled(
      [0, 2].map((n) =>
        transact((db) =>
          execute(db, db.profiles[n], "book", {
            cart: {
              kind: "single",
              items: [{ activityId: "pottery", sessionId: "pottery-1" }],
            },
            key: "last-seat-" + n,
          }),
        ),
      ),
    );
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    await transact((db) => {
      assert.equal(db.bookings.length, 1);
      assert.equal(remaining(db, "pottery-1"), 0);
    });
  } finally {
    delete process.env.HOBLY_DATA_DIR;
    delete process.env.HOBLY_DEMO_MODE;
    await rm(dir, { recursive: true, force: true });
  }
});
