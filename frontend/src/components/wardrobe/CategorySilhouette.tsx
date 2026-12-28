import type { WardrobeGarmentCategory } from "@/data/wardrobeItems";

interface CategorySilhouetteProps {
  category: WardrobeGarmentCategory;
}

/**
 * Transparent SVG positioning guide overlaid on the live camera preview.
 * Never rendered onto the captured Canvas photograph.
 */
export function CategorySilhouette({ category }: CategorySilhouetteProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-2 sm:p-4"
    >
      <svg
        viewBox="0 0 240 280"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        className="h-[88%] w-[90%] drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
      >
        {category === "tops" && (
          <path
            d="M84 32 L54 48 L22 92 L50 112 L68 86 L68 242 L172 242 L172 86 L190 112 L218 92 L186 48 L156 32 C146 48 94 48 84 32 Z"
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {category === "jackets" && (
          <g
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M88 30 L52 46 L20 132 L48 142 L68 86 L68 246 L172 246 L172 86 L192 142 L220 132 L188 46 L152 30" />
            <path d="M88 30 L120 64 L152 30" />
            <path d="M120 64 L120 246" strokeDasharray="4 6" />
          </g>
        )}

        {category === "bottoms" && (
          <g
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M64 26 L176 26 L192 252 L136 252 L120 116 L104 252 L48 252 Z" />
            <path d="M66 48 L174 48" strokeDasharray="4 5" />
          </g>
        )}

        {category === "dresses" && (
          <g
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M88 26 L74 88 L36 252 L204 252 L166 88 L152 26 C140 44 100 44 88 26 Z" />
            <path d="M76 92 L164 92" strokeDasharray="4 5" />
          </g>
        )}

        {category === "shoes" && (
          <path
            d="M36 184 L36 112 L74 104 L106 144 C126 154 156 158 188 160 C206 162 214 174 214 190 L214 204 L36 204 Z"
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {category === "accessories" && (
          <g
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M86 92 C86 52 154 52 154 92" />
            <rect x="46" y="92" width="148" height="128" rx="22" />
          </g>
        )}

        {category === "other" && (
          <rect
            x="40"
            y="40"
            width="160"
            height="200"
            rx="24"
            stroke="rgba(255,255,255,0.78)"
            strokeWidth="2.2"
            strokeDasharray="7 5"
          />
        )}
      </svg>

      <span className="mt-1 rounded-full bg-black/50 px-3 py-1 text-[10px] font-medium tracking-wide text-white/95 backdrop-blur-sm sm:text-[11px]">
        Align your garment within the outline.
      </span>
    </div>
  );
}
