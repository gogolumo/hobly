import type { Activity, AppState } from "./types";
import { fromBrussels } from "./time";

export type SeasonId =
  | "default"
  | "christmas"
  | "new-year"
  | "better-together"
  | "spring"
  | "summer";
export type SeasonMode = "automatic" | "classic";

type Season = {
  id: SeasonId;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  primary: { label: string; href: string };
  collection: string;
  collectionNote: string;
  activityIds: readonly string[];
  photo?: string;
  photoAlt?: string;
  enabled: boolean;
};

export const seasons: Record<SeasonId, Season> = {
  default: {
    id: "default",
    label: "Classic",
    eyebrow: "BEGINNER-FRIENDLY ACTIVITIES IN ANTWERP",
    title: "Turn curiosity into a hobby.",
    description:
      "Discover new hobbies, book your first experience and find people to share it with.",
    primary: { label: "Try 3 hobbies", href: "/bundles/build" },
    collection: "Explore hobbies",
    collectionNote: "Find a whole new side of you.",
    activityIds: [],
    enabled: true,
  },
  christmas: {
    id: "christmas",
    label: "Christmas",
    eyebrow: "A SEASON TO MAKE SOMETHING TOGETHER",
    title: "Turn curiosity into a hobby.",
    description:
      "Make room for a first try, a warm table and good company this winter.",
    primary: { label: "Explore hobbies", href: "/discover" },
    collection: "Cold days. Warm hobbies.",
    collectionNote: "A little making goes a long way.",
    activityIds: ["pottery", "pasta", "crochet", "photography", "boardgames"],
    photo: "/assets/seasons/christmas/hero.webp",
    photoAlt: "Three friends in winter knitwear sharing a relaxed moment",
    enabled: true,
  },
  "new-year": {
    id: "new-year",
    label: "New Year",
    eyebrow: "A FRESH START CAN BE SMALL",
    title: "New Year, New Hobby.",
    description:
      "Start with something you have always wanted to try. We'll help with the first step.",
    primary: { label: "Find your first try", href: "/discover" },
    collection: "A first try for a fresh start.",
    collectionNote: "The good part starts when you begin.",
    activityIds: ["pottery", "painting", "guitar", "yoga", "photography"],
    photo: "/assets/seasons/new-year/hero.webp",
    photoAlt:
      "Three friends with a notebook and camera, ready to try something new",
    enabled: true,
  },
  "better-together": {
    id: "better-together",
    label: "Better Together",
    eyebrow: "GOOD THINGS ARE BETTER TOGETHER",
    title: "Hobbies to share.",
    description:
      "Come as you are. Make something, try something and find your people.",
    primary: { label: "Find your crew", href: "/crews" },
    collection: "Better together.",
    collectionNote: "Good company makes a great first try.",
    activityIds: ["pottery", "pasta", "painting", "dance", "boardgames"],
    photo: "/assets/seasons/better-together/hero.webp",
    photoAlt: "Two friends shaping a ceramic bowl together",
    enabled: true,
  },
  spring: {
    id: "spring",
    label: "Spring",
    eyebrow: "A LITTLE MORE ROOM TO EXPLORE",
    title: "Turn curiosity into a hobby.",
    description: "New light, new places, new things to make and discover.",
    primary: { label: "Explore hobbies", href: "/discover" },
    collection: "Step into something new.",
    collectionNote: "Fresh air and fresh ideas, close to home.",
    activityIds: ["walk", "photography", "painting", "yoga", "bouldering"],
    photo: "/assets/seasons/spring/hero.webp",
    photoAlt: "Friends in spring clothes with a camera and blossom branches",
    enabled: true,
  },
  summer: {
    id: "summer",
    label: "Summer",
    eyebrow: "LONGER DAYS, MORE TO TRY",
    title: "Turn curiosity into a hobby.",
    description:
      "Make the most of the light. Discover a new side of Antwerp and yourself.",
    primary: { label: "Explore hobbies", href: "/discover" },
    collection: "Make the day yours.",
    collectionNote: "Little adventures, right here in Antwerp.",
    activityIds: ["walk", "photography", "yoga", "dance", "painting"],
    photo: "/assets/seasons/summer/hero.webp",
    photoAlt: "Three friends in summer clothes, one holding a camera",
    enabled: true,
  },
};

// First match wins. This order makes future overlapping campaigns deterministic.
export const seasonPriority: readonly SeasonId[] = [
  "christmas",
  "new-year",
  "better-together",
  "spring",
  "summer",
];

export function parseSeasonMode(value: string | undefined): SeasonMode {
  return value?.toLowerCase() === "classic" ? "classic" : "automatic";
}

export function isSeasonId(value: string): value is SeasonId {
  return Object.prototype.hasOwnProperty.call(seasons, value);
}

export function brusselsDate(now: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Brussels",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function automaticSeason(
  now: Date,
  disabled: ReadonlySet<SeasonId> = new Set(),
): SeasonId {
  const day = brusselsDate(now).slice(5);
  const matches: Record<Exclude<SeasonId, "default">, boolean> = {
    christmas: day >= "12-01" || day < "01-08",
    "new-year": day >= "01-08" && day < "02-01",
    "better-together": day >= "02-07" && day < "02-15",
    spring: day >= "03-01" && day < "06-01",
    summer: day >= "06-01" && day < "09-01",
  };
  return (
    seasonPriority.find(
      (id) =>
        !disabled.has(id) &&
        seasons[id].enabled &&
        matches[id as Exclude<SeasonId, "default">],
    ) || "default"
  );
}

export function resolveSeason(
  now: Date,
  mode: SeasonMode,
  preview?: SeasonId,
): SeasonId {
  if (preview && isSeasonId(preview)) return preview;
  return mode === "classic" ? "default" : automaticSeason(now);
}

export function nextBrusselsMidnight(now: Date): number {
  const [year, month, day] = brusselsDate(now).split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1))
    .toISOString()
    .slice(0, 10);
  return new Date(fromBrussels(`${next}T00:00`)).getTime();
}

export function seasonalActivities(
  state: AppState,
  id: SeasonId,
  now: Date,
): Activity[] {
  const available = state.activities.filter(
    (a) =>
      a.status === "published" &&
      a.sessions.some(
        (s) =>
          new Date(s.start) > now &&
          (state.availability[s.id] ?? s.capacity) > 0,
      ),
  );
  const requested = seasons[id].activityIds
    .map((activityId) => available.find((a) => a.id === activityId))
    .filter((a): a is Activity => Boolean(a));
  return requested.length ? requested : available.slice(0, 5);
}
