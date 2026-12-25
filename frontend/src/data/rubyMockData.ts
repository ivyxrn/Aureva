import {
  WARDROBE_ITEMS,
  type WardrobeGarmentCategory,
  type WardrobeItem,
} from "@/data/wardrobeItems";

export interface RubyRecommendation {
  id: string;
  name: string;
  image: string;
  reason: string;
  owned: boolean;
  retailer?: "Myntra" | "Amazon";
  categoryLabel: string;
}

export interface RubySuggestionCard {
  id: "weather" | "pair" | "outfit" | "occasion";
  title: string;
  subtitle: string;
  prompt: string;
}

export const RUBY_SUGGESTIONS: RubySuggestionCard[] = [
  {
    id: "weather",
    title: "What should I wear today?",
    subtitle: "Outfit suggestions based on the weather.",
    prompt: "What should I wear today?",
  },
  {
    id: "pair",
    title: "What should I pair this with?",
    subtitle: "Select an existing wardrobe item and find matching pieces.",
    prompt: "What should I pair this with?",
  },
  {
    id: "outfit",
    title: "Create an outfit for me.",
    subtitle: "Generate a complete outfit using available wardrobe items.",
    prompt: "Create an outfit for me.",
  },
  {
    id: "occasion",
    title: "Help me dress for an occasion.",
    subtitle: "Suggestions for college, dates, parties and other occasions.",
    prompt: "Help me dress for an occasion.",
  },
];

export const RUBY_OCCASIONS = [
  { id: "college", label: "College" },
  { id: "date", label: "Date Night" },
  { id: "party", label: "Party" },
  { id: "studio", label: "Rainy Studio Day" },
] as const;

export type RubyOccasionId = (typeof RUBY_OCCASIONS)[number]["id"];

/** Dynamic local time-aware greeting for Ruby. */
export function getTimeAwareGreeting(username: string): string {
  const hour = new Date().getHours();
  if (hour < 12) return `Good morning, ${username}!`;
  if (hour < 17) return `Good afternoon, ${username}!`;
  return `Good evening, ${username}!`;
}

// Clearly labelled frontend mock shopping discovery items (no invented live URLs).
const MOCK_SHOPPING_ITEMS: RubyRecommendation[] = [
  {
    id: "shop-terracotta-bag",
    name: "Saddle Crossbody Bag",
    image: "/images/styleboard/sb-handbag.png",
    reason:
      "Adds soft terracotta warmth against charcoal, espresso, and blue denim.",
    owned: false,
    retailer: "Myntra",
    categoryLabel: "Bag",
  },
  {
    id: "shop-hooded-trench",
    name: "Stone Hooded Trench",
    image: "/images/boards/rain-trench.png",
    reason:
      "A lightweight weather-ready layer built for breezy, damp days.",
    owned: false,
    retailer: "Myntra",
    categoryLabel: "Outerwear",
  },
  {
    id: "shop-leather-belt",
    name: "Chocolate Brass-Buckle Belt",
    image: "/images/boards/earth-belt.png",
    reason:
      "Defines high-waisted trousers and midi skirts with warm hardware.",
    owned: false,
    retailer: "Amazon",
    categoryLabel: "Accessory",
  },
  {
    id: "shop-striped-scarf",
    name: "Navy & Cream Knit Scarf",
    image: "/images/boards/rain-scarf.png",
    reason:
      "Softens outerwear collars and brings effortless texture in cooler air.",
    owned: false,
    retailer: "Amazon",
    categoryLabel: "Accessory",
  },
  {
    id: "shop-minimal-watch",
    name: "Saddle Leather Wristwatch",
    image: "/images/boards/earth-watch.png",
    reason:
      "Minimal brushed gold finishing ties neutral day-to-evening outfits together.",
    owned: false,
    retailer: "Amazon",
    categoryLabel: "Accessory",
  },
  {
    id: "shop-rain-boots",
    name: "Cream Waterproof Boots",
    image: "/images/boards/rain-boots.png",
    reason:
      "A practical light-toned boot for rainy commutes without losing polish.",
    owned: false,
    retailer: "Myntra",
    categoryLabel: "Footwear",
  },
];

function byId(id: string): WardrobeItem {
  return (
    WARDROBE_ITEMS.find((item) => item.id === id) ?? WARDROBE_ITEMS[0]!
  );
}

function ownedRec(item: WardrobeItem, reason: string): RubyRecommendation {
  return {
    id: item.id,
    name: item.name,
    image: item.image,
    reason,
    owned: true,
    categoryLabel: item.subcategory,
  };
}

/** Sample weather-aware outfit (uses Dashboard's sample 24°C · Light rain preview). */
export function getWeatherOutfitRecommendation(): {
  intro: string;
  items: RubyRecommendation[];
} {
  return {
    intro:
      "Based on today's sample forecast (24°C, light rain, 78% humidity), I'd keep your base breathable and finish with protective layers and grounded footwear:",
    items: [
      ownedRec(
        byId("top-cream-ruched"),
        "Breathable draped jersey keeps you comfortable in warm humidity.",
      ),
      ownedRec(
        byId("bottom-baggy-jeans"),
        "Relaxed mid-wash denim drapes easily without clinging on damp days.",
      ),
      ownedRec(
        byId("jacket-brown-canvas"),
        "Structured cotton canvas blocks light drizzle and adds rich espresso tone.",
      ),
      ownedRec(
        byId("shoe-black-boots"),
        "Block-heel leather boots handle wet pavements while elevating the silhouette.",
      ),
      MOCK_SHOPPING_ITEMS[1]!, // Stone Hooded Trench (Myntra mock)
      MOCK_SHOPPING_ITEMS[5]!, // Cream Waterproof Boots (Myntra mock)
    ],
  };
}

const CURATED_OUTFITS = [
  {
    title: "Warm Espresso Evening",
    intro:
      "Here is a tonal evening outfit pulled directly from your wardrobe, anchored with soft structure and subtle warmth:",
    items: [
      ownedRec(
        byId("dress-brown-halter"),
        "Rich cocoa halter cut gives effortless sculpted movement.",
      ),
      ownedRec(
        byId("jacket-black-leather"),
        "Balances the mini silhouette with crisp glossy leather texture.",
      ),
      ownedRec(
        byId("shoe-brown-maryjanes"),
        "Platform Mary Janes echo the espresso palette with comfortable height.",
      ),
      MOCK_SHOPPING_ITEMS[0]!, // Saddle Crossbody Bag (Myntra mock)
    ],
  },
  {
    title: "Off-Duty Studio Layers",
    intro:
      "I built an easy monochrome-and-denim look from pieces you already own for a relaxed, put-together day:",
    items: [
      ownedRec(
        byId("top-black-vest"),
        "Sharp tailored waistcoat creates clean structure without heavy layers.",
      ),
      ownedRec(
        byId("bottom-denim-skirt"),
        "Faded seam-panelled denim adds vintage movement and contrast.",
      ),
      ownedRec(
        byId("shoe-black-sneakers"),
        "Keeps the outfit effortless and grounded for walking all afternoon.",
      ),
      MOCK_SHOPPING_ITEMS[2]!, // Chocolate Brass-Buckle Belt (Amazon mock)
    ],
  },
  {
    title: "Romantic Texture Mix",
    intro:
      "Here's a soft-meets-structured pairing blending sheer lace with relaxed everyday denim:",
    items: [
      ownedRec(
        byId("top-brown-cami"),
        "Delicate scalloped lace neckline keeps the upper silhouette light.",
      ),
      ownedRec(
        byId("bottom-brown-skirt"),
        "Tiered mocha voile brings airy movement for warm afternoons.",
      ),
      ownedRec(
        byId("shoe-brown-wedges"),
        "Braided wedge sandals pull the warm sepia and cocoa tones together.",
      ),
      MOCK_SHOPPING_ITEMS[4]!, // Saddle Leather Wristwatch (Amazon mock)
    ],
  },
];

export function getCuratedOutfit(seedIndex: number): {
  title: string;
  intro: string;
  items: RubyRecommendation[];
} {
  return CURATED_OUTFITS[seedIndex % CURATED_OUTFITS.length]!;
}

export function getOccasionRecommendation(occasion: RubyOccasionId): {
  intro: string;
  items: RubyRecommendation[];
} {
  switch (occasion) {
    case "college":
      return {
        intro:
          "For an effortless college day, I picked easy breathable pieces that stay comfortable from morning lectures to coffee runs:",
        items: [
          ownedRec(
            byId("top-skull-tee"),
            "Relaxed vintage-washed tee brings personality without feeling overdone.",
          ),
          ownedRec(
            byId("bottom-baggy-jeans"),
            "Roomy wide-leg denim keeps movement easy all day long.",
          ),
          ownedRec(
            byId("jacket-black-hoodie"),
            "Easy zip fleece to slip on in cool classrooms or rainy commutes.",
          ),
          ownedRec(
            byId("shoe-black-sneakers"),
            "Classic canvas high-tops handle campus walks with ease.",
          ),
          MOCK_SHOPPING_ITEMS[0]!, // Myntra bag
        ],
      };
    case "date":
      return {
        intro:
          "For date night, I paired fluid evening texture with soft tonal footwear and a refined outer layer:",
        items: [
          ownedRec(
            byId("dress-black-maxi"),
            "Bias-cut satin creates a quiet, elongating evening silhouette.",
          ),
          ownedRec(
            byId("jacket-brown-bomber"),
            "Warm chocolate leather draped over the shoulders softens the noir slip.",
          ),
          ownedRec(
            byId("shoe-brown-maryjanes"),
            "Polished mahogany heels bring subtle warmth and poise.",
          ),
          MOCK_SHOPPING_ITEMS[4]!, // Amazon watch
          MOCK_SHOPPING_ITEMS[0]!, // Myntra bag
        ],
      };
    case "party":
      return {
        intro:
          "For a party, let texture lead — subtle sheen, sheer lace, and confident block heels:",
        items: [
          ownedRec(
            byId("dress-floral-mini"),
            "Sheer embroidered lace gives effortless evening dimension.",
          ),
          ownedRec(
            byId("jacket-black-leather"),
            "Sharpens the romantic lace mini with understated edge.",
          ),
          ownedRec(
            byId("shoe-black-boots"),
            "Knee-high block heels frame mini lengths cleanly and dance easily.",
          ),
          MOCK_SHOPPING_ITEMS[0]!, // Myntra bag
        ],
      };
    case "studio":
      return {
        intro:
          "For a rainy studio day, I balanced monochrome polish with protective outer layers:",
        items: [
          ownedRec(
            byId("top-cream-ruched"),
            "Bright warm ivory lifts overcast lighting near the face.",
          ),
          ownedRec(
            byId("bottom-black-flares"),
            "Sleek sculpting knit trousers feel comfortable yet composed.",
          ),
          ownedRec(
            byId("jacket-brown-canvas"),
            "Washed canvas layer shields lightly against passing showers.",
          ),
          ownedRec(
            byId("shoe-black-boots"),
            "Elevated block heels stay steady on wet studio streets.",
          ),
          MOCK_SHOPPING_ITEMS[3]!, // Amazon scarf
        ],
      };
  }
}

/** Pair a selected wardrobe item with complementary owned pieces + mock shopping add-ons. */
export function getMatchesForWardrobeItem(selected: WardrobeItem): {
  intro: string;
  items: RubyRecommendation[];
} {
  const complementaryCats: WardrobeGarmentCategory[] =
    selected.category === "tops"
      ? ["bottoms", "jackets", "shoes"]
      : selected.category === "bottoms"
        ? ["tops", "jackets", "shoes"]
        : selected.category === "jackets"
          ? ["tops", "bottoms", "shoes"]
          : selected.category === "dresses"
            ? ["jackets", "shoes"]
            : ["bottoms", "tops", "jackets"];

  const ownedMatches: RubyRecommendation[] = [];
  for (const cat of complementaryCats) {
    const candidates = WARDROBE_ITEMS.filter((w) => w.category === cat);
    // Prefer matching season or warm/neutral harmony
    const scored = [...candidates].sort((a, b) => {
      const aScore =
        (a.season === selected.season ? 2 : 0) +
        (a.season === "Everyday" || a.season === "Layering" ? 1 : 0);
      const bScore =
        (b.season === selected.season ? 2 : 0) +
        (b.season === "Everyday" || b.season === "Layering" ? 1 : 0);
      return bScore - aScore;
    });
    const pick = scored[0];
    if (pick) {
      ownedMatches.push(
        ownedRec(
          pick,
          pick.season === selected.season
            ? `Matches the ${selected.season.toLowerCase()} mood and complements ${selected.colorName.toLowerCase()} tones.`
            : `Creates effortless ${pick.fabric.toLowerCase()} contrast with your ${selected.subcategory.toLowerCase()}.`,
        ),
      );
    }
  }

  // Pick 2 non-repeating complementary mock shopping suggestions
  const shopPicks =
    selected.season === "Summer"
      ? [MOCK_SHOPPING_ITEMS[0]!, MOCK_SHOPPING_ITEMS[2]!]
      : selected.season === "Layering"
        ? [MOCK_SHOPPING_ITEMS[3]!, MOCK_SHOPPING_ITEMS[1]!]
        : [MOCK_SHOPPING_ITEMS[4]!, MOCK_SHOPPING_ITEMS[0]!];

  return {
    intro: `Great choice — here's how I'd style your ${selected.name} using pieces from your wardrobe, plus two complementary discovery ideas:`,
    items: [...ownedMatches, ...shopPicks],
  };
}

/** Lightweight keyword-aware response generator for free-text chat inputs. */
export function getRubyReplyForText(
  text: string,
  outfitSeed: number,
): {
  intro: string;
  items?: RubyRecommendation[];
  openWardrobePicker?: boolean;
  openOccasionPicker?: boolean;
} {
  const q = text.toLowerCase();

  if (q.includes("pair") || q.includes("match") || q.includes("with this")) {
    return {
      intro:
        "I'd love to build around a piece you already own. Choose any item from your wardrobe below and I'll curate matching pairings:",
      openWardrobePicker: true,
    };
  }
  if (q.includes("weather") || q.includes("today") || q.includes("rain")) {
    return getWeatherOutfitRecommendation();
  }
  if (q.includes("college") || q.includes("class") || q.includes("campus")) {
    return getOccasionRecommendation("college");
  }
  if (q.includes("date") || q.includes("dinner")) {
    return getOccasionRecommendation("date");
  }
  if (q.includes("party") || q.includes("night out") || q.includes("club")) {
    return getOccasionRecommendation("party");
  }
  if (q.includes("occasion") || q.includes("event")) {
    return {
      intro:
        "Of course! Pick an occasion below and I'll pull together an outfit from your archive:",
      openOccasionPicker: true,
    };
  }
  if (q.includes("outfit") || q.includes("create") || q.includes("look")) {
    return getCuratedOutfit(outfitSeed);
  }

  // Match any keyword against actual wardrobe items
  const matched = WARDROBE_ITEMS.filter((item) =>
    `${item.name} ${item.subcategory} ${item.colorName} ${item.fabric} ${item.tags.join(" ")}`
      .toLowerCase()
      .includes(q.split(/\s+/).find((w) => w.length >= 4) ?? "__none__"),
  );

  if (matched.length > 0) {
    const primary = matched[0]!;
    return getMatchesForWardrobeItem(primary);
  }

  return {
    intro:
      "I'm running in frontend preview mode right now while my live AI brain connects later. Try asking about today's weather, college or date-night looks, or pick an item from your wardrobe to pair — here's a quick curated edit in the meantime:",
    items: getCuratedOutfit(outfitSeed).items,
  };
}
