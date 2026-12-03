import { pricing } from "./catalog";
import type { Cart, Database, Profile } from "./types";
export function age(
  birthDate: string,
  now = new Date(process.env.HOBLY_TEST_NOW || Date.now()),
) {
  const d = new Date(birthDate);
  let n = now.getUTCFullYear() - d.getUTCFullYear();
  if (
    now.getUTCMonth() < d.getUTCMonth() ||
    (now.getUTCMonth() === d.getUTCMonth() && now.getUTCDate() < d.getUTCDate())
  )
    n--;
  return n;
}
export function remaining(db: Database, sessionId: string) {
  const s = db.activities
    .flatMap((a) => a.sessions)
    .find((s) => s.id === sessionId);
  return Math.max(
    0,
    (s?.capacity || 0) -
      db.bookings
        .filter((b) => b.status !== "cancelled")
        .flatMap((b) => b.items)
        .filter((i) => i.sessionId === sessionId).length,
  );
}
export function allocate(total: number, n: number) {
  return Array.from(
    { length: n },
    (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0),
  );
}
export function validateCart(db: Database, cart: Cart, user: Profile) {
  if (user.status !== "active")
    throw new Error("Your account is suspended. Please contact support.");
  if (!cart.items.length) throw new Error("Choose a session first.");
  if (new Set(cart.items.map((i) => i.sessionId)).size !== cart.items.length)
    throw new Error("Each session can only be selected once.");
  const activities = cart.items.map((i) => {
    const a = db.activities.find(
      (a) => a.id === i.activityId && a.status === "published",
    );
    if (!a)
      throw new Error("An activity is no longer available. Please replace it.");
    const s = a.sessions.find((s) => s.id === i.sessionId);
    if (
      !s ||
      new Date(s.start) <= new Date(process.env.HOBLY_TEST_NOW || Date.now())
    )
      throw new Error(`Please choose a new date for ${a.hobby}.`);
    if (remaining(db, s.id) < 1)
      throw new Error(`${a.hobby} is now full. Please choose another date.`);
    if (age(user.birthDate) < a.minAge)
      throw new Error(`${a.hobby} is for ages ${a.minAge}+.`);
    return a;
  });
  if (cart.kind !== "single") {
    const visits = cart.kind === "extended" ? 2 : 1;
    const hobbies = [...new Set(activities.map((a) => a.hobby))];
    if (
      hobbies.length !== 3 ||
      activities.length !== visits * 3 ||
      hobbies.some(
        (h) => activities.filter((a) => a.hobby === h).length !== visits,
      )
    )
      throw new Error(
        `Choose three different hobbies with ${visits === 1 ? "one session" : "two sessions"} each.`,
      );
  }
  return cart.kind === "single"
    ? activities.reduce((n, a) => n + a.price, 0)
    : pricing[cart.kind];
}
export function requireAdult(user: Profile | null) {
  if (!user) throw new Error("Sign in to join a crew.");
  if (user.status !== "active") throw new Error("Your account is suspended.");
  if (age(user.birthDate) < 18)
    throw new Error(
      "Crews are for ages 18+. You can still discover and book activities.",
    );
  if (process.env.HOBLY_CREWS_ENABLED === "false")
    throw new Error("Crew participation is currently paused.");
  return user;
}
