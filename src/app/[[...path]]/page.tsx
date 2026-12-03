import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { transact, demoEnabled } from "@/lib/store";
import { snapshot, currentUser } from "@/lib/service";
import { seed } from "@/lib/seed";
import Hobly from "@/components/Hobly";
import { categories } from "@/lib/catalog";
const titles: Record<string, string> = {
  discover: "Explore hobbies",
  search: "Find your next first try",
  activities: "Your First-Try Card",
  bundles: "Discovery Bundles",
  crews: "Find your crew",
  checkout: "Your next adventure",
  bookings: "My bookings",
  favorites: "Saved hobbies",
  login: "Welcome back",
  register: "Hello, curious you",
  profile: "Your little corner",
  providers: "For providers",
  provider: "Provider dashboard",
  admin: "Community moderation",
  about: "Our story",
  help: "A little help",
  privacy: "Privacy",
  terms: "Demo terms",
  contact: "Get in touch",
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  return path[0] ? { title: titles[path[0]] || "A little wrong turn" } : {};
}
export const dynamic = "force-dynamic";
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const root = path[0] || "";
  if (path.length > 2) notFound();
  if (
    path.length > 1 &&
    !["discover", "activities", "bundles", "crews", "provider"].includes(root)
  )
    notFound();
  if (
    root === "discover" &&
    path[1] &&
    !categories.some((c) => c.id === path[1])
  )
    notFound();
  if (root === "bundles" && path[1] && path[1] !== "build") notFound();
  if (root === "provider" && path[1] !== "dashboard") notFound();
  if (
    ![
      "",
      "discover",
      "search",
      "activities",
      "bundles",
      "crews",
      "checkout",
      "bookings",
      "favorites",
      "login",
      "register",
      "profile",
      "providers",
      "provider",
      "admin",
      "about",
      "help",
      "privacy",
      "terms",
      "contact",
    ].includes(root)
  )
    notFound();
  const token = (await cookies()).get("hobly_session")?.value;
  const state = demoEnabled()
    ? await transact((db) => snapshot(db, currentUser(db, token)))
    : { ...snapshot(seed(), null), demo: false };
  if (
    root === "activities" &&
    !state.activities.some((a) => a.slug === path[1])
  )
    notFound();
  if (
    root === "crews" &&
    path[1] &&
    path[1] !== "create" &&
    !state.crews.some((c) => c.id === path[1])
  )
    notFound();
  return <Hobly initial={state} />;
}
