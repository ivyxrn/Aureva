import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Layers, Sun, Trash2, X } from "lucide-react";
import { LiquidHeart } from "@/components/wardrobe/LiquidHeart";
import {
  WARDROBE_CATEGORIES,
  type WardrobeItem,
} from "@/data/wardrobeItems";

interface WardrobeDetailModalProps {
  item: WardrobeItem | null;
  isFavourite: boolean;
  onToggleFavourite: (id: string) => void;
  onDelete: (item: WardrobeItem) => void;
  onClose: () => void;
}

/**
 * Frosted glass detail modal displaying a larger interactive garment cutout
 * alongside palette, fabric, season, and editorial styling notes.
 */
export function WardrobeDetailModal({
  item,
  isFavourite,
  onToggleFavourite,
  onDelete,
  onClose,
}: WardrobeDetailModalProps) {
  const prefersReduced = useReducedMotion();

  React.useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  const categoryLabel = item
    ? (WARDROBE_CATEGORIES.find((c) => c.id === item.category)?.label ?? item.category)
    : "";

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={item.name}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#231D17]/32 p-4 backdrop-blur-[8px] sm:p-6"
        >
          <motion.div
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 20, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 14, scale: 0.97 }
            }
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid w-full max-w-[760px] grid-cols-1 overflow-hidden rounded-[28px] border border-white/85 bg-[#FBF7F0]/92 shadow-[0_32px_84px_rgba(28,22,16,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl sm:grid-cols-12"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close item details"
              className="absolute right-4 top-4 z-20 inline-flex size-9 items-center justify-center rounded-full border border-[#1E1A16]/12 bg-white/75 text-[#463F37] transition-colors hover:bg-white hover:text-[#1E1A16]"
            >
              <X className="size-4 stroke-[1.8]" />
            </button>

            {/* Left Stage: Large Transparent Garment Cutout */}
            <div className="relative flex min-h-[250px] items-center justify-center overflow-hidden bg-gradient-to-br from-[#F4ECE0] via-[#ECE2D3] to-[#E5D9C7] p-8 sm:col-span-6 sm:min-h-[380px]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-8 rounded-full bg-[#FFFDF8]/65 blur-2xl"
              />
              <motion.img
                src={item.image}
                alt={item.name}
                draggable={false}
                initial={prefersReduced ? undefined : { scale: 0.92, y: 8 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 max-h-[300px] w-auto select-none object-contain drop-shadow-[0_24px_34px_rgba(32,24,18,0.24)]"
              />
            </div>

            {/* Right Panel: Garment Details & Actions */}
            <div className="flex flex-col justify-between p-6 sm:col-span-6 sm:p-8">
              <div>
                <div className="flex flex-wrap items-center gap-2 pr-8">
                  <span className="rounded-full bg-[#535B3D]/12 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-[#464E33]">
                    {categoryLabel}
                  </span>
                  <span className="text-[11px] text-[#6B6155]">
                    {item.subcategory}
                  </span>
                </div>

                <h2 className="mt-3 font-editorial text-[32px] font-normal leading-[1.08] tracking-tight text-[#1E1A16]">
                  {item.name}
                </h2>

                <p className="mt-3 text-sm leading-[1.68] text-[#4C443B]">
                  {item.note}
                </p>

                <dl className="mt-5 grid grid-cols-1 gap-2.5 border-t border-[#1E1A16]/10 pt-4 text-xs">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-[#6B6155]">
                      <span
                        aria-hidden="true"
                        className="inline-block size-3 rounded-full border border-[#1E1A16]/15"
                        style={{ backgroundColor: item.swatchHex }}
                      />
                      Colour
                    </dt>
                    <dd className="font-medium text-[#1E1A16]">{item.colorName}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-[#6B6155]">
                      <Layers className="size-3.5 stroke-[1.7]" />
                      Fabric
                    </dt>
                    <dd className="font-medium text-[#1E1A16]">{item.fabric}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="flex items-center gap-2 text-[#6B6155]">
                      <Sun className="size-3.5 stroke-[1.7]" />
                      Edit
                    </dt>
                    <dd className="font-medium text-[#1E1A16]">{item.season}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-6 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleFavourite(item.id)}
                  aria-pressed={isFavourite}
                  className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-full border px-5 py-2.5 text-[13px] font-medium transition-all duration-300 ${
                    isFavourite
                      ? "border-[#535B3D]/35 bg-[#535B3D]/12 text-[#3E452D] shadow-[0_6px_18px_rgba(68,74,48,0.12)]"
                      : "border-[#535B3D]/28 bg-white/75 text-[#1E1A16] hover:bg-white"
                  }`}
                >
                  <LiquidHeart filled={isFavourite} size={18} />
                  {isFavourite ? "Saved to Favourites" : "Add to Favourites"}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item)}
                  aria-label={`Delete ${item.name}`}
                  title={`Delete ${item.name}`}
                  className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#7A2E2A]/20 bg-white/75 text-[#7A2E2A] transition-colors hover:border-[#7A2E2A]/35 hover:bg-[#FAF1EE]"
                >
                  <Trash2 className="size-4 stroke-[1.75]" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
