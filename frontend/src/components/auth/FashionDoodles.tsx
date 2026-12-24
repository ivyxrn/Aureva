import * as React from "react";

type DoodleKind =
  | "dress"
  | "slipDress"
  | "pleatedSkirt"
  | "buttonSkirt"
  | "tee"
  | "shirt"
  | "hoodie"
  | "argyleSweater"
  | "turtleneck"
  | "trousers"
  | "hanger"
  | "handbag"
  | "clutch"
  | "boot"
  | "sunglasses"
  | "scarf"
  | "necklace"
  | "earrings"
  | "ring"
  | "beanie"
  | "bow"
  | "necktie"
  | "tuxedoJacket"
  | "sneakers";

const INK = "currentColor";
const S = {
  fill: "none",
  stroke: INK,
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function DoodleGlyph({ kind }: { kind: DoodleKind }) {
  switch (kind) {
    case "dress":
      return (
        <svg viewBox="0 0 100 120" className="size-full" {...S}>
          <path d="M36 16 C32 24 30 34 38 42 C46 44 54 44 62 42 C70 34 68 24 64 16 C56 20 44 20 36 16 Z" />
          <path d="M36 16 C28 18 22 28 28 36 C32 34 35 28 36 22" />
          <path d="M64 16 C72 18 78 28 72 36 C68 34 65 28 64 22" />
          <path d="M38 42 L18 106 C38 112 62 112 82 106 L62 42" />
          <path d="M50 43 L40 36 C36 39 36 46 40 48 Z" />
          <path d="M50 43 L60 36 C64 39 64 46 60 48 Z" />
          <circle cx="50" cy="43" r="3.2" fill="none" />
          <path d="M44 56 L36 104 M50 56 L50 107 M56 56 L64 104" strokeWidth="1.3" opacity="0.55" />
        </svg>
      );
    case "slipDress":
      return (
        <svg viewBox="0 0 90 120" className="size-full" {...S}>
          <path d="M29 14 L29 36 M61 14 L61 36" />
          <path d="M29 36 C36 44 45 48 45 48 C45 48 54 44 61 36 L65 56 C70 76 74 96 76 108 C54 113 36 113 14 108 C16 96 20 76 25 56 Z" />
          <path d="M26 55 C38 59 52 59 64 55" strokeWidth="1.5" />
          <path d="M38 72 C36 86 34 96 32 104 M55 76 C57 88 59 96 60 103" strokeWidth="1.2" opacity="0.55" />
        </svg>
      );
    case "pleatedSkirt":
      return (
        <svg viewBox="0 0 100 100" className="size-full" {...S}>
          <path d="M28 16 L72 16 L73 24 L27 24 Z" />
          <path d="M27 24 L12 84 C36 92 64 92 88 84 L73 24" />
          <path d="M34 24 L24 86 M42 24 L37 88 M50 24 L50 89 M58 24 L63 88 M66 24 L76 86" strokeWidth="1.35" opacity="0.7" />
        </svg>
      );
    case "buttonSkirt":
      return (
        <svg viewBox="0 0 96 92" className="size-full" {...S}>
          <path d="M24 14 L72 14 L72 23 L24 23 Z" />
          <path d="M24 23 L14 78 C36 83 60 83 82 78 L72 23" />
          <path d="M48 23 L48 80" strokeWidth="1.4" />
          <circle cx="48" cy="34" r="1.4" fill="currentColor" />
          <circle cx="48" cy="48" r="1.4" fill="currentColor" />
          <circle cx="48" cy="62" r="1.4" fill="currentColor" />
          <circle cx="48" cy="73" r="1.4" fill="currentColor" />
        </svg>
      );
    case "tee":
      return (
        <svg viewBox="0 0 108 100" className="size-full" {...S}>
          <path d="M36 16 C44 26 64 26 72 16 L98 28 L88 48 L74 42 L75 88 L33 88 L34 42 L20 48 L10 28 Z" />
          <path d="M39 17 C46 22 62 22 69 17" strokeWidth="1.4" />
          <path d="M33 80 L75 80" strokeWidth="1.2" opacity="0.55" />
          <path d="M51 40 C48 40 46 42 46 45 C46 48 51 50 51 50 C51 50 56 48 56 45 C56 42 54 40 51 40 Z" strokeWidth="1.4" opacity="0.6" />
        </svg>
      );
    case "shirt":
      return (
        <svg viewBox="0 0 108 108" className="size-full" {...S}>
          <path d="M38 14 L54 22 L70 14 L92 26 L98 78 L83 80 L77 44 L76 94 L32 94 L31 44 L25 80 L10 78 L16 26 Z" />
          <path d="M38 14 L42 29 L54 22 L66 29 L70 14" />
          <path d="M54 22 L54 94" strokeWidth="1.5" />
          <circle cx="54" cy="36" r="1.4" fill="currentColor" />
          <circle cx="54" cy="52" r="1.4" fill="currentColor" />
          <circle cx="54" cy="68" r="1.4" fill="currentColor" />
          <circle cx="54" cy="83" r="1.4" fill="currentColor" />
          <path d="M12 71 L26 73 M82 73 L96 71" strokeWidth="1.3" />
        </svg>
      );
    case "hoodie":
      return (
        <svg viewBox="0 0 112 108" className="size-full" {...S}>
          <path d="M38 22 C36 10 44 6 56 6 C68 6 76 10 74 22 C66 18 46 18 38 22 Z" />
          <path d="M38 22 L18 34 L12 80 L26 83 L33 48 L33 94 L79 94 L79 48 L86 83 L100 80 L94 34 L74 22" />
          <path d="M40 66 L72 66 L76 84 L36 84 Z" />
          <path d="M33 88 L79 88" strokeWidth="1.4" />
          <path d="M48 25 L48 44 M64 25 L64 40" strokeWidth="1.5" />
          <circle cx="48" cy="46" r="1.6" fill="currentColor" />
          <circle cx="64" cy="42" r="1.6" fill="currentColor" />
        </svg>
      );
    case "argyleSweater":
      return (
        <svg viewBox="0 0 110 106" className="size-full" {...S}>
          <path d="M38 14 C46 22 64 22 72 14 L92 26 L98 78 L84 80 L76 44 L76 92 L34 92 L34 44 L26 80 L12 78 L18 26 Z" />
          <path d="M34 83 L76 83" strokeWidth="1.5" />
          <path d="M38 14 L44 26 L55 20 L66 26 L72 14" strokeWidth="1.5" />
          <path d="M36 42 L74 80 M36 62 L58 83 M50 28 L74 54 M74 42 L36 80 M60 28 L36 54 M74 62 L52 83" strokeWidth="1.15" opacity="0.65" />
        </svg>
      );
    case "turtleneck":
      return (
        <svg viewBox="0 0 106 108" className="size-full" {...S}>
          <path d="M41 12 L65 12 L66 26 L40 26 Z" />
          <path d="M40 26 L18 36 L12 84 L26 86 L34 48 L34 96 L72 96 L72 48 L80 86 L94 84 L88 36 L66 26" />
          <path d="M48 12 L48 25 M58 12 L58 25 M34 88 L72 88" strokeWidth="1.2" opacity="0.65" />
        </svg>
      );
    case "trousers":
      return (
        <svg viewBox="0 0 90 120" className="size-full" {...S}>
          <path d="M22 14 L68 14 L74 106 L52 106 L45 48 L38 106 L16 106 Z" />
          <path d="M21 24 L69 24" />
          <path d="M45 24 L45 46" strokeWidth="1.5" />
          <path d="M18 98 L39 98 M51 98 L72 98" strokeWidth="1.4" />
          <path d="M23 24 C24 34 30 37 33 38 M67 24 C66 34 60 37 57 38" strokeWidth="1.3" opacity="0.65" />
        </svg>
      );
    case "hanger":
      return (
        <svg viewBox="0 0 104 70" className="size-full" {...S}>
          <path d="M46 18 C46 11 52 8 56 11 C59 14 58 19 52 22 L52 28" />
          <path d="M52 28 L12 52 C10 54 11 58 15 58 L89 58 C93 58 94 54 92 52 Z" />
        </svg>
      );
    case "handbag":
      return (
        <svg viewBox="0 0 96 96" className="size-full" {...S}>
          <path d="M32 34 C32 14 64 14 64 34" />
          <path d="M16 34 L80 34 L84 82 L12 82 Z" />
          <path d="M16 34 L48 52 L80 34" strokeWidth="1.5" />
          <circle cx="48" cy="52" r="3" />
          <path d="M20 74 L76 74" strokeWidth="1.15" opacity="0.5" />
        </svg>
      );
    case "clutch":
      return (
        <svg viewBox="0 0 104 68" className="size-full" {...S}>
          <rect x="12" y="18" width="80" height="38" rx="6" />
          <path d="M12 22 L52 40 L92 22" />
          <ellipse cx="52" cy="40" rx="5.5" ry="2.8" />
        </svg>
      );
    case "boot":
      return (
        <svg viewBox="0 0 96 96" className="size-full" {...S}>
          <path d="M34 14 L60 14 L58 54 C68 58 80 62 82 70 C83 74 78 78 70 78 L38 78 L38 70 L28 70 L28 80 L18 80 L18 68 C24 58 32 50 34 14 Z" />
          <path d="M40 24 L46 28 M40 34 L46 38 M40 44 L46 48" strokeWidth="1.4" />
        </svg>
      );
    case "sunglasses":
      return (
        <svg viewBox="0 0 112 52" className="size-full" {...S}>
          <circle cx="32" cy="28" r="15" />
          <circle cx="80" cy="28" r="15" />
          <path d="M47 26 C52 21 60 21 65 26" />
          <path d="M17 24 L8 20 M95 24 L104 20" />
          <path d="M24 22 L30 18 M72 22 L78 18" strokeWidth="1.2" opacity="0.55" />
        </svg>
      );
    case "scarf":
      return (
        <svg viewBox="0 0 120 76" className="size-full" {...S}>
          <path d="M12 46 C30 22 58 48 82 28 C94 18 104 16 108 20 C108 32 94 42 82 48 C56 60 32 42 18 58 Z" />
          <path d="M32 37 L28 50 M50 38 L46 51 M68 38 L66 52 M86 27 L84 44" strokeWidth="1.35" opacity="0.65" />
          <path d="M12 46 L6 52 M15 51 L9 58 M18 56 L12 63" strokeWidth="1.4" />
          <path d="M108 18 L114 14 M109 23 L116 20 M108 28 L115 26" strokeWidth="1.4" />
        </svg>
      );
    case "necklace":
      return (
        <svg viewBox="0 0 90 88" className="size-full" {...S}>
          <path d="M20 12 C20 46 32 62 45 62 C58 62 70 46 70 12" strokeWidth="1.6" />
          <circle cx="45" cy="70" r="6" />
          <circle cx="33" cy="60" r="2.2" fill="currentColor" />
          <circle cx="57" cy="60" r="2.2" fill="currentColor" />
        </svg>
      );
    case "earrings":
      return (
        <svg viewBox="0 0 80 78" className="size-full" {...S}>
          <circle cx="24" cy="18" r="3" />
          <path d="M24 21 L24 38" strokeWidth="1.5" />
          <path d="M24 58 C16 52 14 44 18 40 C21 38 24 41 24 43 C24 41 27 38 30 40 C34 44 32 52 24 58 Z" />
          <circle cx="56" cy="18" r="3" />
          <path d="M56 21 L56 38" strokeWidth="1.5" />
          <path d="M56 58 C48 52 46 44 50 40 C53 38 56 41 56 43 C56 41 59 38 62 40 C66 44 64 52 56 58 Z" />
        </svg>
      );
    case "ring":
      return (
        <svg viewBox="0 0 72 86" className="size-full" {...S}>
          <circle cx="36" cy="54" r="20" />
          <path d="M26 24 L36 12 L46 24 L41 34 L31 34 Z" />
          <path d="M26 24 L46 24" strokeWidth="1.3" />
        </svg>
      );
    case "beanie":
      return (
        <svg viewBox="0 0 92 84" className="size-full" {...S}>
          <circle cx="46" cy="14" r="6" />
          <path d="M20 52 C20 26 32 18 46 18 C60 18 72 26 72 52 Z" />
          <rect x="16" y="52" width="60" height="16" rx="4" />
          <path d="M28 52 L28 68 M40 52 L40 68 M52 52 L52 68 M64 52 L64 68" strokeWidth="1.3" opacity="0.6" />
        </svg>
      );
    case "bow":
      return (
        <svg viewBox="0 0 96 56" className="size-full" {...S}>
          <path d="M48 28 C34 12 14 14 16 28 C18 42 36 42 48 28 Z" />
          <path d="M48 28 C62 12 82 14 80 28 C78 42 60 42 48 28 Z" />
          <circle cx="48" cy="28" r="5" />
          <path d="M44 33 L36 48 M52 33 L60 48" strokeWidth="1.7" />
        </svg>
      );
    case "necktie":
      return (
        <svg viewBox="0 0 72 118" className="size-full" {...S}>
          {/* Classic knot */}
          <path d="M25 14 L47 14 L42 30 L30 30 Z" />
          {/* Blade body */}
          <path d="M30 30 L20 90 L36 106 L52 90 L42 30" />
          {/* Subtle diagonal stripes */}
          <path d="M28 46 L44 38 M25 63 L47 51 M22 80 L50 65 M29 94 L48 82" strokeWidth="1.3" opacity="0.55" />
        </svg>
      );
    case "tuxedoJacket":
      return (
        <svg viewBox="0 0 116 116" className="size-full" {...S}>
          {/* Shoulders & sleeves */}
          <path d="M38 14 L18 28 L12 84 L26 86 L34 46 L34 94 L52 100 L58 84 L64 100 L82 94 L82 46 L90 86 L104 84 L98 28 L78 14" />
          {/* Satin peak lapels forming formal V-front */}
          <path d="M38 14 L58 64 L78 14" />
          <path d="M38 14 L29 30 L39 36 L58 64" strokeWidth="1.5" />
          <path d="M78 14 L87 30 L77 36 L58 64" strokeWidth="1.5" />
          {/* Small formal collar & bow-tie hint */}
          <path d="M48 16 C45 14 45 19 48 21 M68 16 C71 14 71 19 68 21" strokeWidth="1.4" opacity="0.65" />
          <path d="M58 64 L58 84" strokeWidth="1.5" />
          <circle cx="58" cy="72" r="2" fill="currentColor" />
          {/* Breast pocket with folded pocket square */}
          <path d="M65 44 L76 44" strokeWidth="1.5" />
          <path d="M67 44 L70 38 L74 44" strokeWidth="1.3" opacity="0.7" />
          {/* Welt pockets */}
          <path d="M39 74 L51 74 M65 74 L77 74" strokeWidth="1.4" opacity="0.75" />
          {/* Cuff lines */}
          <path d="M14 76 L27 78 M89 78 L102 76" strokeWidth="1.3" opacity="0.6" />
        </svg>
      );
    case "sneakers":
      return (
        <svg viewBox="0 0 120 96" className="size-full" {...S}>
          {/* Upper sneaker (angled slightly behind) */}
          <path d="M14 44 C18 28 24 22 30 22 C35 28 44 30 52 24 L62 34 C72 36 88 38 92 48 L12 48 Z" />
          <path d="M12 48 L92 48 L92 54 L12 54 Z" strokeWidth="1.6" />
          <path d="M48 28 L55 34 M56 32 L63 38" strokeWidth="1.3" opacity="0.65" />
          {/* Lower foreground sneaker */}
          <path d="M26 74 C30 58 36 52 42 52 C47 58 56 60 64 54 L76 64 C88 66 104 68 108 78 L24 78 Z" />
          <path d="M24 78 L108 78 L108 85 L24 85 Z" strokeWidth="1.7" />
          {/* Toe cap curve */}
          <path d="M90 66 C92 71 91 75 88 78" strokeWidth="1.4" opacity="0.65" />
          {/* Side stripe & laces */}
          <path d="M40 70 C52 67 66 67 78 72" strokeWidth="1.3" opacity="0.6" />
          <path d="M61 57 L68 63 M69 61 L76 67" strokeWidth="1.4" />
        </svg>
      );
  }
}

interface DoodleSpec {
  kind: DoodleKind;
  top: string;
  left: string;
  size: number;
  rotate: number;
  opacity: number;
  anim: "doodle-float-a" | "doodle-float-b" | "doodle-float-c";
  duration: number;
  delay: number;
  sensitivity: number;
  hideMobile?: boolean;
}

/**
 * 38 mathematically spaced, non-overlapping fashion doodles across the viewport.
 * Includes exactly one necktie, one tuxedoJacket, and one sneakers for balanced
 * gender-neutral variety; the unrecognisable heel doodle has been removed.
 */
const DOODLES: DoodleSpec[] = [
  // Row band 1 (upper edge)
  { kind: "shirt", top: "3.5%", left: "2.5%", size: 86, rotate: -14, opacity: 0.52, anim: "doodle-float-a", duration: 11.5, delay: -1.5, sensitivity: 1.05 },
  { kind: "hanger", top: "2.5%", left: "16%", size: 68, rotate: 9, opacity: 0.44, anim: "doodle-float-c", duration: 10.5, delay: -3, sensitivity: 1.12, hideMobile: true },
  { kind: "earrings", top: "4%", left: "28.5%", size: 52, rotate: -7, opacity: 0.42, anim: "doodle-float-b", duration: 8.5, delay: -2, sensitivity: 1.3, hideMobile: true },
  { kind: "sunglasses", top: "3%", left: "34%", size: 74, rotate: 11, opacity: 0.48, anim: "doodle-float-c", duration: 11, delay: -5, sensitivity: 1.08 },
  { kind: "necktie", top: "3.5%", left: "58%", size: 68, rotate: 13, opacity: 0.5, anim: "doodle-float-a", duration: 10.5, delay: -4, sensitivity: 1.14 },
  { kind: "handbag", top: "2.5%", left: "69.5%", size: 76, rotate: -10, opacity: 0.5, anim: "doodle-float-b", duration: 13, delay: -3, sensitivity: 0.86, hideMobile: true },
  { kind: "beanie", top: "4%", left: "81.5%", size: 62, rotate: 15, opacity: 0.45, anim: "doodle-float-c", duration: 9.5, delay: -1, sensitivity: 1.16, hideMobile: true },
  { kind: "argyleSweater", top: "3.5%", left: "90%", size: 88, rotate: 14, opacity: 0.52, anim: "doodle-float-a", duration: 13.5, delay: -8, sensitivity: 0.82 },

  // Row band 2 (upper-mid)
  { kind: "ring", top: "18%", left: "10%", size: 48, rotate: 16, opacity: 0.42, anim: "doodle-float-b", duration: 9, delay: -4, sensitivity: 1.28, hideMobile: true },
  { kind: "pleatedSkirt", top: "19.5%", left: "22.5%", size: 70, rotate: -12, opacity: 0.46, anim: "doodle-float-a", duration: 12.5, delay: -6, sensitivity: 0.94, hideMobile: true },
  { kind: "clutch", top: "18%", left: "35%", size: 64, rotate: -18, opacity: 0.42, anim: "doodle-float-c", duration: 10, delay: -2, sensitivity: 1.04, hideMobile: true },
  { kind: "slipDress", top: "18.5%", left: "48%", size: 82, rotate: 9, opacity: 0.34, anim: "doodle-float-b", duration: 12.5, delay: -5, sensitivity: 0.92 },
  { kind: "boot", top: "19.5%", left: "62%", size: 64, rotate: -14, opacity: 0.44, anim: "doodle-float-a", duration: 10, delay: -7, sensitivity: 0.9, hideMobile: true },
  { kind: "trousers", top: "18%", left: "75.5%", size: 84, rotate: -12, opacity: 0.48, anim: "doodle-float-c", duration: 13.5, delay: -4, sensitivity: 0.86, hideMobile: true },
  { kind: "bow", top: "20.5%", left: "86.5%", size: 54, rotate: 17, opacity: 0.44, anim: "doodle-float-b", duration: 9.5, delay: -2, sensitivity: 1.24 },

  // Row band 3 (mid upper)
  { kind: "scarf", top: "31%", left: "2%", size: 92, rotate: 10, opacity: 0.5, anim: "doodle-float-b", duration: 12, delay: -5, sensitivity: 1.15 },
  { kind: "tee", top: "35.5%", left: "16.5%", size: 72, rotate: 10, opacity: 0.44, anim: "doodle-float-c", duration: 10.5, delay: -3, sensitivity: 1.06, hideMobile: true },
  { kind: "sneakers", top: "33.5%", left: "27%", size: 80, rotate: -9, opacity: 0.5, anim: "doodle-float-a", duration: 11.5, delay: -6, sensitivity: 0.98 },
  { kind: "turtleneck", top: "34%", left: "82.5%", size: 76, rotate: -10, opacity: 0.46, anim: "doodle-float-c", duration: 11.5, delay: -4, sensitivity: 0.92, hideMobile: true },
  { kind: "necklace", top: "32.5%", left: "91.5%", size: 58, rotate: -8, opacity: 0.42, anim: "doodle-float-a", duration: 9, delay: -6, sensitivity: 1.2 },

  // Row band 4 (center & behind frosted glass)
  { kind: "dress", top: "48%", left: "3%", size: 92, rotate: -14, opacity: 0.54, anim: "doodle-float-c", duration: 14, delay: -9, sensitivity: 0.9 },
  { kind: "hanger", top: "51%", left: "20.5%", size: 64, rotate: -11, opacity: 0.42, anim: "doodle-float-b", duration: 10.5, delay: -4, sensitivity: 1.08, hideMobile: true },
  { kind: "tee", top: "42.5%", left: "39.5%", size: 70, rotate: -12, opacity: 0.34, anim: "doodle-float-a", duration: 11, delay: -5, sensitivity: 1.0, hideMobile: true },
  { kind: "handbag", top: "43%", left: "59.5%", size: 68, rotate: 13, opacity: 0.34, anim: "doodle-float-b", duration: 12, delay: -8, sensitivity: 0.88, hideMobile: true },
  { kind: "clutch", top: "50.5%", left: "76%", size: 62, rotate: 16, opacity: 0.42, anim: "doodle-float-a", duration: 9, delay: -2, sensitivity: 1.16, hideMobile: true },
  { kind: "slipDress", top: "49%", left: "89.5%", size: 86, rotate: 12, opacity: 0.52, anim: "doodle-float-a", duration: 13.5, delay: -7, sensitivity: 0.94 },

  // Row band 5 (lower-mid)
  { kind: "pleatedSkirt", top: "65.5%", left: "10.5%", size: 74, rotate: 8, opacity: 0.48, anim: "doodle-float-a", duration: 12.5, delay: -6, sensitivity: 0.96, hideMobile: true },
  { kind: "ring", top: "64.5%", left: "27.5%", size: 48, rotate: -12, opacity: 0.42, anim: "doodle-float-c", duration: 8.5, delay: -1, sensitivity: 1.28, hideMobile: true },
  { kind: "bow", top: "57.5%", left: "47.5%", size: 56, rotate: -9, opacity: 0.32, anim: "doodle-float-c", duration: 9.5, delay: -3, sensitivity: 1.2, hideMobile: true },
  { kind: "boot", top: "64.5%", left: "69.5%", size: 64, rotate: 14, opacity: 0.44, anim: "doodle-float-b", duration: 10, delay: -8, sensitivity: 0.88, hideMobile: true },
  { kind: "tuxedoJacket", top: "66%", left: "87.5%", size: 88, rotate: -11, opacity: 0.54, anim: "doodle-float-c", duration: 12, delay: -5, sensitivity: 0.86 },

  // Row band 6 (lower edge)
  { kind: "hoodie", top: "80.5%", left: "2.5%", size: 92, rotate: -8, opacity: 0.54, anim: "doodle-float-b", duration: 14, delay: -10, sensitivity: 0.8 },
  { kind: "buttonSkirt", top: "82.5%", left: "18.5%", size: 70, rotate: 11, opacity: 0.46, anim: "doodle-float-a", duration: 11.5, delay: -3, sensitivity: 0.98, hideMobile: true },
  { kind: "trousers", top: "79.5%", left: "34%", size: 76, rotate: 12, opacity: 0.42, anim: "doodle-float-b", duration: 12, delay: -7, sensitivity: 0.86, hideMobile: true },
  { kind: "scarf", top: "83%", left: "49.5%", size: 86, rotate: -8, opacity: 0.46, anim: "doodle-float-c", duration: 12.5, delay: -5, sensitivity: 1.12 },
  { kind: "shirt", top: "81.5%", left: "64.5%", size: 76, rotate: 14, opacity: 0.48, anim: "doodle-float-a", duration: 12, delay: -4, sensitivity: 0.96, hideMobile: true },
  { kind: "sunglasses", top: "83.5%", left: "78%", size: 70, rotate: -9, opacity: 0.44, anim: "doodle-float-c", duration: 10.5, delay: -6, sensitivity: 1.08, hideMobile: true },
  { kind: "handbag", top: "84.5%", left: "90%", size: 70, rotate: -10, opacity: 0.48, anim: "doodle-float-b", duration: 10.5, delay: -1, sensitivity: 0.9 },
];

interface BodyState {
  cx: number;
  cy: number;
  rad: number;
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  vr: number;
}

const SPRING_K = 18;
const DAMPING = 5.4;
const ROT_K = 22;
const ROT_DAMPING = 6.2;
const MAX_DISP = 135;
const MAX_ROT = 30;
const COLLISION_PAD = 16;

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

function isInteractiveControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest("input, textarea, select, button, a, label"));
}

export const FashionDoodles = React.memo(function FashionDoodles() {
  const outerRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const bodiesRef = React.useRef<BodyState[]>(
    DOODLES.map(() => ({
      cx: -9999,
      cy: -9999,
      rad: 0,
      baseX: 0,
      baseY: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 0,
      vr: 0,
    })),
  );
  const pointersRef = React.useRef<Map<number, { x: number; y: number }>>(new Map());
  const rafRef = React.useRef<number>(0);
  const lastTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bodies = bodiesRef.current;

    // Resolve pairwise overlap so no two doodles ever sit on top of one another
    const resolveStaticLayout = (vw: number, vh: number) => {
      for (let pass = 0; pass < 8; pass++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i]!;
          if (a.cx < -5000) continue;
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j]!;
            if (b.cx < -5000) continue;
            const dx = b.cx - a.cx;
            const dy = b.cy - a.cy;
            const minDist = a.rad + b.rad;
            const distSq = dx * dx + dy * dy;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq) || 0.01;
              const overlap = (minDist - dist) * 0.52;
              const nx = dx / dist;
              const ny = dy / dist;
              a.cx -= nx * overlap;
              a.cy -= ny * overlap;
              b.cx += nx * overlap;
              b.cy += ny * overlap;
            }
          }
          // Keep safely inside viewport margins
          const pad = a.rad * 0.65;
          a.cx = clamp(a.cx, pad, Math.max(pad, vw - pad));
          a.cy = clamp(a.cy, pad, Math.max(pad, vh - pad));
        }
      }
    };

    const measureCenters = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const sizeScale = vw < 640 ? 0.72 : vw <= 1024 ? 0.86 : 1;

      for (let i = 0; i < DOODLES.length; i++) {
        const el = outerRefs.current[i];
        const b = bodies[i];
        const spec = DOODLES[i];
        if (!el || !b || !spec) continue;

        if (el.offsetWidth === 0 && el.offsetHeight === 0) {
          b.cx = -9999;
          b.cy = -9999;
          b.rad = 0;
          continue;
        }

        const sz = Math.round(spec.size * sizeScale);
        el.style.width = `${sz}px`;
        el.style.height = `${sz}px`;

        // Effective collision radius accounts for square diagonal rotation + breathing pad
        b.rad = sz * 0.52 + COLLISION_PAD * 0.5;

        const targetX = clamp((parseFloat(spec.left) / 100) * vw + sz / 2, b.rad * 0.68, vw - b.rad * 0.68);
        const targetY = clamp((parseFloat(spec.top) / 100) * vh + sz / 2, b.rad * 0.68, vh - b.rad * 0.68);
        b.cx = targetX;
        b.cy = targetY;
      }

      resolveStaticLayout(vw, vh);

      // Position each element precisely at its verified non-overlapping rest center
      for (let i = 0; i < DOODLES.length; i++) {
        const el = outerRefs.current[i];
        const b = bodies[i];
        if (!el || !b || b.cx < -5000) continue;
        const sz = el.offsetWidth;
        b.baseX = b.cx - sz / 2;
        b.baseY = b.cy - sz / 2;
        el.style.left = `${b.baseX.toFixed(1)}px`;
        el.style.top = `${b.baseY.toFixed(1)}px`;
        b.x = 0;
        b.y = 0;
        b.vx = 0;
        b.vy = 0;
        b.r = 0;
        b.vr = 0;
        el.style.transform = "";
      }
    };

    measureCenters();

    if (media.matches) {
      window.addEventListener("resize", measureCenters, { passive: true });
      return () => window.removeEventListener("resize", measureCenters);
    }

    const tick = (now: number) => {
      const dt = lastTimeRef.current
        ? Math.min(0.034, (now - lastTimeRef.current) / 1000)
        : 1 / 60;
      lastTimeRef.current = now;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 640;
      const hoverRadius = isMobile ? 130 : 180;
      const hoverForce = isMobile ? 560 : 820;
      const pointers = pointersRef.current;
      let active = pointers.size > 0;

      // 1) Apply restoring spring + pointer/touch proximity repulsion
      for (let i = 0; i < DOODLES.length; i++) {
        const b = bodies[i];
        if (!b || b.cx < -5000) continue;

        const sens = DOODLES[i]!.sensitivity;
        let fx = -SPRING_K * b.x - DAMPING * b.vx;
        let fy = -SPRING_K * b.y - DAMPING * b.vy;
        let fr = -ROT_K * b.r - ROT_DAMPING * b.vr;

        if (pointers.size > 0) {
          const px = b.cx + b.x;
          const py = b.cy + b.y;
          pointers.forEach((pt) => {
            const dx = px - pt.x;
            const dy = py - pt.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < hoverRadius * hoverRadius) {
              const dist = Math.sqrt(distSq) || 0.001;
              const falloff = 1 - dist / hoverRadius;
              const strength = falloff * falloff * hoverForce * sens;
              const nx = dx / dist;
              const ny = dy / dist;
              fx += nx * strength;
              fy += ny * strength;
              fr += (nx * 0.6 - ny * 0.35) * strength * 0.2;
            }
          });
        }

        b.vx += fx * dt;
        b.vy += fy * dt;
        b.vr += fr * dt;
        b.x = clamp(b.x + b.vx * dt, -MAX_DISP, MAX_DISP);
        b.y = clamp(b.y + b.vy * dt, -MAX_DISP, MAX_DISP);
        b.r = clamp(b.r + b.vr * dt, -MAX_ROT, MAX_ROT);
      }

      // 2) Real-time pairwise collision resolution so pushed doodles never overlap or pile up
      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < DOODLES.length; i++) {
          const a = bodies[i];
          if (!a || a.cx < -5000) continue;
          for (let j = i + 1; j < DOODLES.length; j++) {
            const b = bodies[j];
            if (!b || b.cx < -5000) continue;
            const ax = a.cx + a.x;
            const ay = a.cy + a.y;
            const bx = b.cx + b.x;
            const by = b.cy + b.y;
            const dx = bx - ax;
            const dy = by - ay;
            const minDist = a.rad + b.rad;
            const distSq = dx * dx + dy * dy;
            if (distSq < minDist * minDist) {
              const dist = Math.sqrt(distSq) || 0.001;
              const overlap = (minDist - dist) * 0.52;
              const nx = dx / dist;
              const ny = dy / dist;

              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;

              // Elastic-damped momentum exchange along collision normal
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const velAlongNormal = rvx * nx + rvy * ny;
              if (velAlongNormal < 0) {
                const jImp = -0.6 * velAlongNormal;
                a.vx -= jImp * nx;
                a.vy -= jImp * ny;
                b.vx += jImp * nx;
                b.vy += jImp * ny;
              }
            }
          }

          // Keep softly inside viewport boundaries
          const pad = a.rad * 0.65;
          const absX = a.cx + a.x;
          const absY = a.cy + a.y;
          if (absX < pad) {
            a.x = pad - a.cx;
            if (a.vx < 0) a.vx *= -0.3;
          } else if (absX > vw - pad) {
            a.x = vw - pad - a.cx;
            if (a.vx > 0) a.vx *= -0.3;
          }
          if (absY < pad) {
            a.y = pad - a.cy;
            if (a.vy < 0) a.vy *= -0.3;
          } else if (absY > vh - pad) {
            a.y = vh - pad - a.cy;
            if (a.vy > 0) a.vy *= -0.3;
          }
        }
      }

      // 3) Paint DOM transforms directly (zero React re-renders)
      for (let i = 0; i < DOODLES.length; i++) {
        const el = outerRefs.current[i];
        const b = bodies[i];
        if (!el || !b || b.cx < -5000) continue;

        if (
          Math.abs(b.x) > 0.08 ||
          Math.abs(b.y) > 0.08 ||
          Math.abs(b.vx) > 0.12 ||
          Math.abs(b.vy) > 0.12 ||
          Math.abs(b.r) > 0.05 ||
          Math.abs(b.vr) > 0.08
        ) {
          active = true;
          el.style.transform = `translate3d(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px, 0) rotate(${b.r.toFixed(2)}deg)`;
        } else if (b.x !== 0 || b.y !== 0 || b.r !== 0) {
          b.x = 0;
          b.y = 0;
          b.vx = 0;
          b.vy = 0;
          b.r = 0;
          b.vr = 0;
          el.style.transform = "";
        }
      }

      if (active) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
        lastTimeRef.current = 0;
      }
    };

    const wake = () => {
      if (!rafRef.current) {
        lastTimeRef.current = 0;
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const applyRippleImpulse = (tx: number, ty: number) => {
      const isMobile = window.innerWidth < 640;
      const radius = isMobile ? 190 : 260;
      const power = isMobile ? 440 : 580;

      for (let i = 0; i < DOODLES.length; i++) {
        const b = bodies[i];
        if (!b || b.cx < -5000) continue;
        const dx = b.cx + b.x - tx;
        const dy = b.cy + b.y - ty;
        const distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq) || 0.001;
          const falloff = Math.pow(1 - dist / radius, 1.45);
          const sens = DOODLES[i]!.sensitivity;
          const nx = dx / dist;
          const ny = dy / dist;
          const impulse = falloff * power * sens;
          b.vx += nx * impulse;
          b.vy += ny * impulse;
          b.vr += (nx >= 0 ? 1 : -1) * falloff * 105 * sens;
        }
      }
      wake();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (isInteractiveControl(e.target)) return;
      applyRippleImpulse(e.clientX, e.clientY);
    };

    const onPointerLeave = (e: PointerEvent) => {
      if (e.pointerType !== "touch") {
        pointersRef.current.delete(e.pointerId);
      }
    };

    const onWindowBlur = () => {
      pointersRef.current.clear();
    };

    const onTouchStart = (e: TouchEvent) => {
      const allowRipple = !isInteractiveControl(e.target);
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (!t) continue;
        pointersRef.current.set(100 + t.identifier, { x: t.clientX, y: t.clientY });
        if (allowRipple) applyRippleImpulse(t.clientX, t.clientY);
      }
      wake();
    };

    const onTouchMove = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (!t) continue;
        pointersRef.current.set(100 + t.identifier, { x: t.clientX, y: t.clientY });
      }
      wake();
    };

    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (!t) continue;
        pointersRef.current.delete(100 + t.identifier);
      }
    };

    window.addEventListener("resize", measureCenters, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("blur", onWindowBlur, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", measureCenters);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none text-[#1D1916]"
    >
      {/* Subtle sketchbook paper tone */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#FBF8F3_0%,#F1EAE0_52%,#E8DFD3_100%)]" />
      {/* Faint hand-drawn dot-grid sketchbook texture */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(29,25,22,0.16) 0.7px, transparent 0.7px)",
          backgroundSize: "28px 28px",
        }}
      />

      {DOODLES.map((item, idx) => (
        <div
          key={`${item.kind}-${idx}`}
          ref={(node) => {
            outerRefs.current[idx] = node;
          }}
          className={`absolute will-change-transform ${item.hideMobile ? "hidden sm:block" : "block"}`}
          style={{
            top: item.top,
            left: item.left,
            width: `${item.size}px`,
            height: `${item.size}px`,
          }}
        >
          <div
            className="doodle-float size-full will-change-transform"
            style={{
              opacity: item.opacity,
              animationName: item.anim,
              animationDuration: `${item.duration}s`,
              animationDelay: `${item.delay}s`,
              ["--doodle-rot" as string]: `${item.rotate}deg`,
            }}
          >
            <DoodleGlyph kind={item.kind} />
          </div>
        </div>
      ))}
    </div>
  );
});
