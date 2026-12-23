import type { RailGarment } from "@/components/ui/product-rail-gallery";

/**
 * Curated garments displayed on AUREVA's interactive hanging rail.
 * Purely visual showcase — no prices, price tags, or purchasing fields.
 * Ordered so adjacent pieces alternate both silhouette and colour family.
 */
export const RAIL_GARMENTS: RailGarment[] = [
  {
    id: "soren-column-obsidian",
    name: "Column Midi Dress · Obsidian",
    description:
      "Structured Belgian linen silhouette with a clean square neckline and quiet vertical drape.",
    color: "#1E1D1B",
    details: ["Midi Dress", "Washed Linen", "Tailored Column"],
    image: "/images/garments/soren-dress-front.png",
  },
  {
    id: "lyra-shirt-powder-blue",
    name: "Poplin Shirt · Powder Blue",
    description:
      "Crisp long-staple cotton poplin cut with a concealed placket and elongated sculpted cuffs.",
    color: "#8EB4CE",
    details: ["Tailored Shirt", "Cotton Poplin", "Concealed Placket"],
    image: "/images/garments/lyra-top-powder-blue.png",
  },
  {
    id: "kora-tee-mustard",
    name: "Boxy Heavyweight Tee · Mustard",
    description:
      "Dense organic cotton jersey in warm ochre mustard with dropped shoulders and a bound rib collar.",
    color: "#C49238",
    details: ["Oversized Tee", "Organic Cotton", "Relaxed Drape"],
    image: "/images/garments/kora-tee-mustard.png",
  },
  {
    id: "nocturne-hoodie-burgundy",
    name: "Loopback Hoodie · Burgundy",
    description:
      "Garment-dyed heavyweight cotton fleece in deep burgundy with a structured double-layer hood.",
    color: "#6B2731",
    details: ["Heavyweight Hoodie", "Brushed Fleece", "Garment-Dyed"],
    image: "/images/garments/nocturne-hoodie-front.png",
  },
  {
    id: "celeste-knit-forest",
    name: "Fine-Rib Knit · Forest Green",
    description:
      "Merino-silk vertical rib knit shaped with a graceful shallow boat neck and sleek sleeves.",
    color: "#2A5642",
    details: ["Ribbed Knitwear", "Merino-Silk", "Boat Neckline"],
    image: "/images/garments/celeste-top-forest.png",
  },
  {
    id: "kora-tee-bone",
    name: "Boxy Heavyweight Tee · Warm Bone",
    description:
      "An airy off-white essential milled for clean structure and effortless daily layering.",
    color: "#EDE8DE",
    details: ["Oversized Tee", "Organic Cotton", "Everyday Layer"],
    image: "/images/garments/kora-tee-front.png",
  },
  {
    id: "marlow-hoodie-lavender",
    name: "Studio Hoodie · Lavender",
    description:
      "Muted lilac fleece pullover pared back to clean lines, generous volume, and wide ribbed trims.",
    color: "#A894BE",
    details: ["Oversized Hoodie", "Loopback Fleece", "Minimal Neckline"],
    image: "/images/garments/marlow-hoodie-lavender.png",
  },
  {
    id: "soren-column-rust",
    name: "Column Midi Dress · Rust",
    description:
      "Warm terracotta rust linen balancing architectural bodice seams with natural movement.",
    color: "#A6543E",
    details: ["Midi Dress", "Garment-Dyed Linen", "Square Neckline"],
    image: "/images/garments/soren-dress-rust.png",
  },
  {
    id: "lyra-shirt-chalk",
    name: "Poplin Shirt · Crisp Chalk",
    description:
      "Ivory cotton button-down engineered for sharp structure under knitwear or worn open.",
    color: "#F5F2EC",
    details: ["Tailored Shirt", "Long-Staple Cotton", "Elongated Cuffs"],
    image: "/images/garments/lyra-top-front.png",
  },
  {
    id: "celeste-knit-navy",
    name: "Fine-Rib Knit · Deep Navy",
    description:
      "Midnight navy merino-silk long sleeve that bridges understated tailoring and casual ease.",
    color: "#2C3E5C",
    details: ["Ribbed Knitwear", "Fine Rib", "Lightweight Warmth"],
    image: "/images/garments/celeste-top-navy.png",
  },
];
