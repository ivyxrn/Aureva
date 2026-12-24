import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, X } from "lucide-react";

interface StylePiece {
  id: string;
  label: string;
  category: string;
  palette: string;
  swatchHex: string;
  description: string;
  /** Photorealistic transparent PNG cutout */
  image: string;
  slot: {
    top: string;
    left: string;
    width: string;
    height: string;
    zIndex: number;
    rotate?: number;
    depth: number;
    dur: string;
    delay: string;
    hook?: boolean;
    hotspotPos: string;
    labelPos: string;
  };
}

interface StyleBoardEdit {
  id: string;
  name: string;
  items: StylePiece[];
}

const STYLE_EDITS: StyleBoardEdit[] = [
  // ── SLIDE 1: Warm Terracotta (all genuine photorealistic transparent cutouts) ──
  {
    id: "warm-terracotta",
    name: "Warm Terracotta",
    items: [
      {
        id: "trench-blazer",
        label: "The Everyday Trench",
        category: "Outerwear",
        palette: "Camel Beige",
        swatchHex: "#C9A57C",
        description:
          "A softly structured double-breasted wool-gabardine layer that sharpens relaxed cotton tees and balances warm terracotta tailoring.",
        image: "/images/styleboard/sb-trench.png",
        slot: {
          top: "5%",
          left: "3%",
          width: "39%",
          height: "62%",
          zIndex: 20,
          depth: 22,
          dur: "7.8s",
          delay: "-0.4s",
          hook: true,
          hotspotPos: "right-[14%] bottom-[26%]",
          labelPos: "left-1/2 -bottom-3 -translate-x-1/2",
        },
      },
      {
        id: "terracotta-bag",
        label: "The Weekend Edit",
        category: "Bag",
        palette: "Muted Terracotta",
        swatchHex: "#B85E3D",
        description:
          "A smooth round saddle crossbody suspended effortlessly from its curved strap — adds quiet warmth and shape to neutral looks.",
        image: "/images/styleboard/sb-handbag.png",
        slot: {
          top: "3%",
          left: "44%",
          width: "23%",
          height: "41%",
          zIndex: 18,
          depth: 28,
          dur: "6.4s",
          delay: "-2.1s",
          hook: true,
          hotspotPos: "right-[6%] bottom-[16%]",
          labelPos: "left-1/2 -bottom-4 -translate-x-1/2",
        },
      },
      {
        id: "rust-trousers",
        label: "Tailored Essentials",
        category: "Trousers",
        palette: "Rust Linen",
        swatchHex: "#AE583B",
        description:
          "High-waisted pleated wide-leg trousers with rolled cuffs. Pair with crisp cream jersey for effortless, lengthened proportion.",
        image: "/images/styleboard/sb-trousers.png",
        slot: {
          top: "24%",
          left: "69%",
          width: "28%",
          height: "68%",
          zIndex: 19,
          depth: 18,
          dur: "8.4s",
          delay: "-3.6s",
          hook: true,
          hotspotPos: "right-[12%] top-[54%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
      {
        id: "cream-tee",
        label: "Soft Foundations",
        category: "Top",
        palette: "Warm Cream",
        swatchHex: "#EDE7DC",
        description:
          "Dense organic cotton crew-neck cut with a relaxed boxy drape — the calm anchor tying structured coats and colour-forward bottoms together.",
        image: "/images/garments/kora-tee-front.png",
        slot: {
          top: "44%",
          left: "40%",
          width: "29%",
          height: "46%",
          zIndex: 22,
          depth: 26,
          dur: "7.2s",
          delay: "-1.5s",
          hook: true,
          hotspotPos: "right-[14%] bottom-[22%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
      {
        id: "minimal-sneakers",
        label: "Easy Stride",
        category: "Footwear",
        palette: "Chalk & Sage",
        swatchHex: "#E8E2D8",
        description:
          "Clean low-profile leather sneakers grounding tailored silhouettes for long studio days and effortless movement.",
        image: "/images/showroom/showroom-sneakers.png",
        slot: {
          top: "68%",
          left: "5%",
          width: "34%",
          height: "28%",
          zIndex: 24,
          rotate: -6,
          depth: 32,
          dur: "6.9s",
          delay: "-2.8s",
          hotspotPos: "right-[6%] bottom-[18%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
    ],
  },

  // ── SLIDE 2: Earthy Tones (5 distinct non-repeating items) ──
  {
    id: "earthy-tones",
    name: "Earthy Tones",
    items: [
      {
        id: "m-olive-shirt",
        label: "Olive Button-Down",
        category: "Shirt",
        palette: "Muted Olive",
        swatchHex: "#5C6648",
        description:
          "Crisp cotton button-down in deep botanical olive with a clean concealed placket and structured cuffs.",
        image: "/images/styleboard/s2-olive-shirt.png",
        slot: {
          top: "7%",
          left: "4%",
          width: "38%",
          height: "57%",
          zIndex: 20,
          depth: 22,
          dur: "7.6s",
          delay: "-0.7s",
          hook: true,
          hotspotPos: "right-[14%] bottom-[26%]",
          labelPos: "left-1/2 -bottom-3 -translate-x-1/2",
        },
      },
      {
        id: "m-brown-belt",
        label: "Chocolate Leather Belt",
        category: "Accessory",
        palette: "Dark Chocolate",
        swatchHex: "#482B1D",
        description:
          "Full-grain dark chocolate leather finished with tonal edge stitching and a brushed brass rectangular buckle.",
        image: "/images/boards/earth-belt.png",
        slot: {
          top: "12%",
          left: "43%",
          width: "24%",
          height: "24%",
          zIndex: 21,
          depth: 28,
          dur: "6.5s",
          delay: "-1.9s",
          hotspotPos: "right-[4%] bottom-[12%]",
          labelPos: "left-1/2 -bottom-3 -translate-x-1/2",
        },
      },
      {
        id: "m-beige-trousers",
        label: "Beige Pleated Trousers",
        category: "Trousers",
        palette: "Warm Sand",
        swatchHex: "#CCBA9E",
        description:
          "Pleated straight-leg trousers in warm stone beige, bringing effortless structure alongside olive and espresso leather.",
        image: "/images/styleboard/s2-beige-trousers.png",
        slot: {
          top: "12%",
          left: "69%",
          width: "27%",
          height: "76%",
          zIndex: 19,
          depth: 20,
          dur: "8.2s",
          delay: "-2.4s",
          hook: true,
          hotspotPos: "right-[12%] top-[52%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
      {
        id: "m-brown-watch",
        label: "Leather Wristwatch",
        category: "Accessory",
        palette: "Saddle Brown",
        swatchHex: "#6D462F",
        description:
          "Minimalist brushed-gold dial paired with a stitched saddle-brown leather strap for understated daily refinement.",
        image: "/images/boards/earth-watch.png",
        slot: {
          top: "42%",
          left: "45%",
          width: "19%",
          height: "46%",
          zIndex: 22,
          depth: 30,
          dur: "7.1s",
          delay: "-3.3s",
          hotspotPos: "right-[2%] top-[44%]",
          labelPos: "left-1/2 -bottom-2 -translate-x-1/2",
        },
      },
      {
        id: "m-brown-loafers",
        label: "Dark Brown Loafers",
        category: "Footwear",
        palette: "Espresso Leather",
        swatchHex: "#3C2216",
        description:
          "Classic penny loafers in burnished dark brown leather with hand-stitched apron seams and stacked soles.",
        image: "/images/boards/earth-loafers.png",
        slot: {
          top: "66%",
          left: "5%",
          width: "36%",
          height: "28%",
          zIndex: 24,
          depth: 32,
          dur: "6.8s",
          delay: "-1.2s",
          hotspotPos: "right-[6%] bottom-[18%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
    ],
  },

  // ── SLIDE 3: Rainy Day Edit (5 distinct non-repeating items) ──
  {
    id: "rainy-day-edit",
    name: "Rainy Day Edit",
    items: [
      {
        id: "r-hooded-trench",
        label: "Beige Hooded Trench",
        category: "Outerwear",
        palette: "Warm Stone",
        swatchHex: "#D3BE9F",
        description:
          "A long weather-ready belted coat with a protective structured hood and clean storm placket for overcast commutes.",
        image: "/images/boards/rain-trench.png",
        slot: {
          top: "5%",
          left: "3%",
          width: "37%",
          height: "63%",
          zIndex: 20,
          depth: 22,
          dur: "8.0s",
          delay: "-0.6s",
          hook: true,
          hotspotPos: "right-[12%] bottom-[26%]",
          labelPos: "left-1/2 -bottom-3 -translate-x-1/2",
        },
      },
      {
        id: "r-striped-scarf",
        label: "Striped Knit Scarf",
        category: "Accessory",
        palette: "Navy & Cream",
        swatchHex: "#263858",
        description:
          "Soft brushed wool scarf in classic navy and cream stripes finished with twisted fringe for effortless rainy-day warmth.",
        image: "/images/boards/rain-scarf.png",
        slot: {
          top: "6%",
          left: "42%",
          width: "24%",
          height: "42%",
          zIndex: 22,
          depth: 28,
          dur: "6.7s",
          delay: "-2.5s",
          hook: true,
          hotspotPos: "right-[6%] bottom-[20%]",
          labelPos: "left-1/2 -bottom-3 -translate-x-1/2",
        },
      },
      {
        id: "r-blue-jeans",
        label: "Classic Blue Jeans",
        category: "Denim",
        palette: "Mid Indigo",
        swatchHex: "#4A6A92",
        description:
          "Straight-leg mid-indigo denim cut with crisp vertical drape — balanced easily beneath a long beige trench and rain boots.",
        image: "/images/styleboard/s3-blue-jeans.png",
        slot: {
          top: "14%",
          left: "69%",
          width: "27%",
          height: "74%",
          zIndex: 19,
          depth: 20,
          dur: "8.3s",
          delay: "-1.8s",
          hook: true,
          hotspotPos: "right-[12%] top-[52%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
      {
        id: "r-black-umbrella",
        label: "Classic Black Umbrella",
        category: "Accessory",
        palette: "Matte Obsidian",
        swatchHex: "#201E1C",
        description:
          "Timeless curved-handle canopy umbrella in matte obsidian, completing the rainy-day silhouette with quiet utility.",
        image: "/images/boards/rain-umbrella.png",
        slot: {
          top: "48%",
          left: "45%",
          width: "18%",
          height: "47%",
          zIndex: 21,
          rotate: 0,
          depth: 30,
          dur: "7.2s",
          delay: "-3.1s",
          hotspotPos: "right-[2%] top-[42%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
      {
        id: "r-rain-boots",
        label: "Cream Rain Boots",
        category: "Footwear",
        palette: "Chalk Rubber",
        swatchHex: "#EDE6D9",
        description:
          "Waterproof tall matte cream rain boots anchored with chunky lugged soles for wet studio sidewalks.",
        image: "/images/boards/rain-boots.png",
        slot: {
          top: "66%",
          left: "8%",
          width: "30%",
          height: "30%",
          zIndex: 24,
          depth: 32,
          dur: "6.9s",
          delay: "-1.4s",
          hotspotPos: "right-[4%] bottom-[16%]",
          labelPos: "left-1/2 bottom-1 -translate-x-1/2",
        },
      },
    ],
  },
];

const slideVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 54,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -54,
  }),
};

const reducedSlideVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

/**
 * Interactive AUREVA Style Board — a brushed-metal editorial grid showcasing
 * individual garments and accessories across three non-repeating curated edits
 * with horizontal slide transitions, touch swipe navigation, gentle floating
 * motion, parallax depth, hover spring lifts, and click style notes.
 */
export function StyleBoard() {
  const [[editIndex, direction], setSlide] = React.useState<[number, number]>([0, 1]);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const [selectedPiece, setSelectedPiece] = React.useState<StylePiece | null>(null);
  const [parallax, setParallax] = React.useState({ x: 0, y: 0 });
  const prefersReduced = useReducedMotion();
  const boardRef = React.useRef<HTMLDivElement | null>(null);
  const touchStartRef = React.useRef<{ x: number; y: number } | null>(null);

  const activeEdit = STYLE_EDITS[editIndex]!;

  const goToEdit = React.useCallback((nextIndex: number, dir?: number) => {
    setSelectedPiece(null);
    setHoveredId(null);
    setSlide(([prev]) => {
      const wrapped = (nextIndex + STYLE_EDITS.length) % STYLE_EDITS.length;
      if (wrapped === prev) return [prev, dir ?? 1];
      const computedDir = dir ?? (wrapped > prev ? 1 : -1);
      return [wrapped, computedDir];
    });
  }, []);

  const stepEdit = React.useCallback(
    (delta: number) => {
      setSelectedPiece(null);
      setHoveredId(null);
      setSlide(([prev]) => [
        (prev + delta + STYLE_EDITS.length) % STYLE_EDITS.length,
        delta >= 0 ? 1 : -1,
      ]);
    },
    [],
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== "mouse" || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  const handlePointerLeave = () => {
    setParallax({ x: 0, y: 0 });
    setHoveredId(null);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const t = e.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepEdit(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div className="relative flex w-full flex-col items-center">
      {/* Subtle Muted-Sage Pendant Lamp Accent on Top-Right Frame Corner */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-4 z-30 hidden flex-col items-center sm:right-8 lg:flex"
      >
        <span className="h-24 w-[1.5px] bg-gradient-to-b from-[#6B645A]/60 to-[#3D3933]" />
        <div
          className="h-3 w-4 rounded-t-full bg-[#4F553B]"
          style={{ boxShadow: "0 2px 4px rgba(32,26,20,0.2)" }}
        />
        <div
          className="relative h-14 w-28 rounded-t-full"
          style={{
            background:
              "radial-gradient(circle at 38% 32%, #8C9570 0%, #666F4D 56%, #454C33 100%)",
            boxShadow:
              "0 14px 28px rgba(48,40,30,0.2), inset 0 -3px 8px rgba(255,232,190,0.35)",
          }}
        >
          <div className="absolute -bottom-2 left-1/2 h-4 w-10 -translate-x-1/2 rounded-b-full bg-[radial-gradient(circle,#FFFDF7_0%,#FFE4B4_65%,transparent_100%)] shadow-[0_14px_38px_12px_rgba(255,220,162,0.48)]" />
        </div>
      </div>

      {/* Main Brushed-Metal Grid Frame */}
      <div
        ref={boardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full max-w-[680px] touch-pan-y"
        style={{ perspective: "1200px" }}
      >
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : {
                  rotateY: parallax.x * 2.8,
                  rotateX: -parallax.y * 2.2,
                }
          }
          transition={{ type: "spring", stiffness: 120, damping: 20, mass: 0.6 }}
          className="relative w-full overflow-hidden rounded-[26px] border-[3px] border-[#968E83] bg-[#FBF7F0]/36 p-3 shadow-[0_26px_64px_rgba(44,34,24,0.12),0_4px_16px_rgba(44,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-1px_0_rgba(120,108,94,0.24)] backdrop-blur-[10px] sm:rounded-[30px] sm:p-0"
          style={{
            backgroundImage:
              "linear-gradient(145deg, rgba(255,253,249,0.48) 0%, rgba(242,235,225,0.22) 55%, rgba(255,252,247,0.34) 100%)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[23px] border border-white/60 sm:rounded-[27px]"
          />

          {/* Thin Brushed-Metal Architectural Grid Lines (Desktop/Tablet) */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden overflow-hidden rounded-[27px] sm:block sm:h-[470px] lg:h-[510px]"
          >
            {[22, 46, 70, 90].map((pct) => (
              <span
                key={`h-${pct}`}
                className="absolute inset-x-0 h-[2.5px]"
                style={{
                  top: `${pct}%`,
                  background:
                    "linear-gradient(to bottom, #FFFFFF 0%, #ACA59B 45%, #7C756C 100%)",
                  boxShadow: "0 4px 8px rgba(48,38,28,0.09)",
                }}
              />
            ))}
            {[24, 46, 68, 89].map((pct) => (
              <span
                key={`v-${pct}`}
                className="absolute inset-y-0 w-[2.5px]"
                style={{
                  left: `${pct}%`,
                  background:
                    "linear-gradient(to right, #FFFFFF 0%, #ACA59B 45%, #7C756C 100%)",
                  boxShadow: "4px 0 8px rgba(48,38,28,0.08)",
                }}
              />
            ))}
            <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.28)_0%,transparent_38%,transparent_70%,rgba(255,250,242,0.16)_100%)]" />
          </div>

          {/* ── DESKTOP & TABLET: Free-Composed Dimensional Editorial Board ── */}
          <div className="hidden sm:block">
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={activeEdit.id}
                custom={direction}
                variants={prefersReduced ? reducedSlideVariants : slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                {activeEdit.items.map((item) => {
                  const isHovered = hoveredId === item.id;
                  const isSelected = selectedPiece?.id === item.id;
                  const shiftX = prefersReduced ? 0 : parallax.x * (item.slot.depth * 0.45);
                  const shiftY = prefersReduced ? 0 : parallax.y * (item.slot.depth * 0.35);

                  return (
                    <div
                      key={item.id}
                      style={{
                        top: item.slot.top,
                        left: item.slot.left,
                        width: item.slot.width,
                        height: item.slot.height,
                        zIndex: isHovered || isSelected ? 40 : item.slot.zIndex,
                        transform: `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0)`,
                        transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      className="absolute"
                    >
                      <div
                        className="styleboard-float relative h-full w-full"
                        style={{
                          ["--sb-dur" as string]: item.slot.dur,
                          ["--sb-delay" as string]: item.slot.delay,
                        }}
                      >
                        <motion.button
                          type="button"
                          onClick={() =>
                            setSelectedPiece((prev) =>
                              prev?.id === item.id ? null : item,
                            )
                          }
                          onMouseEnter={() => setHoveredId(item.id)}
                          onMouseLeave={() => setHoveredId(null)}
                          onFocus={() => setHoveredId(item.id)}
                          onBlur={() => setHoveredId(null)}
                          aria-label={`Inspect ${item.label}`}
                          animate={{
                            scale: isHovered || isSelected ? 1.07 : 1,
                            y: isHovered || isSelected ? -9 : 0,
                            rotate: item.slot.rotate ?? 0,
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 260,
                            damping: 22,
                          }}
                          className="group relative flex h-full w-full cursor-pointer items-center justify-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#535B3D]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                        >
                          {item.slot.hook && (
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-2 left-1/2 h-4 w-[2.5px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#6B645A] via-[#D8D3CC] to-[#5F584F] opacity-75"
                            />
                          )}

                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-4 rounded-full bg-[#FFFDF8]/75 blur-2xl transition-opacity duration-300 ${isHovered || isSelected ? "opacity-85" : "opacity-0"}`}
                          />

                          <img
                            src={item.image}
                            alt={item.label}
                            draggable={false}
                            className={`relative z-10 h-full w-full select-none object-contain transition-[filter] duration-300 ${
                              isHovered || isSelected
                                ? "drop-shadow-[0_24px_30px_rgba(32,24,18,0.28)]"
                                : "drop-shadow-[0_14px_20px_rgba(40,32,24,0.18)]"
                            }`}
                          />

                          {/* Signature Circular "+" Hotspot Indicator */}
                          <span
                            aria-hidden="true"
                            className={`absolute z-20 inline-flex size-8 items-center justify-center rounded-full border border-white/90 bg-[#FBF7F0]/88 text-[#2B251F] shadow-[0_6px_16px_rgba(32,26,20,0.16)] backdrop-blur-md transition-all duration-300 ${item.slot.hotspotPos} ${
                              isHovered || isSelected
                                ? "scale-110 bg-[#535B3D] text-[#FBF7F0]"
                                : "group-hover:scale-110"
                            }`}
                          >
                            <Plus
                              className={`size-3.5 stroke-[2] transition-transform duration-300 ${
                                isSelected ? "rotate-45" : ""
                              }`}
                            />
                          </span>

                          {/* Elegant Hover Label Pill */}
                          <AnimatePresence>
                            {(isHovered || isSelected) && (
                              <motion.span
                                initial={{ opacity: 0, y: 6, scale: 0.94 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                className={`pointer-events-none absolute z-30 whitespace-nowrap rounded-full border border-white/85 bg-[#FBF8F3]/92 px-3.5 py-1.5 text-[11px] font-medium tracking-wide text-[#1E1A16] shadow-[0_10px_24px_rgba(32,26,20,0.16)] backdrop-blur-md ${item.slot.labelPos}`}
                              >
                                {item.label}
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── MOBILE: Clean 2-Column Interactive Grid ── */}
          <div className="sm:hidden">
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={activeEdit.id}
                custom={direction}
                variants={prefersReduced ? reducedSlideVariants : slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-2 gap-3"
              >
                {activeEdit.items.map((item) => {
                  const isSelected = selectedPiece?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        setSelectedPiece((prev) =>
                          prev?.id === item.id ? null : item,
                        )
                      }
                      className={`relative flex aspect-[4/5] flex-col items-center justify-center rounded-2xl border p-3 transition-all ${
                        isSelected
                          ? "border-[#535B3D]/50 bg-white/75 shadow-md"
                          : "border-white/70 bg-white/45"
                      }`}
                    >
                      <img
                        src={item.image}
                        alt={item.label}
                        draggable={false}
                        className="h-[78%] w-full select-none object-contain drop-shadow-[0_10px_14px_rgba(36,28,20,0.16)]"
                      />
                      <span
                        aria-hidden="true"
                        className={`absolute right-2 top-2 inline-flex size-6 items-center justify-center rounded-full border border-white/90 text-[#2B251F] shadow-sm backdrop-blur-md transition-colors ${
                          isSelected
                            ? "bg-[#535B3D] text-[#FBF7F0]"
                            : "bg-[#FBF7F0]/88"
                        }`}
                      >
                        <Plus
                          className={`size-3 stroke-[2] transition-transform duration-200 ${
                            isSelected ? "rotate-45" : ""
                          }`}
                        />
                      </span>
                      <span className="mt-1.5 truncate text-[11px] font-medium text-[#1E1A16]">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ── Click-to-Inspect Frosted Style Note Detail Card ── */}
          <AnimatePresence>
            {selectedPiece && (
              <motion.div
                role="dialog"
                aria-label={selectedPiece.label}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-40 mt-3 flex items-start gap-3.5 rounded-2xl border border-white/85 bg-[#FBF8F3]/92 p-4 shadow-[0_18px_42px_rgba(32,26,20,0.18)] backdrop-blur-xl sm:absolute sm:bottom-4 sm:left-4 sm:right-4 sm:mt-0 sm:max-w-[380px]"
              >
                <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#EFE6D8] p-1.5">
                  <img
                    src={selectedPiece.image}
                    alt={selectedPiece.label}
                    draggable={false}
                    className="h-full w-full select-none object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 pr-5">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#6A6055]">
                      {selectedPiece.category}
                    </span>
                    <span
                      aria-hidden="true"
                      className="inline-block size-2.5 rounded-full border border-[#1E1A16]/15"
                      style={{ backgroundColor: selectedPiece.swatchHex }}
                    />
                    <span className="text-[10px] text-[#6A6055]">
                      {selectedPiece.palette}
                    </span>
                  </div>
                  <h3 className="mt-0.5 font-editorial text-xl font-medium leading-tight text-[#1E1A16]">
                    {selectedPiece.label}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#4C443B]">
                    {selectedPiece.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPiece(null)}
                  aria-label="Close detail note"
                  className="absolute right-3 top-3 inline-flex size-6 items-center justify-center rounded-full text-[#6A6055] transition-colors hover:bg-[#1E1A16]/8 hover:text-[#1E1A16]"
                >
                  <X className="size-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* ── Editorial Style Board Pagination Pill (< ● ○ ○ >) ── */}
      <div className="mt-5 flex items-center gap-3 rounded-full border border-white/80 bg-[#FBF8F3]/72 px-3 py-1.5 shadow-[0_8px_24px_rgba(44,34,24,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-lg">
        <button
          type="button"
          onClick={() => stepEdit(-1)}
          aria-label="Previous style board"
          className="inline-flex size-6 items-center justify-center rounded-full text-[#4C443B] transition-colors hover:bg-[#1E1A16]/8 hover:text-[#1E1A16]"
        >
          <ChevronLeft className="size-3.5 stroke-[2]" />
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Style board edits">
          {STYLE_EDITS.map((edit, idx) => {
            const active = idx === editIndex;
            return (
              <button
                key={edit.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={edit.name}
                onClick={() => goToEdit(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? "w-5 bg-[#465132]"
                    : "w-2 bg-[#465132]/25 hover:bg-[#465132]/45"
                }`}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepEdit(1)}
          aria-label="Next style board"
          className="inline-flex size-6 items-center justify-center rounded-full text-[#4C443B] transition-colors hover:bg-[#1E1A16]/8 hover:text-[#1E1A16]"
        >
          <ChevronRight className="size-3.5 stroke-[2]" />
        </button>

        <span className="hidden border-l border-[#1E1A16]/12 pl-2.5 pr-1 text-[11px] font-medium tracking-wide text-[#4C443B] sm:inline">
          {activeEdit.name}
        </span>
      </div>
    </div>
  );
}
