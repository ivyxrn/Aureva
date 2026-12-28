import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  LayoutGrid,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { StudioBackdrop } from "@/components/dashboard/StudioBackdrop";
import {
  AddItemsModal,
  mapApiItemToWardrobeItem,
} from "@/components/wardrobe/AddItemsModal";
import { LiquidHeart } from "@/components/wardrobe/LiquidHeart";
import { WardrobeDetailModal } from "@/components/wardrobe/WardrobeDetailModal";
import { WardrobeCategoryIcon } from "@/components/wardrobe/WardrobeIcons";
import { WardrobeProductCard } from "@/components/wardrobe/WardrobeProductCard";
import { useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import { deleteWardrobeItemApi } from "@/lib/api";
import {
  getCachedWardrobeSync,
  invalidateWardrobeCache,
  loadWardrobeWithCache,
} from "@/lib/wardrobeCache";
import { getUserDisplayName } from "@/lib/authDisplay";
import {
  addUserFavorite,
  fetchUserFavorites,
  removeUserFavorite,
} from "@/lib/favoritesService";
import {
  WARDROBE_CATEGORIES,
  type WardrobeCategoryId,
  type WardrobeGarmentCategory,
  type WardrobeItem,
  type WardrobeSeasonTag,
} from "@/data/wardrobeItems";

interface PendingDelete {
  id: string;
  item: WardrobeItem;
  wasFavourite: boolean;
  /** True once the card's 360ms collapse animation finishes and the toast appears */
  toastVisible: boolean;
  /** Epoch ms when the 5,000ms undo window started */
  startedAt: number;
}

const UNDO_WINDOW_MS = 5000;
const COLLAPSE_DELAY_MS = 320;

type SeasonFilter = "All" | WardrobeSeasonTag | "Favourites";

const SEASON_FILTERS: SeasonFilter[] = [
  "All",
  "Favourites",
  "Summer",
  "Layering",
  "Evening",
  "Everyday",
];

/**
 * Interactive single-garment cutout inside the "All Items" bento overview cards.
 * Each item floats gently, lifts with subtle 3D tilt on hover, and opens its
 * detail modal when clicked.
 */
function BentoGarmentTile({
  item,
  isFavourite,
  onSelect,
  index,
  sizeClass,
}: {
  item: WardrobeItem;
  isFavourite: boolean;
  onSelect: (item: WardrobeItem) => void;
  index: number;
  sizeClass: string;
}) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = React.useState(false);

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(item)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      aria-label={`View ${item.name}`}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.42,
        delay: Math.min(index * 0.045, 0.35),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`group relative flex cursor-pointer items-center justify-center rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[#535B3D]/55 ${sizeClass}`}
    >
      {/* Subtle floating radial highlight on hover */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-1 rounded-2xl bg-[#FFFDF8]/70 blur-md transition-opacity duration-300 ${
          hovered ? "opacity-90" : "opacity-0"
        }`}
      />

      {isFavourite && (
        <span
          aria-label="Saved in favourites"
          className="absolute right-0.5 top-0.5 z-20 inline-flex size-5 items-center justify-center rounded-full bg-[#535B3D] text-[#FBF7F0] shadow-sm"
        >
          <Heart className="size-2.5 fill-current stroke-[2]" />
        </span>
      )}

      <motion.img
        src={item.thumbnailUrl || item.image}
        alt={item.name}
        draggable={false}
        animate={
          prefersReduced
            ? undefined
            : {
                y: hovered ? -9 : 0,
                scale: hovered ? 1.09 : 1,
                rotate: hovered ? (index % 2 === 0 ? -1.4 : 1.4) : 0,
              }
        }
        transition={{ type: "spring", stiffness: 280, damping: 19 }}
        className={`relative z-10 max-h-full max-w-full select-none rounded-xl object-contain transition-[filter] duration-300 ${
          hovered
            ? "drop-shadow-[0_18px_22px_rgba(30,22,16,0.28)]"
            : "drop-shadow-[0_10px_14px_rgba(38,30,22,0.16)]"
        }`}
      />

      {/* Crisp floating label tooltip on hover */}
      <AnimatePresence>
        {hovered && (
          <motion.span
            initial={{ opacity: 0, y: 6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute -bottom-2 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/85 bg-[#FBF8F3]/95 px-2.5 py-1 text-[10.5px] font-medium text-[#1E1A16] shadow-[0_8px_20px_rgba(32,26,20,0.16)] backdrop-blur-md"
          >
            {item.name}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/**
 * Organized category overview card inside the "All Items" bento view.
 * Keeps a fixed compact height with a smooth horizontal sliding strip for items.
 */
function BentoCategoryCard({
  categoryId,
  title,
  items,
  favourites,
  onOpenCategory,
  onSelectItem,
  delay = 0,
}: {
  categoryId: WardrobeGarmentCategory;
  title: string;
  items: WardrobeItem[];
  favourites: Set<string>;
  onOpenCategory: (id: WardrobeCategoryId) => void;
  onSelectItem: (item: WardrobeItem) => void;
  tileHeightClass?: string;
  gridClass?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();
  const trackRef = React.useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const updateScrollButtons = React.useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    updateScrollButtons();
    window.addEventListener("resize", updateScrollButtons);
    return () => window.removeEventListener("resize", updateScrollButtons);
  }, [items.length, updateScrollButtons]);

  const slideBy = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.75));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return (
    <motion.section
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className="group/card relative flex h-[206px] flex-col justify-start rounded-[22px] border border-white/75 bg-gradient-to-br from-[#F9F4EC]/74 via-[#F3EBE0]/52 to-[#F7F1E8]/62 p-4 shadow-[0_10px_28px_rgba(48,36,26,0.05),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-md transition-[border-color,box-shadow] duration-300 hover:border-white/95 hover:shadow-[0_18px_38px_rgba(42,32,22,0.09),inset_0_1px_0_rgba(255,255,255,0.95)] sm:h-[222px] sm:p-5"
    >
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenCategory(categoryId)}
          className="group/btn inline-flex items-center gap-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#535B3D]/50"
        >
          <h3 className="font-editorial text-[22px] font-medium leading-none tracking-tight text-[#1E1A16] sm:text-[24px]">
            {title}
          </h3>
          <span className="text-[13px] font-normal text-[#6C6155]">
            ({items.length})
          </span>
          <ChevronRight className="size-4 stroke-[1.7] text-[#6C6155] transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:text-[#1E1A16]" />
        </button>

        {items.length > 0 && (canScrollLeft || canScrollRight) && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canScrollLeft}
              onClick={() => slideBy(-1)}
              aria-label={`Scroll ${title} left`}
              className="inline-flex size-7 items-center justify-center rounded-full border border-[#1E1A16]/12 bg-white/75 text-[#1E1A16] transition-colors hover:bg-white disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <button
              type="button"
              disabled={!canScrollRight}
              onClick={() => slideBy(1)}
              aria-label={`Scroll ${title} right`}
              className="inline-flex size-7 items-center justify-center rounded-full border border-[#1E1A16]/12 bg-white/75 text-[#1E1A16] transition-colors hover:bg-white disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {items.length > 0 ? (
        <div
          ref={trackRef}
          onScroll={updateScrollButtons}
          className="flex flex-1 items-center gap-3 overflow-x-auto overflow-y-hidden scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item, idx) => (
            <BentoGarmentTile
              key={item.id}
              item={item}
              isFavourite={favourites.has(item.id)}
              onSelect={onSelectItem}
              index={idx}
              sizeClass="size-[104px] shrink-0 p-1 sm:size-[120px]"
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-[#1E1A16]/14 bg-white/25 px-4 text-center text-xs text-[#6B6155]">
          No items in this category yet.
        </div>
      )}
    </motion.section>
  );
}

export function WardrobePage() {
  const { navigateWithReveal } = useClipReveal();
  const prefersReduced = useReducedMotion();

  const [items, setItems] = React.useState<WardrobeItem[]>([]);
  const [itemsLoading, setItemsLoading] = React.useState(true);
  const [itemsError, setItemsError] = React.useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] =
    React.useState<WardrobeCategoryId>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [seasonFilter, setSeasonFilter] = React.useState<SeasonFilter>("All");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"overview" | "grid">("overview");
  const [favourites, setFavourites] = React.useState<Set<string>>(() => new Set());
  const [favsLoading, setFavsLoading] = React.useState(false);
  const [favsError, setFavsError] = React.useState<string | null>(null);
  const [activeItem, setActiveItem] = React.useState<WardrobeItem | null>(null);
  const [addModalOpen, setAddModalOpen] = React.useState(false);
  const [pendingDeletes, setPendingDeletes] = React.useState<PendingDelete[]>([]);
  const deleteTimersRef = React.useRef<
    Map<string, { showTimer?: number; expireTimer?: number }>
  >(new Map());
  const inFlightFavsRef = React.useRef<Set<string>>(new Set());
  const favouritesRef = React.useRef<Set<string>>(favourites);
  const favErrorTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    favouritesRef.current = favourites;
  }, [favourites]);

  const { user, accessToken } = useAuth();
  const userId = user?.id ?? null;
  const username = getUserDisplayName(user);

  const loadWardrobeItems = React.useCallback(
    async (forceRefresh = false) => {
      if (!userId || !accessToken) {
        setItems([]);
        setItemsLoading(false);
        setItemsError(null);
        return;
      }

      const cached = !forceRefresh ? getCachedWardrobeSync(userId) : null;
      if (cached) {
        setItems(cached.map(mapApiItemToWardrobeItem));
        setItemsLoading(false);
      } else {
        setItemsLoading(true);
      }

      setItemsError(null);
      try {
        const entry = await loadWardrobeWithCache({
          userId,
          accessToken,
          forceRefresh,
        });
        setItems(entry.items.map(mapApiItemToWardrobeItem));
      } catch (err) {
        if (!cached) {
          setItemsError(
            err instanceof Error
              ? err.message
              : "Unable to load your wardrobe right now.",
          );
        }
      } finally {
        setItemsLoading(false);
      }
    },
    [userId, accessToken],
  );

  // Load authenticated user's wardrobe items & persisted favourites from Supabase
  React.useEffect(() => {
    inFlightFavsRef.current.clear();
    if (!userId || !accessToken) {
      setItems([]);
      setItemsLoading(false);
      setItemsError(null);
      setFavourites(new Set());
      setFavsLoading(false);
      setFavsError(null);
      setActiveItem(null);
      setPendingDeletes([]);
      return;
    }

    let cancelled = false;
    void loadWardrobeItems();
    setFavourites(new Set());
    setFavsLoading(true);
    setFavsError(null);

    void fetchUserFavorites(userId).then(({ ids, error }) => {
      if (cancelled) return;
      setFavourites(ids);
      setFavsError(error);
      setFavsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [userId, accessToken, loadWardrobeItems]);

  // Clean up all pending timers on unmount
  React.useEffect(() => {
    const timersMap = deleteTimersRef.current;
    return () => {
      timersMap.forEach(({ showTimer, expireTimer }) => {
        if (showTimer) window.clearTimeout(showTimer);
        if (expireTimer) window.clearTimeout(expireTimer);
      });
      timersMap.clear();
      if (favErrorTimerRef.current) window.clearTimeout(favErrorTimerRef.current);
    };
  }, []);

  const showTransientFavError = React.useCallback((message: string, persistent = false) => {
    setFavsError(message);
    if (favErrorTimerRef.current) window.clearTimeout(favErrorTimerRef.current);
    if (!persistent) {
      favErrorTimerRef.current = window.setTimeout(() => {
        setFavsError(null);
      }, 5000);
    }
  }, []);

  const handleTabChange = (tab: string, originEl?: HTMLElement | null) => {
    if (tab === "home") {
      navigateWithReveal("/dashboard", originEl, { direction: "collapse" });
    }
  };

  const toggleFavourite = React.useCallback(
    (id: string) => {
      if (!userId) return;
      // Prevent conflicting duplicate requests during rapid clicks on the same item.
      if (inFlightFavsRef.current.has(id)) return;
      inFlightFavsRef.current.add(id);

      const shouldAdd = !favouritesRef.current.has(id);
      setFavourites((prev) => {
        const next = new Set(prev);
        if (shouldAdd) next.add(id);
        else next.delete(id);
        return next;
      });

      const op = shouldAdd
        ? addUserFavorite(userId, id)
        : removeUserFavorite(userId, id);

      void op.then((result) => {
        inFlightFavsRef.current.delete(id);
        if (result.error) {
          // Roll back optimistic state cleanly if Supabase rejects the write.
          setFavourites((prev) => {
            const next = new Set(prev);
            if (shouldAdd) next.delete(id);
            else next.add(id);
            return next;
          });
          showTransientFavError(result.error, Boolean(result.tableMissing));
        }
      });
    },
    [userId, showTransientFavError],
  );

  const finalizeDelete = React.useCallback(
    (id: string) => {
      const timers = deleteTimersRef.current.get(id);
      if (timers?.showTimer) window.clearTimeout(timers.showTimer);
      if (timers?.expireTimer) window.clearTimeout(timers.expireTimer);
      deleteTimersRef.current.delete(id);

      const wasFavourite = favouritesRef.current.has(id);
      let deletedItemSnapshot: WardrobeItem | undefined;
      setPendingDeletes((prev) => {
        deletedItemSnapshot = prev.find((p) => p.id === id)?.item;
        return prev.filter((p) => p.id !== id);
      });
      setItems((prev) => prev.filter((i) => i.id !== id));
      setFavourites((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });

      if (accessToken) {
        void deleteWardrobeItemApi(accessToken, id)
          .then(() => {
            if (userId) invalidateWardrobeCache(userId);
          })
          .catch((err) => {
          if (deletedItemSnapshot) {
            setItems((prev) => [deletedItemSnapshot!, ...prev]);
          }
          showTransientFavError(
            err instanceof Error
              ? err.message
              : "Could not delete item from wardrobe.",
          );
        });
      }

      // Clean up persisted favourite once the 5-second undo window expires.
      if (userId && wasFavourite) {
        void removeUserFavorite(userId, id);
      }
    },
    [userId, accessToken, showTransientFavError],
  );

  const handleDeleteItem = React.useCallback(
    (target: WardrobeItem) => {
      // Ignore if already queued for deletion
      if (deleteTimersRef.current.has(target.id)) return;
      const wasFavourite = favourites.has(target.id);
      const delay = prefersReduced ? 120 : COLLAPSE_DELAY_MS;

      setActiveItem((prev) => (prev?.id === target.id ? null : prev));

      // Temporarily hide item without permanently removing from `items`
      setPendingDeletes((prev) => [
        ...prev,
        {
          id: target.id,
          item: target,
          wasFavourite,
          toastVisible: false,
          startedAt: Date.now() + delay,
        },
      ]);

      const showTimer = window.setTimeout(() => {
        const startedAt = Date.now();
        setPendingDeletes((prev) =>
          prev.map((p) =>
            p.id === target.id ? { ...p, toastVisible: true, startedAt } : p,
          ),
        );

        const expireTimer = window.setTimeout(() => {
          finalizeDelete(target.id);
        }, UNDO_WINDOW_MS);

        const entry = deleteTimersRef.current.get(target.id);
        if (entry) entry.expireTimer = expireTimer;
      }, delay);

      deleteTimersRef.current.set(target.id, { showTimer });
    },
    [favourites, prefersReduced, finalizeDelete],
  );

  const handleUndoDelete = React.useCallback((id?: string) => {
    setPendingDeletes((prev) => {
      const target = id ? prev.find((p) => p.id === id) : prev[prev.length - 1];
      if (!target) return prev;
      const timers = deleteTimersRef.current.get(target.id);
      if (timers?.showTimer) window.clearTimeout(timers.showTimer);
      if (timers?.expireTimer) window.clearTimeout(timers.expireTimer);
      deleteTimersRef.current.delete(target.id);
      // Item never left `items`, so simply removing from `pendingDeletes`
      // restores it at its exact original category, index, and favourite state.
      return prev.filter((p) => p.id !== target.id);
    });
  }, []);

  const pendingIds = React.useMemo(
    () => new Set(pendingDeletes.map((p) => p.id)),
    [pendingDeletes],
  );

  const visibleItems = React.useMemo(
    () => items.filter((item) => !pendingIds.has(item.id)),
    [items, pendingIds],
  );

  const visibleToasts = React.useMemo(
    () => pendingDeletes.filter((p) => p.toastVisible),
    [pendingDeletes],
  );

  const getLiveItems = React.useCallback(
    (cat: WardrobeCategoryId) =>
      cat === "all"
        ? visibleItems
        : visibleItems.filter((item) => item.category === cat),
    [visibleItems],
  );

  const categoryItems = React.useMemo(
    () => getLiveItems(selectedCategory),
    [getLiveItems, selectedCategory],
  );

  const liveFavouriteCount = React.useMemo(
    () => visibleItems.filter((i) => favourites.has(i.id)).length,
    [visibleItems, favourites],
  );

  const activeCategoryCount = React.useMemo(
    () => new Set(visibleItems.map((i) => i.category)).size,
    [visibleItems],
  );

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categoryItems.filter((item) => {
      if (seasonFilter === "Favourites" && !favourites.has(item.id)) return false;
      if (
        seasonFilter !== "All" &&
        seasonFilter !== "Favourites" &&
        item.season !== seasonFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystack = `${item.name} ${item.category} ${item.subcategory} ${item.colorName} ${item.fabric} ${item.season} ${item.brand ?? ""} ${item.pattern ?? ""} ${item.style ?? ""} ${item.tags.join(" ")}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [categoryItems, searchQuery, seasonFilter, favourites]);

  const activeCategoryMeta =
    WARDROBE_CATEGORIES.find((c) => c.id === selectedCategory) ??
    WARDROBE_CATEGORIES[0]!;

  const hasActiveFilter =
    searchQuery.trim().length > 0 || seasonFilter !== "All";
  const showBentoOverview =
    selectedCategory === "all" && viewMode === "overview" && !hasActiveFilter;

  const resetFilters = () => {
    setSearchQuery("");
    setSeasonFilter("All");
  };

  const handleSelectCategory = (id: WardrobeCategoryId) => {
    setSelectedCategory(id);
    if (id !== "all") {
      setViewMode("grid");
    } else {
      setViewMode("overview");
    }
  };

  const topsItems = React.useMemo(() => getLiveItems("tops"), [getLiveItems]);
  const jacketItems = React.useMemo(() => getLiveItems("jackets"), [getLiveItems]);
  const bottomItems = React.useMemo(() => getLiveItems("bottoms"), [getLiveItems]);
  const dressItems = React.useMemo(() => getLiveItems("dresses"), [getLiveItems]);
  const shoeItems = React.useMemo(() => getLiveItems("shoes"), [getLiveItems]);

  return (
    <div className="relative flex min-h-svh w-full flex-col overflow-x-clip bg-[#EFE7DB] text-[#1E1A16]">
      <StudioBackdrop showRug={false} />

      <DashboardNavbar
        username={username}
        activeTab="wardrobe"
        onTabChange={handleTabChange}
      />

      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 px-4 pb-14 pt-6 sm:px-6 lg:grid-cols-12 lg:gap-7 lg:px-8 lg:pb-10 lg:pt-7 xl:pr-32">
        {/* ── LEFT SIDEBAR: My Wardrobe, Live Stats, Category Navigation & Add CTA ── */}
        <motion.aside
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col lg:col-span-3"
        >
          <div className="px-1">
            <h1 className="font-editorial text-[42px] font-normal leading-[1.04] tracking-tight text-[#1E1A16] sm:text-[48px] xl:text-[52px]">
              My Wardrobe
            </h1>
            <p className="mt-2 text-[14.5px] text-[#4C443B]">
              Your personal style archive.
            </p>
          </div>

          {/* Live Dynamic Stats Card */}
          <div className="mt-5 grid grid-cols-3 divide-x divide-[#1E1A16]/10 rounded-[22px] border border-white/75 bg-[#FBF7F0]/62 px-2 py-4 text-center shadow-[0_12px_30px_rgba(44,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl">
            <div className="flex flex-col items-center px-1">
              <WardrobeCategoryIcon id="all" className="size-4 text-[#4B433B]" />
              <span className="mt-1.5 font-editorial text-[26px] font-medium leading-none text-[#1E1A16]">
                {itemsLoading ? "–" : visibleItems.length}
              </span>
              <span className="mt-1 text-[10.5px] text-[#665C51]">
                Total Items
              </span>
            </div>
            <div className="flex flex-col items-center px-1">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 text-[#4B433B]"
                aria-hidden="true"
              >
                <path d="M12 6a2 2 0 1 1 2 2c0 1-2 1.2-2 2.5" />
                <path d="M12 10.5 4.2 15.8A1.2 1.2 0 0 0 4.9 18h14.2a1.2 1.2 0 0 0 .7-2.2L12 10.5Z" />
              </svg>
              <span className="mt-1.5 font-editorial text-[26px] font-medium leading-none text-[#1E1A16]">
                {itemsLoading ? "–" : activeCategoryCount}
              </span>
              <span className="mt-1 text-[10.5px] text-[#665C51]">
                Categories
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSeasonFilter((prev) =>
                  prev === "Favourites" ? "All" : "Favourites",
                );
                setViewMode("grid");
                setFiltersOpen(true);
              }}
              className="group flex cursor-pointer flex-col items-center rounded-xl px-1 outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[#535B3D]/50"
            >
              <LiquidHeart filled={liveFavouriteCount > 0} size={17} />
              <span className="mt-1.5 font-editorial text-[26px] font-medium leading-none text-[#1E1A16]">
                {favsLoading ? "–" : liveFavouriteCount}
              </span>
              <span className="mt-1 text-[10.5px] text-[#665C51]">
                Favourites
              </span>
            </button>
          </div>

          {/* Mobile/Tablet Horizontal Category Pill Strip */}
          <nav
            aria-label="Wardrobe categories"
            className="mt-4 flex gap-2 overflow-x-auto pb-1 lg:hidden"
          >
            {WARDROBE_CATEGORIES.map((cat) => {
              const count = getLiveItems(cat.id).length;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-[12.5px] font-medium transition-all ${
                    isActive
                      ? "border-[#535B3D]/25 bg-[#DED9CC] text-[#1E1A16] shadow-sm"
                      : "border-white/75 bg-[#FBF8F3]/65 text-[#52493F]"
                  }`}
                >
                  <WardrobeCategoryIcon id={cat.id} className="size-4" />
                  <span>{cat.shortLabel}</span>
                  <span className="text-[11px] opacity-70">{count}</span>
                </button>
              );
            })}
          </nav>

          {/* Desktop Vertical Category Sidebar */}
          <nav
            aria-label="Wardrobe category sidebar"
            className="mt-5 hidden flex-col gap-1 lg:flex"
          >
            {WARDROBE_CATEGORIES.map((cat) => {
              const count = getLiveItems(cat.id).length;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`relative flex w-full cursor-pointer items-center justify-between rounded-2xl px-4 py-3 text-left text-[13.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#535B3D]/50 ${
                    isActive
                      ? "text-[#1E1A16]"
                      : "text-[#4D453C] hover:bg-white/45 hover:text-[#1E1A16]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="wardrobe-active-cat"
                      transition={{ type: "spring", stiffness: 320, damping: 28 }}
                      className="absolute inset-0 rounded-2xl border border-white/65 bg-[#DCD7C8]/82 shadow-[0_6px_16px_rgba(42,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.75)]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-3">
                    <WardrobeCategoryIcon id={cat.id} className="size-[18px]" />
                    <span>{cat.label}</span>
                  </span>
                  <span className="relative z-10 tabular-nums text-[13px] text-[#4E453C]">
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* + Add New Item CTA */}
          <div className="mt-5 flex justify-start lg:mt-6 lg:justify-center">
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -2 }}
              whileTap={prefersReduced ? undefined : { scale: 0.98 }}
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-[#535B3D] px-7 py-3 text-[13px] font-medium tracking-wide text-[#F9F5EE] shadow-[0_10px_24px_rgba(68,74,48,0.28)] outline-none transition-colors hover:bg-[#464D33] focus-visible:ring-2 focus-visible:ring-[#535B3D] focus-visible:ring-offset-2"
            >
              <Plus className="size-4 stroke-[2]" />
              Add New Item
            </motion.button>
          </div>
        </motion.aside>

        {/* ── RIGHT MAIN GLASS PANEL: Interactive Wardrobe Canvas ── */}
        <motion.section
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex flex-col rounded-[28px] border border-white/80 bg-gradient-to-br from-[#FBF7F0]/68 via-[#F3ECE1]/48 to-[#F8F3EB]/58 p-5 shadow-[0_24px_60px_rgba(44,34,24,0.08),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl sm:p-7 lg:col-span-9"
        >
          {/* Top Header + Search + Controls */}
          <div className="flex flex-col gap-4 border-b border-[#1E1A16]/8 pb-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              {selectedCategory !== "all" && (
                <button
                  type="button"
                  onClick={() => handleSelectCategory("all")}
                  className="mb-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#5A5147] transition-colors hover:text-[#1E1A16]"
                >
                  <ArrowLeft className="size-3.5" />
                  Back to All Items
                </button>
              )}
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h2 className="font-editorial text-[30px] font-normal leading-tight tracking-tight text-[#1E1A16] sm:text-[34px]">
                  {selectedCategory === "all"
                    ? "Your Wardrobe Archive"
                    : activeCategoryMeta.label}
                </h2>
                <span className="text-[13px] font-medium text-[#6C6155]">
                  ({filteredItems.length}
                  {hasActiveFilter ? ` of ${categoryItems.length}` : ""}{" "}
                  {filteredItems.length === 1 ? "item" : "items"})
                </span>
              </div>
              <p className="mt-0.5 text-[13px] text-[#5B5248]">
                {activeCategoryMeta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-[240px] sm:flex-none">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#6B6156]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    selectedCategory === "all"
                      ? "Search your wardrobe..."
                      : `Search ${activeCategoryMeta.shortLabel.toLowerCase()}...`
                  }
                  aria-label="Search wardrobe items"
                  className="h-10 w-full rounded-full border border-white/85 bg-[#FBF8F3]/78 pl-10 pr-8 text-[13px] text-[#1E1A16] shadow-[0_4px_14px_rgba(44,34,24,0.04),inset_0_1px_0_rgba(255,255,255,0.9)] outline-none placeholder:text-[#7D7265] transition-all focus:border-[#535B3D]/45 focus:bg-white/95 focus:ring-2 focus:ring-[#535B3D]/15"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-full text-[#6B6156] hover:bg-[#1E1A16]/10 hover:text-[#1E1A16]"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                aria-label="Toggle filters"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((prev) => !prev)}
                className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-all ${
                  filtersOpen || seasonFilter !== "All"
                    ? "border-[#535B3D]/35 bg-[#535B3D] text-[#FBF7F0] shadow-sm"
                    : "border-white/85 bg-[#FBF8F3]/78 text-[#463F37] hover:bg-white"
                }`}
              >
                <SlidersHorizontal className="size-4 stroke-[1.7]" />
              </button>

              {selectedCategory === "all" && (
                <button
                  type="button"
                  aria-label={
                    viewMode === "overview"
                      ? "Switch to uniform grid view"
                      : "Switch to grouped category overview"
                  }
                  onClick={() =>
                    setViewMode((prev) =>
                      prev === "overview" ? "grid" : "overview",
                    )
                  }
                  className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full border transition-all ${
                    viewMode === "grid"
                      ? "border-[#535B3D]/35 bg-[#535B3D] text-[#FBF7F0] shadow-sm"
                      : "border-white/85 bg-[#FBF8F3]/78 text-[#463F37] hover:bg-white"
                  }`}
                >
                  <LayoutGrid className="size-4 stroke-[1.7]" />
                </button>
              )}
            </div>
          </div>

          {/* Expandable Inline Filter Pills */}
          <AnimatePresence>
            {filtersOpen && (
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap items-center gap-2 border-b border-[#1E1A16]/8 py-3.5">
                  <span className="mr-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#6E6357]">
                    Filter
                  </span>
                  {SEASON_FILTERS.map((f) => {
                    const active = seasonFilter === f;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setSeasonFilter(f)}
                        className={`rounded-full border px-3.5 py-1 text-[12px] font-medium transition-all ${
                          active
                            ? "border-[#535B3D]/30 bg-[#535B3D] text-[#FBF7F0]"
                            : "border-white/80 bg-white/55 text-[#4E463D] hover:bg-white"
                        }`}
                      >
                        {f === "Favourites"
                          ? `Favourites (${liveFavouriteCount})`
                          : f}
                      </button>
                    );
                  })}
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="ml-auto text-[11.5px] font-medium text-[#535B3D] underline-offset-4 hover:underline"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subtle Inline Favourites Sync Notice (e.g. missing migration or network error) */}
          <AnimatePresence>
            {favsError && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mt-3 flex items-start justify-between gap-3 rounded-2xl border border-[#7A2E2A]/25 bg-[#FAF1EE]/88 px-4 py-2.5 text-xs leading-relaxed text-[#7A2E2A] backdrop-blur-md"
              >
                <p>{favsError}</p>
                <button
                  type="button"
                  onClick={() => setFavsError(null)}
                  aria-label="Dismiss favourites notice"
                  className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-[#7A2E2A]/10"
                >
                  <X className="size-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Dynamic Wardrobe Content Area ── */}
          <div className="mt-5 flex-1">
            {itemsLoading ? (
              <div
                aria-label="Loading wardrobe items"
                className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4"
              >
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col rounded-[22px] border border-white/75 bg-white/45 p-4 shadow-sm"
                  >
                    <div className="aspect-[4/4.2] w-full animate-pulse rounded-2xl bg-[#1E1A16]/8" />
                    <div className="mt-3 h-3 w-16 animate-pulse rounded bg-[#1E1A16]/8" />
                    <div className="mt-1.5 h-4 w-28 animate-pulse rounded bg-[#1E1A16]/10" />
                  </div>
                ))}
              </div>
            ) : itemsError ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[22px] border border-[#7A2E2A]/20 bg-[#FAF1EE]/75 p-8 text-center">
                <p className="font-editorial text-[24px] text-[#1E1A16]">
                  Could not load your wardrobe
                </p>
                <p className="mt-1.5 max-w-[38ch] text-sm text-[#7A2E2A]">
                  {itemsError}
                </p>
                <button
                  type="button"
                  onClick={() => void loadWardrobeItems(true)}
                  className="mt-5 rounded-full bg-[#535B3D] px-6 py-2.5 text-[12.5px] font-medium text-[#FBF7F0] transition-colors hover:bg-[#464D33]"
                >
                  Try Again
                </button>
              </div>
            ) : visibleItems.length === 0 ? (
              <motion.div
                key="wardrobe-empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex min-h-[340px] flex-col items-center justify-center rounded-[22px] border border-dashed border-[#1E1A16]/16 bg-white/30 p-8 text-center"
              >
                <p className="font-editorial text-[28px] text-[#1E1A16]">
                  Your wardrobe is waiting.
                </p>
                <p className="mt-2 max-w-[40ch] text-sm leading-relaxed text-[#5B5248]">
                  Start building your personal style archive by adding your first
                  clothing items.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#535B3D] px-6 py-3 text-[13px] font-medium text-[#FBF7F0] shadow-[0_10px_24px_rgba(68,74,48,0.24)] transition-colors hover:bg-[#464D33]"
                  >
                    <Plus className="size-4 stroke-[2]" />
                    Add Your First Item
                  </button>
                  {pendingDeletes.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleUndoDelete()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#535B3D]/30 bg-white/80 px-5 py-3 text-[13px] font-medium text-[#1E1A16] transition-colors hover:bg-white"
                    >
                      <RotateCcw className="size-3.5" />
                      Undo
                    </button>
                  )}
                </div>
              </motion.div>
            ) : (
              <AnimatePresence mode="wait">
              {showBentoOverview ? (
                /* 1) ALL ITEMS: Organized Category Bento Overview (matches reference blueprint) */
                <motion.div
                  key="bento-overview"
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 gap-4 xl:grid-cols-12"
                >
                  {/* Row 1: Tops + Jackets / Hoodies */}
                  <div className="xl:col-span-6">
                    <BentoCategoryCard
                      categoryId="tops"
                      title="Tops"
                      items={topsItems}
                      favourites={favourites}
                      onOpenCategory={handleSelectCategory}
                      onSelectItem={setActiveItem}
                      gridClass="grid-cols-3 sm:grid-cols-5"
                      tileHeightClass="h-[116px] sm:h-[132px] w-full p-1"
                      delay={0.02}
                    />
                  </div>
                  <div className="xl:col-span-6">
                    <BentoCategoryCard
                      categoryId="jackets"
                      title="Jackets / Hoodies"
                      items={jacketItems}
                      favourites={favourites}
                      onOpenCategory={handleSelectCategory}
                      onSelectItem={setActiveItem}
                      gridClass="grid-cols-2 sm:grid-cols-4"
                      tileHeightClass="h-[118px] sm:h-[132px] w-full p-1"
                      delay={0.07}
                    />
                  </div>

                  {/* Row 2: Pants / Skirts + Dresses */}
                  <div className="xl:col-span-8">
                    <BentoCategoryCard
                      categoryId="bottoms"
                      title="Pants / Skirts"
                      items={bottomItems}
                      favourites={favourites}
                      onOpenCategory={handleSelectCategory}
                      onSelectItem={setActiveItem}
                      gridClass="grid-cols-3 sm:grid-cols-4 md:grid-cols-7"
                      tileHeightClass="h-[126px] sm:h-[154px] w-full p-0.5"
                      delay={0.12}
                    />
                  </div>
                  <div className="xl:col-span-4">
                    <BentoCategoryCard
                      categoryId="dresses"
                      title="Dresses"
                      items={dressItems}
                      favourites={favourites}
                      onOpenCategory={handleSelectCategory}
                      onSelectItem={setActiveItem}
                      gridClass="grid-cols-3"
                      tileHeightClass="h-[138px] sm:h-[154px] w-full p-0.5"
                      delay={0.17}
                    />
                  </div>

                  {/* Row 3: Shoes */}
                  <div className="xl:col-span-12">
                    <BentoCategoryCard
                      categoryId="shoes"
                      title="Shoes"
                      items={shoeItems}
                      favourites={favourites}
                      onOpenCategory={handleSelectCategory}
                      onSelectItem={setActiveItem}
                      gridClass="grid-cols-2 sm:grid-cols-4"
                      tileHeightClass="h-[104px] sm:h-[122px] w-full max-w-[200px] p-1"
                      delay={0.22}
                    />
                  </div>
                </motion.div>
              ) : filteredItems.length > 0 ? (
                /* 2) Single Category View OR All Items Grid View OR Active Search/Filter */
                <motion.div
                  key={`${selectedCategory}-${seasonFilter}-${viewMode}`}
                  layout={!prefersReduced}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                  transition={{
                    duration: 0.28,
                    ease: [0.22, 1, 0.36, 1],
                    layout: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                  }}
                  className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredItems.map((item, idx) => (
                      <WardrobeProductCard
                        key={item.id}
                        item={item}
                        isFavourite={favourites.has(item.id)}
                        onToggleFavourite={toggleFavourite}
                        onDelete={handleDeleteItem}
                        onSelect={setActiveItem}
                        index={idx}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>
              ) : (
                /* 3) Empty Category or Search / Filter State */
                <motion.div
                  key="empty-state"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex min-h-[300px] flex-col items-center justify-center rounded-[22px] border border-dashed border-[#1E1A16]/16 bg-white/30 p-8 text-center"
                >
                  <p className="font-editorial text-[26px] text-[#1E1A16]">
                    {hasActiveFilter
                      ? "No pieces match your search"
                      : `No pieces left in ${activeCategoryMeta.label}`}
                  </p>
                  <p className="mt-1.5 max-w-[36ch] text-sm text-[#5B5248]">
                    {hasActiveFilter
                      ? "Try a different colour, fabric, or switch back to all items in your archive."
                      : "You can undo your last removal or browse another category in your archive."}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="rounded-full bg-[#535B3D] px-6 py-2.5 text-[12.5px] font-medium text-[#FBF7F0] transition-colors hover:bg-[#464D33]"
                      >
                        Clear search &amp; filters
                      </button>
                    )}
                    {!hasActiveFilter && selectedCategory !== "all" && (
                      <button
                        type="button"
                        onClick={() => handleSelectCategory("all")}
                        className="rounded-full border border-[#535B3D]/30 bg-white/75 px-6 py-2.5 text-[12.5px] font-medium text-[#1E1A16] transition-colors hover:bg-white"
                      >
                        Back to All Items
                      </button>
                    )}
                    {pendingDeletes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleUndoDelete()}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#535B3D] px-6 py-2.5 text-[12.5px] font-medium text-[#FBF7F0] transition-colors hover:bg-[#464D33]"
                      >
                        <RotateCcw className="size-3.5" />
                        Undo
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            )}
          </div>
        </motion.section>
      </main>

      {/* Stacked Frosted Glass Undo Delete Toast Queue (5-second window each) */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-5 left-1/2 z-40 flex w-full max-w-[360px] -translate-x-1/2 flex-col items-center gap-2 px-4 sm:bottom-6 sm:max-w-[400px]"
      >
        <AnimatePresence initial={false}>
          {visibleToasts.map((entry) => (
            <motion.div
              key={entry.id}
              layout={!prefersReduced}
              role="status"
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: 18, scale: 0.95 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReduced
                  ? { opacity: 0, transition: { duration: 0.15 } }
                  : {
                      opacity: 0,
                      y: 12,
                      scale: 0.95,
                      transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                    }
              }
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto relative w-full overflow-hidden rounded-2xl border border-white/80 bg-[#FBF7F0]/78 shadow-[0_18px_46px_rgba(32,24,18,0.16),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium leading-tight text-[#1E1A16]">
                    Item deleted
                  </p>
                  <p className="mt-0.5 truncate text-[11.5px] text-[#5E5449]">
                    {entry.item.name}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleUndoDelete(entry.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#535B3D] px-3.5 py-1.5 text-[12px] font-medium text-[#F9F5EE] outline-none transition-colors hover:bg-[#464D33] focus-visible:ring-2 focus-visible:ring-[#535B3D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF7F0]"
                  >
                    <RotateCcw className="size-3 stroke-[2]" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={() => finalizeDelete(entry.id)}
                    aria-label={`Dismiss and permanently remove ${entry.item.name}`}
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[#6B6155] outline-none transition-colors hover:bg-[#1E1A16]/8 hover:text-[#1E1A16] focus-visible:ring-2 focus-visible:ring-[#535B3D]/50"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>

              {/* Thin 5-second olive-green countdown progress line */}
              <div
                aria-hidden="true"
                className="h-[2.5px] w-full bg-[#535B3D]/14"
              >
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{
                    duration: UNDO_WINDOW_MS / 1000,
                    ease: "linear",
                  }}
                  style={{ transformOrigin: "left center" }}
                  className="h-full w-full bg-[#535B3D]/80"
                />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Product Detail Modal */}
      <WardrobeDetailModal
        item={activeItem}
        isFavourite={activeItem ? favourites.has(activeItem.id) : false}
        onToggleFavourite={toggleFavourite}
        onDelete={handleDeleteItem}
        onClose={() => setActiveItem(null)}
      />

      {/* Add Items Workflow Modal (Camera Capture + Multi-Upload + Batch Metadata) */}
      <AddItemsModal
        open={addModalOpen}
        accessToken={accessToken}
        defaultCategory={
          selectedCategory === "all"
            ? "tops"
            : (selectedCategory as WardrobeGarmentCategory)
        }
        onClose={() => setAddModalOpen(false)}
        onItemsSaved={(savedItems) => {
          if (userId) invalidateWardrobeCache(userId);
          setItems((prev) => [...savedItems, ...prev]);
        }}
      />
    </div>
  );
}
