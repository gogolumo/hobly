import {
  randomUUID,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { z } from "zod";
import { allocate, age, remaining, requireAdult, validateCart } from "./rules";
import type { AppState, Database, Profile, Cart } from "./types";
import { fromBrussels } from "./time";
const cartSchema = z.object({
  kind: z.enum(["single", "discovery", "extended"]),
  items: z
    .array(
      z.object({
        activityId: z.string().max(80),
        sessionId: z.string().max(100),
      }),
    )
    .max(12),
});
export function currentUser(db: Database, token: string | undefined) {
  const session = token ? db.sessions[token] : null;
  return session && new Date(session.expiresAt) > new Date()
    ? db.profiles.find((u) => u.id === session.userId) || null
    : null;
}
export function snapshot(db: Database, user: Profile | null): AppState {
  const admin = user?.role === "admin" && user.status === "active";
  const provider = user?.role === "provider" && user.status === "active";
  const clean = (p: Profile) => {
    const copy = { ...p };
    delete copy.passwordHash;
    return copy;
  };
  return {
    user: user ? clean(user) : null,
    activities: db.activities.filter(
      (a) =>
        a.status === "published" ||
        admin ||
        (provider && a.providerId === user?.id),
    ),
    bookings: db.bookings
      .filter(
        (b) =>
          admin ||
          b.userId === user?.id ||
          (provider && b.items.some((i) => i.providerId === user?.id)),
      )
      .map((b) =>
        provider
          ? {
              ...b,
              items: b.items.filter((i) => i.providerId === user?.id),
              total: b.items
                .filter((i) => i.providerId === user?.id)
                .reduce((s, i) => s + i.price, 0),
            }
          : b,
      ),
    crews: db.crews.filter((c) => c.status === "active" || admin),
    reports: admin ? db.reports : [],
    audit: admin ? db.audit : [],
    profiles: admin ? db.profiles.map(clean) : [],
    providers: db.providers,
    availability: Object.fromEntries(
      db.activities.flatMap((a) =>
        a.sessions.map((s) => [s.id, remaining(db, s.id)]),
      ),
    ),
    demo: true,
  };
}
function mustUser(user: Profile | null) {
  if (!user) throw new Error("Please sign in to continue.");
  if (user.status !== "active") throw new Error("Your account is suspended.");
  return user;
}
export async function execute(
  db: Database,
  user: Profile | null,
  action: string,
  input: unknown,
): Promise<{ value?: unknown; login?: string; logout?: boolean }> {
  const object = z.record(z.string(), z.unknown()).parse(input);
  const str = (key: string) => z.string().min(1).max(1000).parse(object[key]);
  const log = (target: string, result = "success") =>
    db.audit.push({
      id: randomUUID(),
      actorId: user!.id,
      action,
      target,
      result,
      createdAt: new Date().toISOString(),
    });
  if (action === "demoLogin") {
    const id = z
      .enum(["customer", "under18", "other", "provider", "provider-2", "admin"])
      .parse(object.id);
    const p = db.profiles.find((u) => u.id === id)!;
    if (p.status !== "active")
      throw new Error("This demo account is suspended.");
    return { login: p.id };
  }
  if (action === "register") {
    const data = z
      .object({
        name: z.string().trim().min(2).max(60),
        email: z.email().max(200),
        password: z.string().min(8).max(128),
        birthDate: z.iso.date(),
      })
      .parse(object);
    if (age(data.birthDate) < 16 || age(data.birthDate) > 120)
      throw new Error("Hobly accounts are available from age 16.");
    if (
      db.profiles.some(
        (p) => p.email.toLowerCase() === data.email.toLowerCase(),
      )
    )
      throw new Error("That email is already registered. Please sign in.");
    const salt = randomBytes(16).toString("hex");
    const p: Profile = {
      id: randomUUID(),
      name: data.name,
      email: data.email.toLowerCase(),
      birthDate: data.birthDate,
      passwordHash:
        salt + ":" + scryptSync(data.password, salt, 64).toString("hex"),
      role: "customer",
      status: "active",
      favorites: [],
      plan: "free",
    };
    db.profiles.push(p);
    return { login: p.id };
  }
  if (action === "login") {
    const email = str("email").toLowerCase();
    const password = str("password");
    const p = db.profiles.find((p) => p.email === email && p.passwordHash);
    if (!p) throw new Error("Check your email and password.");
    const [salt, hash] = p.passwordHash!.split(":");
    if (
      !timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, "hex"))
    )
      throw new Error("Check your email and password.");
    if (p.status !== "active") throw new Error("Your account is suspended.");
    return { login: p.id };
  }
  if (action === "logout") return { logout: true };
  const u = mustUser(user);
  if (action === "profile") {
    const data = z
      .object({ name: z.string().trim().min(2).max(60) })
      .parse(object);
    u.name = data.name;
    return {};
  }
  if (action === "favorite") {
    const id = str("id");
    if (!db.activities.some((a) => a.id === id && a.status === "published"))
      throw new Error("Activity not found.");
    u.favorites = u.favorites.includes(id)
      ? u.favorites.filter((f) => f !== id)
      : [...u.favorites, id];
    return {};
  }
  if (action === "book") {
    const data = z
      .object({ cart: cartSchema, key: z.string().min(8).max(100) })
      .parse(object);
    const existing = db.bookings.find(
      (b) => b.userId === u.id && b.idempotencyKey === data.key,
    );
    if (existing) return { value: existing };
    const total = validateCart(db, data.cart as Cart, u);
    const prices = allocate(total, data.cart.items.length);
    const booking = {
      id: "HB-" + randomBytes(4).toString("hex").toUpperCase(),
      userId: u.id,
      kind: data.cart.kind,
      items: data.cart.items.map((item, i) => {
        const a = db.activities.find((a) => a.id === item.activityId)!;
        const s = a.sessions.find((s) => s.id === item.sessionId)!;
        return {
          ...item,
          price: prices[i],
          title: a.title,
          start: s.start,
          providerId: a.providerId,
        };
      }),
      total,
      status: "confirmed" as const,
      createdAt: new Date().toISOString(),
      idempotencyKey: data.key,
    };
    db.bookings.push(booking);
    return { value: booking };
  }
  if (action === "cancel") {
    const b = db.bookings.find((b) => b.id === str("id") && b.userId === u.id);
    if (!b) throw new Error("Booking not found.");
    if (b.status === "cancelled") return {};
    if (
      b.status !== "confirmed" ||
      b.items.some(
        (i) =>
          new Date(i.start).getTime() -
            new Date(process.env.HOBLY_TEST_NOW || Date.now()).getTime() <
          24 * 3600000,
      )
    )
      throw new Error(
        "Cancellation is available until 24 hours before the first visit.",
      );
    b.status = "cancelled";
    return {};
  }
  if (action === "crewCreate") {
    requireAdult(u);
    const data = z
      .object({
        title: z.string().trim().min(4).max(60),
        category: z.enum([
          "art",
          "cooking",
          "crafts",
          "music",
          "movement",
          "nature",
          "photography",
          "dance",
          "technology",
          "social",
        ]),
        district: z.enum([
          "Zuid",
          "Centrum",
          "Berchem",
          "Borgerhout",
          "Linkeroever",
        ]),
        description: z.string().trim().min(20).max(600),
        date: z.string(),
        capacity: z.coerce.number().int().min(2).max(20),
      })
      .parse(object);
    const date = new Date(fromBrussels(data.date));
    if (!Number.isFinite(date.getTime()) || date <= new Date())
      throw new Error("Choose a future date.");
    const id = randomUUID();
    db.crews.push({
      ...data,
      id,
      date: date.toISOString(),
      image: "painting",
      members: [u.id],
      ownerId: u.id,
      status: "active",
    });
    return { value: id };
  }
  if (action === "crewJoin" || action === "crewLeave") {
    requireAdult(u);
    const c = db.crews.find((c) => c.id === str("id") && c.status === "active");
    if (!c) throw new Error("Crew not found.");
    if (action === "crewJoin") {
      if (c.members.includes(u.id)) return {};
      if (c.members.length >= c.capacity)
        throw new Error("This crew is full. Try another group.");
      if (new Date(c.date) <= new Date())
        throw new Error("This meetup has already happened.");
      c.members.push(u.id);
    } else {
      c.members = c.members.filter((id) => id !== u.id);
    }
    return {};
  }
  if (action === "report") {
    const c = db.crews.find((c) => c.id === str("id"));
    if (!c) throw new Error("Crew not found.");
    const reason = str("reason").trim();
    if (reason.length < 10)
      throw new Error("Please describe the issue in at least 10 characters.");
    db.reports.push({
      id: randomUUID(),
      userId: u.id,
      crewId: c.id,
      reason,
      createdAt: new Date().toISOString(),
      status: "open",
    });
    return {};
  }
  if (action.startsWith("provider")) {
    if (u.role !== "provider") throw new Error("Provider access required.");
    if (action === "providerPlan") {
      u.plan = z.enum(["free", "introductory", "standard"]).parse(object.plan);
      log(u.id);
      return {};
    }
    if (action === "providerActivity") {
      const data = z
        .object({
          id: z.string(),
          title: z.string().trim().min(5).max(100),
          price: z.coerce.number().int().min(800).max(2000),
          capacity: z.coerce.number().int().min(1).max(30),
          date: z.string().optional(),
          description: z.string().trim().min(20).max(1200).optional(),
          language: z.enum(["English", "Dutch"]).optional(),
          minAge: z.coerce.number().int().min(16).max(99).optional(),
          duration: z.coerce.number().int().min(30).max(240).optional(),
        })
        .parse(object);
      let a = db.activities.find((a) => a.id === data.id);
      if (a && a.providerId !== u.id)
        throw new Error("You can only edit your own activities.");
      if (!a) {
        const template = db.activities[0];
        a = {
          ...template,
          id: randomUUID(),
          slug: randomUUID(),
          providerId: u.id,
          status: "hidden",
          sessions: [],
        };
        if (!data.date || new Date(fromBrussels(data.date)) <= new Date())
          throw new Error("Choose a future session date.");
        a.sessions = [
          {
            id: randomUUID(),
            start: fromBrussels(data.date),
            capacity: data.capacity,
          },
        ];
        db.activities.push(a);
      }
      if (data.date) {
        const start = fromBrussels(data.date);
        if (new Date(start) <= new Date())
          throw new Error("Choose a future date.");
        const first = a.sessions[0];
        if (first && first.start !== start) {
          if (remaining(db, first.id) < first.capacity)
            throw new Error("This session has bookings. Keep its agreed date.");
          first.start = start;
        }
      }
      if (data.description) a.description = data.description;
      if (data.language) a.language = data.language;
      if (data.minAge) a.minAge = data.minAge;
      if (data.duration) a.duration = data.duration;
      if (
        a.sessions.some((s) => s.capacity - remaining(db, s.id) > data.capacity)
      )
        throw new Error("Capacity cannot be lower than existing bookings.");
      a.title = data.title;
      a.price = data.price;
      a.sessions.forEach((s) => (s.capacity = data.capacity));
      log(a.id);
      return {};
    }
  }
  if (action.startsWith("admin")) {
    if (u.role !== "admin") throw new Error("Administrator access required.");
    const id = str("id");
    if (action === "adminActivity") {
      const a = db.activities.find((a) => a.id === id);
      if (!a) throw new Error("Activity not found.");
      a.status = a.status === "published" ? "hidden" : "published";
    } else if (action === "adminCrew") {
      const c = db.crews.find((c) => c.id === id);
      if (!c) throw new Error("Crew not found.");
      c.status = c.status === "active" ? "hidden" : "active";
    } else if (action === "adminUser") {
      const p = db.profiles.find((p) => p.id === id);
      if (!p || p.id === u.id) throw new Error("Cannot change this account.");
      p.status = p.status === "active" ? "suspended" : "active";
    } else if (action === "adminProvider") {
      const p = db.providers.find((p) => p.id === id);
      if (!p) throw new Error("Provider not found.");
      p.verified = !p.verified;
    } else if (action === "adminReport") {
      const r = db.reports.find((r) => r.id === id);
      if (!r) throw new Error("Report not found.");
      r.status = "resolved";
    } else if (action === "adminComplete") {
      const b = db.bookings.find((b) => b.id === id);
      if (!b || b.status !== "confirmed")
        throw new Error("Confirmed booking required.");
      b.status = "completed";
    } else throw new Error("Unknown action.");
    log(id);
    return {};
  }
  throw new Error("Unknown action.");
}
