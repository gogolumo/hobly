import type { Activity, Database } from "./types";
export function seed(
  now = new Date(process.env.HOBLY_TEST_NOW || Date.now()),
): Database {
  const next = (days: number, hour = 17) => {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() + days);
    d.setUTCHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  const rows = [
    [
      "pottery",
      "Shape your first pottery bowl",
      "art",
      "Pottery",
      "Zuid",
      "Volkstraat 22",
      "English",
      16,
      90,
      1800,
      "pottery",
      "Learn to centre clay and shape a small bowl on the wheel. An instructor guides you through each step; your fired piece can be collected later.",
      ["Clothes you can get clay on", "A hair tie, if you need one"],
      ["Clay, tools and an apron", "Your fired piece to collect later"],
    ],
    [
      "pasta",
      "Fresh pasta, made by you",
      "cooking",
      "Pasta making",
      "Berchem",
      "Driekoningenstraat 56",
      "English",
      16,
      120,
      2000,
      "cooking-photo",
      "Mix and roll fresh pasta dough, cut tagliatelle and share a meal with the group. Ingredients, equipment and an apron are provided.",
      ["Closed-toe shoes", "A container for leftovers"],
      ["All ingredients and equipment", "Apron and a shared meal"],
    ],
    [
      "painting",
      "Your first brush with colour",
      "art",
      "Painting",
      "Centrum",
      "Lange Koepoortstraat 18",
      "Dutch",
      16,
      90,
      1500,
      "painting",
      "Learn basic acrylic techniques and paint your own canvas in a guided studio session. Paint, brushes, canvas and an apron are provided.",
      ["Clothes you can paint in"],
      ["Paint, brushes and a canvas", "A protective apron"],
    ],
    [
      "crochet",
      "One loop at a time",
      "crafts",
      "Crochet",
      "Zuid",
      "Kloosterstraat 83",
      "English",
      16,
      90,
      1200,
      "crafts-photo",
      "Learn the basic stitches and begin a small crochet project to take home. Yarn, a hook and a beginner pattern are provided.",
      ["No equipment needed"],
      ["Yarn and a crochet hook", "A beginner pattern to keep"],
    ],
    [
      "guitar",
      "Play your first guitar chords",
      "music",
      "Guitar",
      "Borgerhout",
      "Turnhoutsebaan 84",
      "Dutch",
      16,
      60,
      1500,
      "music-photo",
      "Learn a few easy chords and play with a small beginner group. An acoustic guitar and chord sheets are provided.",
      ["Comfortable clothes"],
      ["An acoustic guitar", "Chord sheets to take home"],
    ],
    [
      "yoga",
      "A softer start to your weekend",
      "movement",
      "Yoga",
      "Zuid",
      "Amerikalei 42",
      "English",
      16,
      60,
      1000,
      "yoga",
      "Try gentle poses and breathing exercises in a beginner yoga session. A mat and props are provided, with options for different comfort levels.",
      ["Comfortable clothes", "A water bottle"],
      ["A yoga mat and props", "A calm beginner-friendly space"],
    ],
    [
      "walk",
      "Explore nature in Antwerp",
      "nature",
      "Nature walks",
      "Linkeroever",
      "Frederik van Eedenplein 1",
      "English",
      16,
      90,
      800,
      "nature-photo",
      "Take a guided nature walk in Antwerp and learn to spot local birds and plants. Bring walking shoes, water and a weatherproof jacket.",
      ["Walking shoes", "A weatherproof jacket", "Water"],
      ["A local nature guide", "A pocket spotting checklist"],
    ],
    [
      "photography",
      "Photograph Antwerp on foot",
      "photography",
      "Photography",
      "Centrum",
      "Grote Markt 1",
      "English",
      16,
      90,
      1600,
      "photography",
      "Practise composition and simple camera settings on a guided walk through the old city. Bring a phone or camera and comfortable shoes.",
      ["A phone or camera", "Comfortable walking shoes"],
      ["A printed creative prompt card", "Practical photography guidance"],
    ],
    [
      "bouldering",
      "Your first climb starts here",
      "movement",
      "Bouldering",
      "Berchem",
      "Uitbreidingstraat 86",
      "English",
      18,
      90,
      1800,
      "climbing",
      "Learn basic bouldering movement and safe landings with other beginners. Climbing shoes, chalk and coaching are provided.",
      ["Stretchy sportswear", "A water bottle"],
      ["Climbing shoes and chalk", "Safety introduction and coaching"],
    ],
    [
      "dance",
      "Find your feet. Feel the beat.",
      "dance",
      "Dance",
      "Borgerhout",
      "Eliaertsstraat 16",
      "Dutch",
      16,
      60,
      1200,
      "dance",
      "Try beginner contemporary dance exercises in a guided studio class. Wear clean trainers and clothes you can move in.",
      ["Clean trainers", "Clothes you can move in"],
      ["A welcoming dance studio", "Step-by-step guidance"],
    ],
    [
      "coding",
      "Build your first website",
      "technology",
      "Creative coding",
      "Centrum",
      "Kipdorp 12",
      "English",
      16,
      120,
      1800,
      "technology",
      "Turn a blank screen into something you made. Explore the basics of HTML and CSS in a relaxed creative workshop.",
      ["A charged laptop"],
      ["Wi-Fi and learning materials", "A project you can keep building"],
    ],
    [
      "boardgames",
      "Good games, new faces",
      "social",
      "Board games",
      "Centrum",
      "Sint-Jacobsmarkt 30",
      "English",
      18,
      120,
      800,
      "social",
      "A friendly table, a good game and zero awkward introductions. We will teach the rules and help everyone settle in.",
      ["Just bring yourself"],
      [
        "A selection of beginner-friendly games",
        "A host to explain every game",
      ],
    ],
  ] as const;
  const activities: Activity[] = rows.map((r, i) => ({
    id: r[0],
    slug: r[0],
    title: r[1],
    category: r[2],
    hobby: r[3],
    district: r[4],
    address: r[5] + ", Antwerp, Belgium",
    language: r[6],
    minAge: r[7],
    duration: r[8],
    price: r[9],
    image: r[10],
    description: r[11],
    bring: [...r[12]],
    included: [...r[13]],
    providerId: i % 3 === 0 ? "provider-2" : "provider",
    status: "published",
    sessions: [0, 1, 2].map((n) => ({
      id: `${r[0]}-${n}`,
      start: next(3 + i + n * 7, 16 + (i % 3)),
      capacity: n === 2 ? 0 : n === 1 ? 1 : 8,
    })),
  }));
  const profiles = (
    [
      ["customer", "Alex", "alex@demo.hobly", "2007-04-12", "customer"],
      ["under18", "Jamie", "jamie@demo.hobly", "2010-04-12", "customer"],
      ["other", "Sam", "sam@demo.hobly", "2005-04-12", "customer"],
      ["provider", "Robin", "robin@demo.hobly", "1995-03-10", "provider"],
      ["provider-2", "Lou", "lou@demo.hobly", "1993-03-10", "provider"],
      ["admin", "Morgan", "morgan@demo.hobly", "1990-08-15", "admin"],
    ] as const
  ).map(([id, name, email, birthDate, role]) => ({
    id,
    name,
    email,
    birthDate,
    role,
    status: "active" as const,
    favorites: [],
    plan: "free" as const,
  }));
  const crews = [
    {
      id: "slow-runners",
      title: "The slow Sunday club",
      category: "movement",
      district: "Zuid",
      description:
        "Easy pace, fresh air, good company. Meet at the park entrance for a relaxed beginner run. Walking breaks very welcome.",
      image: "crew-running",
      date: next(5, 9),
      capacity: 8,
      members: ["other"],
      ownerId: "other",
      status: "active" as const,
    },
    {
      id: "creative",
      title: "Creative company",
      category: "art",
      district: "Centrum",
      description:
        "Join a guided painting afternoon with other beginners. Materials are provided; bring clothes you can paint in.",
      image: "crew-creative",
      date: next(6, 13),
      capacity: 6,
      members: ["other"],
      ownerId: "other",
      status: "active" as const,
    },
    {
      id: "climbers",
      title: "First-time climbers",
      category: "movement",
      district: "Berchem",
      description:
        "Trying the wall for the first time? You are in good company. We meet at the venue and learn together. Book your lesson separately.",
      image: "crew-climbing",
      date: next(7, 16),
      capacity: 6,
      members: ["other"],
      ownerId: "other",
      status: "active" as const,
    },
    {
      id: "cooks",
      title: "The supper starters",
      category: "cooking",
      district: "Berchem",
      description:
        "Meet other curious home cooks before your pasta lesson. Activity tickets are booked separately.",
      image: "cooking-photo",
      date: next(8, 16),
      capacity: 6,
      members: ["other"],
      ownerId: "other",
      status: "active" as const,
    },
    {
      id: "music-makers",
      title: "A few good chords",
      category: "music",
      district: "Borgerhout",
      description:
        "A friendly group of first-time guitarists finding their rhythm together.",
      image: "music-photo",
      date: next(9, 16),
      capacity: 1,
      members: ["other"],
      ownerId: "other",
      status: "active" as const,
    },
  ];
  return {
    version: 1,
    seededAt: now.toISOString(),
    profiles,
    sessions: {},
    activities,
    bookings: [],
    crews,
    reports: [],
    audit: [],
    providers: [
      { id: "provider", name: "The Curious Studio · demo", verified: false },
      { id: "provider-2", name: "Made for Mondays · demo", verified: false },
    ],
    stripeEvents: [],
  };
}

/** Update only untouched fixture copy in an existing local demo store. */
export function migrateDemoCopy(db: Database): void {
  const previous: Record<string, [string, string]> = {
    pottery: [
      "A little clay, a lot of possibility",
      "Get your hands messy and your mind quiet. Learn to shape a small bowl on the wheel, with a friendly guide right beside you.",
    ],
    pasta: [
      "Fresh pasta, made by you",
      "Flour, a few eggs, and your own two hands. Roll fresh tagliatelle and share your very first homemade pasta with the group.",
    ],
    painting: [
      "Your first brush with colour",
      "No perfect lines required. Try expressive acrylic painting in a sunny studio and leave with a canvas that is completely yours.",
    ],
    crochet: [
      "One loop at a time",
      "Discover the surprisingly soothing rhythm of crochet. Learn the basics and start a colourful little project to take home.",
    ],
    guitar: [
      "Make your first little melody",
      "Never held a guitar? Perfect. Learn a few easy chords and play along with a small, welcoming group.",
    ],
    yoga: [
      "A softer start to your weekend",
      "Stretch, breathe and find a little space for yourself. A gentle introduction to yoga, with plenty of options for every body.",
    ],
    walk: [
      "Find a little wild in the city",
      "Explore the quiet side of Antwerp on a guided nature walk. Notice the birds, leaves and little things you usually pass by.",
    ],
    photography: [
      "See Antwerp a little differently",
      "Find the light in familiar streets. Learn composition and simple camera settings on a relaxed walk through the old city.",
    ],
    bouldering: [
      "Your first climb starts here",
      "Small steps, a little courage, a big grin. Learn how to climb and land safely with other absolute beginners.",
    ],
    dance: [
      "Find your feet. Feel the beat.",
      "Shake off the nerves in a friendly introduction to contemporary dance. We will take it one easy step at a time.",
    ],
    coding: [
      "Build your first tiny website",
      "Turn a blank screen into something you made. Explore the basics of HTML and CSS in a relaxed creative workshop.",
    ],
    boardgames: [
      "Good games, new faces",
      "A friendly table, a good game and zero awkward introductions. We will teach the rules and help everyone settle in.",
    ],
  };
  const current = seed();
  for (const activity of db.activities) {
    const old = previous[activity.id];
    const next = current.activities.find(
      (candidate) => candidate.id === activity.id,
    );
    if (!old || !next) continue;
    if (activity.title === old[0]) activity.title = next.title;
    if (activity.description === old[1])
      activity.description = next.description;
    if (
      activity.id === "crochet" &&
      activity.bring.length === 1 &&
      activity.bring[0] === "Just yourself and a little curiosity"
    )
      activity.bring = [...next.bring];
  }
  const oldCrew = db.crews.find((crew) => crew.id === "creative");
  const newCrew = current.crews.find((crew) => crew.id === "creative");
  if (oldCrew && newCrew) {
    if (oldCrew.title === "A little creative company")
      oldCrew.title = newCrew.title;
    if (
      oldCrew.description ===
      "Bring your curiosity and join an easy afternoon of painting together. All levels welcome, especially complete beginners."
    )
      oldCrew.description = newCrew.description;
  }
}
