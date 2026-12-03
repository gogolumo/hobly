import type { Category } from "./types";
export const categories: Category[] = [
  {
    id: "art",
    name: "Art & Creative",
    short: "Art &\nCreative",
    color: "#b08bdf",
    image: "art",
    description: "Make a little beautiful mess.",
  },
  {
    id: "cooking",
    name: "Cooking & Food",
    short: "Cooking\n& Food",
    color: "#ffc52c",
    image: "cooking",
    description: "Something delicious starts here.",
  },
  {
    id: "crafts",
    name: "Crafts & DIY",
    short: "Crafts &\nDIY",
    color: "#ec99c1",
    image: "crafts",
    description: "Good things take a little making.",
  },
  {
    id: "music",
    name: "Music & Audio",
    short: "Music\n& Audio",
    color: "#9394df",
    image: "music",
    description: "Find your own kind of rhythm.",
  },
  {
    id: "movement",
    name: "Sports & Movement",
    short: "Sports &\nMovement",
    color: "#bbd24d",
    image: "movement",
    description: "Move a little. Feel a lot.",
  },
  {
    id: "nature",
    name: "Nature & Outdoors",
    short: "Nature\n& Outdoors",
    color: "#83b8ed",
    image: "nature",
    description: "A breath of fresh possibility.",
  },
  {
    id: "photography",
    name: "Photography",
    short: "Photography",
    color: "#e4b692",
    image: "art",
    description: "See your city through a new lens.",
  },
  {
    id: "dance",
    name: "Dance",
    short: "Dance",
    color: "#f5ad91",
    image: "movement",
    description: "A first step into something new.",
  },
  {
    id: "technology",
    name: "Technology",
    short: "Technology",
    color: "#a9c5e1",
    image: "music",
    description: "Build the thing you imagined.",
  },
  {
    id: "social",
    name: "Social Activities",
    short: "Social\nActivities",
    color: "#d2bde5",
    image: "cooking",
    description: "Find your kind of people.",
  },
];
export const pricing = {
  discovery: 3999,
  extended: 7499,
  commission: 0.15,
  introductory: 1499,
  standard: 3999,
};
export const money = (cents: number) => {
  const amount = Math.abs(Math.round(cents));
  const euros = Math.floor(amount / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${cents < 0 ? "-" : ""}€${euros}.${String(amount % 100).padStart(2, "0")}`;
};
export const dateLabel = (iso: string, short = false) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Brussels",
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(!short ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
export const blankCart = { kind: "single" as const, items: [] };
