import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { LiquidHeart } from "@/components/wardrobe/LiquidHeart";
import type { WardrobeItem } from "@/data/wardrobeItems";

interface WardrobeProductCardProps {
  item: WardrobeItem;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  onDelete: (item: WardrobeItem) => void;
  onSelect: (item: WardrobeItem) => void;
  index?: number;
}

/**
 * Interactive glass wardrobe card with subtle pointer-tracked 3D tilt,
 * gentle lift, animated liquid-fill heart favourite toggle, and folding
 * collapse exit transition on delete.
 */
export const WardrobeProductCard = React.forwardRef<
  HTMLDivElement,
  WardrobeProductCardProps
>(function WardrobeProductCard(
  { item, isFavourite, onToggleFavourite, onDelete, onSelect, index = 0 },
  ref,
) {
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = React.useState({ rx: 0, ry: 0 });
  const [hovered, setHovered] = React.useState(false);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0 });
    setHovered(false);
  };

  return (
    <motion.div
      ref={ref}
      layout={!prefersReduced}
      initial={
        prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }
      }
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
        scaleY: 1,
        rotateX: 0,
      }}
      exit={
        prefersReduced
          ? { opacity: 0, transition: { duration: 0.16 } }
          : {
              opacity: 0,
              scale: 0.72,
              scaleY: 0.34,
              rotateX: 16,
              filter: "blur(3px)",
              transition: {
                duration: 0.36,
                ease: [0.22, 1, 0.36, 1],
              },
            }
      }
      transition={{
        opacity: { duration: 0.32, delay: Math.min(index * 0.035, 0.2) },
        y: {
          duration: 0.34,
          delay: Math.min(index * 0.035, 0.2),
          ease: [0.22, 1, 0.36, 1],
        },
        scale: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
        layout: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
      }}
      style={{ perspective: "900px", transformOrigin: "center top" }}
      onPointerMove={handleMove}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={handleLeave}
      className="group relative"
    >
      <motion.div
        animate={
          prefersReduced
            ? undefined
            : {
                rotateX: tilt.rx,
                rotateY: tilt.ry,
                y: hovered ? -5 : 0,
              }
        }
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="relative flex h-full flex-col overflow-hidden rounded-[22px] border border-white/75 bg-gradient-to-br from-[#FBF7F0]/72 via-[#F3ECE1]/52 to-[#F8F3EB]/64 p-4 shadow-[0_12px_30px_rgba(48,36,26,0.06),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-md transition-[border-color,box-shadow] duration-300 hover:border-[#535B3D]/35 hover:shadow-[0_22px_44px_rgba(42,32,22,0.12),inset_0_1px_0_rgba(255,255,255,0.95)]"
      >
        {/* Subtle top diagonal glass sheen on hover */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.45)_0%,transparent_42%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* Delete action (top-left, subtle frosted icon button) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(item);
          }}
          aria-label={`Remove ${item.name} from wardrobe`}
          title={`Remove ${item.name}`}
          className="absolute left-3 top-3 z-20 inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-white/80 bg-[#FBF8F3]/82 text-[#6B5E52] opacity-80 backdrop-blur-md transition-all duration-200 hover:border-[#7A2E2A]/30 hover:bg-[#FAF1EE] hover:text-[#7A2E2A] sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          <Trash2 className="size-3.5 stroke-[1.75]" />
        </button>

        {/* Liquid-fill heart favourite toggle (top-right) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavourite(item.id);
          }}
          aria-label={
            isFavourite
              ? `Remove ${item.name} from favourites`
              : `Add ${item.name} to favourites`
          }
          aria-pressed={isFavourite}
          className={`absolute right-3 top-3 z-20 inline-flex size-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 ${
            isFavourite
              ? "border-[#535B3D]/25 bg-[#FBF8F3]/92 text-[#535B3D] shadow-[0_4px_12px_rgba(68,74,48,0.16)]"
              : "border-white/80 bg-[#FBF8F3]/82 text-[#5C5349] opacity-90 hover:border-[#535B3D]/30 hover:bg-white hover:text-[#535B3D] sm:opacity-80 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          }`}
        >
          <LiquidHeart filled={isFavourite} size={17} />
        </button>

        {/* Product image button */}
        <button
          type="button"
          onClick={() => onSelect(item)}
          aria-label={`View details for ${item.name}`}
          className="relative z-10 flex flex-1 cursor-pointer flex-col items-center text-left outline-none focus-visible:ring-2 focus-visible:ring-[#535B3D]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
        >
          <div className="relative flex aspect-[4/4.2] w-full items-center justify-center p-2">
            {/* Soft radial halo on hover */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-5 rounded-full bg-[#FFFDF8]/75 blur-xl transition-opacity duration-300 group-hover:opacity-90 sm:opacity-0"
            />
            <motion.img
              src={item.thumbnailUrl || item.image}
              alt={item.name}
              draggable={false}
              animate={
                prefersReduced
                  ? undefined
                  : {
                      scale: hovered ? 1.07 : 1,
                      y: hovered ? -6 : 0,
                    }
              }
              transition={{ type: "spring", stiffness: 280, damping: 20 }}
              className="relative z-10 max-h-full max-w-full select-none object-contain drop-shadow-[0_12px_18px_rgba(38,28,20,0.16)] transition-[filter] duration-300 group-hover:drop-shadow-[0_20px_26px_rgba(32,24,18,0.24)]"
            />
          </div>

          <div className="mt-2.5 w-full border-t border-[#1E1A16]/8 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[10px] font-medium uppercase tracking-[0.16em] text-[#6D6357]">
                {item.subcategory}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[10px] text-[#6D6357]">
                <span
                  aria-hidden="true"
                  className="inline-block size-2 rounded-full border border-[#1E1A16]/15"
                  style={{ backgroundColor: item.swatchHex }}
                />
                {item.season}
              </span>
            </div>
            <h3 className="mt-0.5 truncate text-[13.5px] font-medium text-[#1E1A16]">
              {item.name}
            </h3>
          </div>
        </button>
      </motion.div>
    </motion.div>
  );
});
