export type Role = "customer" | "provider" | "admin";
export type Profile = {
  id: string;
  name: string;
  email: string;
  birthDate: string;
  role: Role;
  status: "active" | "suspended";
  passwordHash?: string;
  favorites: string[];
  plan: "free" | "introductory" | "standard";
};
export type Category = {
  id: string;
  name: string;
  short: string;
  color: string;
  image: string;
  description: string;
};
export type Session = { id: string; start: string; capacity: number };
export type Activity = {
  id: string;
  slug: string;
  title: string;
  category: string;
  hobby: string;
  district: string;
  address: string;
  language: string;
  minAge: number;
  duration: number;
  price: number;
  image: string;
  description: string;
  bring: string[];
  included: string[];
  providerId: string;
  status: "published" | "hidden";
  sessions: Session[];
};
export type CartItem = { activityId: string; sessionId: string };
export type Cart = {
  kind: "single" | "discovery" | "extended";
  items: CartItem[];
};
export type Booking = {
  id: string;
  userId: string;
  kind: Cart["kind"];
  items: (CartItem & {
    price: number;
    title: string;
    start: string;
    providerId: string;
  })[];
  total: number;
  status: "confirmed" | "cancelled" | "completed";
  createdAt: string;
  idempotencyKey: string;
};
export type Crew = {
  id: string;
  title: string;
  category: string;
  district: string;
  description: string;
  image: string;
  date: string;
  capacity: number;
  members: string[];
  ownerId: string;
  status: "active" | "hidden";
};
export type Report = {
  id: string;
  userId: string;
  crewId: string;
  reason: string;
  createdAt: string;
  status: "open" | "resolved";
};
export type Audit = {
  id: string;
  actorId: string;
  action: string;
  target: string;
  result: string;
  createdAt: string;
};
export type Database = {
  version: 1;
  seededAt: string;
  profiles: Profile[];
  sessions: Record<string, { userId: string; expiresAt: string }>;
  activities: Activity[];
  bookings: Booking[];
  crews: Crew[];
  reports: Report[];
  audit: Audit[];
  providers: { id: string; name: string; verified: boolean }[];
  stripeEvents: string[];
};
export type AppState = {
  user: Profile | null;
  activities: Activity[];
  bookings: Booking[];
  crews: Crew[];
  reports: Report[];
  audit: Audit[];
  profiles: Profile[];
  providers: Database["providers"];
  availability: Record<string, number>;
  demo: boolean;
};
