export type WardrobeCategoryId =
  | "all"
  | "tops"
  | "jackets"
  | "bottoms"
  | "dresses"
  | "shoes"
  | "accessories"
  | "other";

export type WardrobeGarmentCategory = Exclude<WardrobeCategoryId, "all">;

export type WardrobeSeasonTag = "Summer" | "Layering" | "Evening" | "Everyday";

export interface WardrobeCategoryMeta {
  id: WardrobeCategoryId;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export interface AddItemCategoryOption {
  id: WardrobeGarmentCategory;
  label: string;
  subcategories: string[];
}

export const ADD_ITEM_CATEGORIES: AddItemCategoryOption[] = [
  {
    id: "tops",
    label: "Tops / Shirts / T-shirts",
    subcategories: ["Top", "Shirt", "T-shirt", "Tank", "Blouse", "Corset"],
  },
  {
    id: "jackets",
    label: "Jackets / Hoodies",
    subcategories: ["Jacket", "Hoodie", "Blazer", "Coat", "Cardigan"],
  },
  {
    id: "bottoms",
    label: "Pants / Jeans / Skirts",
    subcategories: ["Pants", "Trousers", "Jeans", "Skirt", "Shorts"],
  },
  {
    id: "dresses",
    label: "Dresses",
    subcategories: ["Dress", "Mini Dress", "Midi Dress", "Maxi Dress"],
  },
  {
    id: "shoes",
    label: "Shoes",
    subcategories: ["Shoes", "Sneakers", "Boots", "Heels", "Sandals"],
  },
  {
    id: "accessories",
    label: "Accessories",
    subcategories: ["Bag", "Belt", "Hat", "Scarf", "Jewellery"],
  },
  {
    id: "other",
    label: "Other",
    subcategories: ["Other"],
  },
];

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeGarmentCategory;
  subcategory: string;
  colorName: string;
  swatchHex: string;
  fabric: string;
  season: WardrobeSeasonTag | string;
  image: string;
  thumbnailUrl?: string;
  pattern?: string;
  style?: string;
  occasion?: string[];
  brand?: string;
  note: string;
  tags: string[];
}

export const WARDROBE_CATEGORIES: WardrobeCategoryMeta[] = [
  {
    id: "all",
    label: "All Items",
    shortLabel: "All",
    subtitle: "A curated view of your wardrobe.",
  },
  {
    id: "tops",
    label: "Tops",
    shortLabel: "Tops",
    subtitle: "Soft drapes, lace trims, and easy everyday layers.",
  },
  {
    id: "jackets",
    label: "Jackets / Hoodies",
    shortLabel: "Jackets",
    subtitle: "Structured leather, relaxed fleece, and utility outerwear.",
  },
  {
    id: "bottoms",
    label: "Pants / Skirts",
    shortLabel: "Bottoms",
    subtitle: "Relaxed denim, fluid maxi lengths, and sharp mini silhouettes.",
  },
  {
    id: "dresses",
    label: "Dresses",
    shortLabel: "Dresses",
    subtitle: "Minimal satin slips, sheer lace, and sculpted evening cuts.",
  },
  {
    id: "shoes",
    label: "Shoes",
    shortLabel: "Shoes",
    subtitle: "From sculptural block heels to everyday canvas classics.",
  },
];

export const GARMENT_CATEGORY_COUNT = WARDROBE_CATEGORIES.filter(
  (c) => c.id !== "all",
).length;

export const WARDROBE_ITEMS: WardrobeItem[] = [
  // ── TOPS (5 items) ──
  {
    id: "top-brown-cami",
    name: "Espresso Lace-Trim Cami",
    category: "tops",
    subcategory: "Tank",
    colorName: "Espresso Brown",
    swatchHex: "#4B3A33",
    fabric: "Soft Jersey & Lace",
    season: "Summer",
    image: "/images/wardrobe/top-brown-cami.png",
    note: "Delicate scalloped lace framing a soft espresso jersey tank. Works effortlessly beneath open leather jackets or paired with faded denim.",
    tags: ["brown", "tank", "cami", "lace", "sleeveless", "espresso"],
  },
  {
    id: "top-cream-ruched",
    name: "Cream One-Shoulder Top",
    category: "tops",
    subcategory: "Draped Top",
    colorName: "Warm Cream",
    swatchHex: "#E6DFCE",
    fabric: "Stretch Viscose Jersey",
    season: "Summer",
    image: "/images/wardrobe/top-cream-ruched.png",
    note: "Asymmetric neckline with diagonal ruching that catches warm evening light. Balances wide-leg denim and tailored mini silhouettes.",
    tags: ["cream", "ivory", "white", "ruched", "one-shoulder", "draped"],
  },
  {
    id: "top-floral-corset",
    name: "Sepia Floral Corset",
    category: "tops",
    subcategory: "Corset",
    colorName: "Brown Floral",
    swatchHex: "#6D513E",
    fabric: "Printed Satin Twill",
    season: "Evening",
    image: "/images/wardrobe/top-floral-corset.png",
    note: "Fitted botanical print bustier in sepia and cream tones. Style solo for warm nights or layer cleanly over crisp denim skirts.",
    tags: ["floral", "corset", "bustier", "brown", "strapless", "sepia"],
  },
  {
    id: "top-skull-tee",
    name: "Charcoal Graphic Baby Tee",
    category: "tops",
    subcategory: "T-Shirt",
    colorName: "Washed Charcoal",
    swatchHex: "#2F2E2E",
    fabric: "Combed Cotton",
    season: "Everyday",
    image: "/images/wardrobe/top-skull-tee.png",
    note: "Fitted vintage-washed charcoal tee with tonal distressed artwork. Grounds tiered skirts or baggy indigo jeans with quiet edge.",
    tags: ["black", "charcoal", "tee", "t-shirt", "graphic", "skull"],
  },
  {
    id: "top-black-vest",
    name: "Tailored Black Waistcoat",
    category: "tops",
    subcategory: "Vest",
    colorName: "Obsidian Black",
    swatchHex: "#262629",
    fabric: "Matte Suiting Twill",
    season: "Everyday",
    image: "/images/wardrobe/top-black-vest.png",
    note: "Clean button-front waistcoat with a sharp notched hem. Brings instant structure to relaxed wide-leg jeans or black flares.",
    tags: ["black", "vest", "waistcoat", "tailored", "button", "sleeveless"],
  },

  // ── JACKETS / HOODIES (4 items) ──
  {
    id: "jacket-black-leather",
    name: "Black Leather Zip Jacket",
    category: "jackets",
    subcategory: "Jacket",
    colorName: "Jet Black",
    swatchHex: "#1D1D1F",
    fabric: "Grained Leather",
    season: "Layering",
    image: "/images/wardrobe/jacket-black-leather.png",
    note: "Relaxed collared leather jacket with subtle natural sheen. A versatile third piece that sharpens slip dresses and lace camis.",
    tags: ["black", "leather", "jacket", "zip", "collared", "outerwear"],
  },
  {
    id: "jacket-black-hoodie",
    name: "Relaxed Zip-Up Hoodie",
    category: "jackets",
    subcategory: "Hoodie",
    colorName: "Matte Black",
    swatchHex: "#222225",
    fabric: "Heavyweight Cotton Fleece",
    season: "Layering",
    image: "/images/wardrobe/jacket-black-hoodie.png",
    note: "Minimal drop-shoulder zip hoodie in dense brushed fleece. Made for rainy studio mornings layered over tanks or denim shorts.",
    tags: ["black", "hoodie", "zip", "fleece", "casual", "sweatshirt"],
  },
  {
    id: "jacket-brown-bomber",
    name: "Chocolate Leather Bomber",
    category: "jackets",
    subcategory: "Bomber",
    colorName: "Dark Chocolate",
    swatchHex: "#382722",
    fabric: "Supple Vintage Leather",
    season: "Layering",
    image: "/images/wardrobe/jacket-brown-bomber.png",
    note: "Slightly oversized bomber silhouette with ribbed cuffs and rich espresso patina. Complements cream tops and mid-wash denim.",
    tags: ["brown", "chocolate", "leather", "bomber", "jacket", "vintage"],
  },
  {
    id: "jacket-brown-canvas",
    name: "Espresso Hooded Work Jacket",
    category: "jackets",
    subcategory: "Work Jacket",
    colorName: "Dark Espresso",
    swatchHex: "#362C25",
    fabric: "Washed Cotton Canvas",
    season: "Layering",
    image: "/images/wardrobe/jacket-brown-canvas.png",
    note: "Boxy hooded canvas jacket built with practical patch pockets and soft faded texture. Ideal for breezy overcast days.",
    tags: ["brown", "espresso", "canvas", "hooded", "workwear", "jacket"],
  },

  // ── PANTS / SKIRTS (7 items) ──
  {
    id: "bottom-baggy-jeans",
    name: "Vintage Wide-Leg Jeans",
    category: "bottoms",
    subcategory: "Jeans",
    colorName: "Washed Indigo",
    swatchHex: "#62737E",
    fabric: "Rigid Cotton Denim",
    season: "Everyday",
    image: "/images/wardrobe/bottom-baggy-jeans.png",
    note: "Relaxed mid-rise wide-leg denim with soft faded whiskering. Anchor with fitted camis, waistcoats, or platform Mary Janes.",
    tags: ["jeans", "denim", "blue", "wide-leg", "baggy", "pants"],
  },
  {
    id: "bottom-black-flares",
    name: "Black Flared Trousers",
    category: "bottoms",
    subcategory: "Pants",
    colorName: "Soft Black",
    swatchHex: "#1C1C1E",
    fabric: "Sculpting Stretch Knit",
    season: "Everyday",
    image: "/images/wardrobe/bottom-black-flares.png",
    note: "Sleek pull-on knit pants cut with an elongating bell hem. Transitions smoothly from studio errands to dinner layers.",
    tags: ["black", "flares", "pants", "trousers", "knit", "yoga"],
  },
  {
    id: "bottom-brown-skirt",
    name: "Tiered Mocha Maxi Skirt",
    category: "bottoms",
    subcategory: "Maxi Skirt",
    colorName: "Warm Mocha",
    swatchHex: "#574337",
    fabric: "Lightweight Cotton Voile",
    season: "Summer",
    image: "/images/wardrobe/bottom-brown-skirt.png",
    note: "Airy gathered maxi skirt in deep mocha with tiered movement. Pair with a cream draped top or charcoal graphic tee.",
    tags: ["brown", "mocha", "maxi", "skirt", "tiered", "flowy"],
  },
  {
    id: "bottom-denim-skirt",
    name: "Vintage Denim Midi Skirt",
    category: "bottoms",
    subcategory: "Midi Skirt",
    colorName: "Faded Blue",
    swatchHex: "#5B6F82",
    fabric: "Panelled Cotton Denim",
    season: "Everyday",
    image: "/images/wardrobe/bottom-denim-skirt.png",
    note: "Flared seam-panelled denim midi with subtle vintage wash. Balances structured leather outerwear and knee-high boots.",
    tags: ["denim", "blue", "midi", "skirt", "mermaid", "vintage"],
  },
  {
    id: "bottom-black-mini",
    name: "Belted Black Mini Skirt",
    category: "bottoms",
    subcategory: "Mini Skirt",
    colorName: "Washed Black",
    swatchHex: "#242426",
    fabric: "Washed Twill Denim",
    season: "Summer",
    image: "/images/wardrobe/bottom-black-mini.png",
    note: "Low-rise pleated mini finished with a silver buckle belt. Effortless with oversized hoodies, tees, or tall boots.",
    tags: ["black", "mini", "skirt", "belted", "pleated", "denim"],
  },
  {
    id: "bottom-denim-shorts",
    name: "Classic Denim Shorts",
    category: "bottoms",
    subcategory: "Shorts",
    colorName: "Mid Indigo",
    swatchHex: "#4F6B8C",
    fabric: "Heavyweight Cotton Denim",
    season: "Summer",
    image: "/images/wardrobe/bottom-denim-shorts.png",
    note: "Relaxed mid-thigh jorts in clean indigo wash. An effortless warm-weather base for one-shoulder tops and high-top sneakers.",
    tags: ["denim", "shorts", "blue", "jorts", "summer", "indigo"],
  },
  {
    id: "bottom-skater-skirt",
    name: "Black Pleated Skater Skirt",
    category: "bottoms",
    subcategory: "Mini Skirt",
    colorName: "Ink Black",
    swatchHex: "#1E1E21",
    fabric: "Smooth Ponte Knit",
    season: "Summer",
    image: "/images/wardrobe/bottom-skater-skirt.png",
    note: "High-waisted A-line skater mini with soft structured pleats. Pairs cleanly with tailored waistcoats or Mary Jane heels.",
    tags: ["black", "skater", "skirt", "mini", "pleated", "a-line"],
  },

  // ── DRESSES (3 items) ──
  {
    id: "dress-black-maxi",
    name: "Black Satin Maxi Slip",
    category: "dresses",
    subcategory: "Maxi Dress",
    colorName: "Noir Black",
    swatchHex: "#18181A",
    fabric: "Fluid Bias-Cut Satin",
    season: "Evening",
    image: "/images/wardrobe/dress-black-maxi.png",
    note: "Sleek floor-skimming slip with slim straps and understated liquid drape. Layer beneath a leather jacket for evening edge.",
    tags: ["black", "maxi", "dress", "satin", "slip", "evening"],
  },
  {
    id: "dress-floral-mini",
    name: "Sheer Floral Lace Mini",
    category: "dresses",
    subcategory: "Mini Dress",
    colorName: "Charcoal Lace",
    swatchHex: "#2B2926",
    fabric: "Embroidered Mesh & Lining",
    season: "Evening",
    image: "/images/wardrobe/dress-floral-mini.png",
    note: "Delicate botanical lace mini finished with fine ruffled edges. Balances wonderfully with chunky brown wedges or tall boots.",
    tags: ["black", "lace", "floral", "mini", "dress", "mesh"],
  },
  {
    id: "dress-brown-halter",
    name: "Chocolate Halter Mini Dress",
    category: "dresses",
    subcategory: "Mini Dress",
    colorName: "Rich Cocoa",
    swatchHex: "#493731",
    fabric: "Brushed Stretch Jersey",
    season: "Summer",
    image: "/images/wardrobe/dress-brown-halter.png",
    note: "Sculpted waist mini with multi-strap halter neckline and flared hem. Wear solo with Mary Janes for effortless warm-day polish.",
    tags: ["brown", "cocoa", "halter", "mini", "dress", "summer"],
  },

  // ── SHOES (4 items) ──
  {
    id: "shoe-black-boots",
    name: "Black Knee-High Boots",
    category: "shoes",
    subcategory: "Boots",
    colorName: "Obsidian Leather",
    swatchHex: "#1E1E20",
    fabric: "Smooth Calf Leather",
    season: "Layering",
    image: "/images/wardrobe/shoe-black-boots.png",
    note: "Structured square-toe knee-high boots on a walkable block heel. Elongates mini skirts, slip dresses, and midi denim.",
    tags: ["black", "boots", "knee-high", "leather", "heel", "shoes"],
  },
  {
    id: "shoe-brown-maryjanes",
    name: "Espresso Mary Jane Pumps",
    category: "shoes",
    subcategory: "Heels",
    colorName: "Mahogany Brown",
    swatchHex: "#4A3127",
    fabric: "Glossy Box Leather",
    season: "Evening",
    image: "/images/wardrobe/shoe-brown-maryjanes.png",
    note: "Retro platform Mary Janes finished with chunky block heels and delicate buckle straps. Pairs beautifully with cocoa and cream tones.",
    tags: ["brown", "mary jane", "heels", "pumps", "platform", "shoes"],
  },
  {
    id: "shoe-brown-wedges",
    name: "Floral Wedge Sandals",
    category: "shoes",
    subcategory: "Sandals",
    colorName: "Chestnut Brown",
    swatchHex: "#553A2B",
    fabric: "Woven Raffia & Leather",
    season: "Summer",
    image: "/images/wardrobe/shoe-brown-wedges.png",
    note: "Warm braided wedge sandals accented with pearl-like floral embellishments. Adds texture to tiered maxi skirts and lace dresses.",
    tags: ["brown", "wedges", "sandals", "floral", "summer", "shoes"],
  },
  {
    id: "shoe-black-sneakers",
    name: "Black Canvas High-Tops",
    category: "shoes",
    subcategory: "Sneakers",
    colorName: "Black & Chalk",
    swatchHex: "#232325",
    fabric: "Heavy Cotton Canvas",
    season: "Everyday",
    image: "/images/wardrobe/shoe-black-sneakers.png",
    note: "Timeless lace-up high-tops with contrast stitching and chalk rubber soles. Grounds baggy jeans, jorts, and casual tees.",
    tags: ["black", "sneakers", "high-top", "canvas", "casual", "shoes"],
  },
];

export function getItemsByCategory(
  category: WardrobeCategoryId,
): WardrobeItem[] {
  if (category === "all") return WARDROBE_ITEMS;
  return WARDROBE_ITEMS.filter((item) => item.category === category);
}
