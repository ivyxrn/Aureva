import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Check,
  CloudRain,
  Mic,
  RotateCcw,
  Send,
  Shirt,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { RubyOrb, type RubyOrbState } from "@/components/dashboard/RubyOrb";
import {
  RUBY_OCCASIONS,
  RUBY_SUGGESTIONS,
  getCuratedOutfit,
  getMatchesForWardrobeItem,
  getOccasionRecommendation,
  getRubyReplyForText,
  getTimeAwareGreeting,
  getWeatherOutfitRecommendation,
  type RubyOccasionId,
  type RubyRecommendation,
  type RubySuggestionCard,
} from "@/data/rubyMockData";
import {
  WARDROBE_CATEGORIES,
  WARDROBE_ITEMS,
  type WardrobeCategoryId,
  type WardrobeItem,
} from "@/data/wardrobeItems";

interface ChatMessage {
  id: string;
  role: "user" | "ruby";
  text: string;
  items?: RubyRecommendation[];
  showWardrobePicker?: boolean;
  showOccasionPicker?: boolean;
  selectedItem?: WardrobeItem;
}

interface RubyChatOverlayProps {
  open: boolean;
  username: string;
  originElRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

function SuggestionIcon({ id }: { id: RubySuggestionCard["id"] }) {
  switch (id) {
    case "weather":
      return <CloudRain className="size-4 stroke-[1.6]" />;
    case "pair":
      return <Shirt className="size-4 stroke-[1.6]" />;
    case "outfit":
      return <Sparkles className="size-4 stroke-[1.6]" />;
    case "occasion":
      return <Calendar className="size-4 stroke-[1.6]" />;
  }
}

/** Recommendation grid clearly separating owned wardrobe items vs mock shopping discovery. */
function RecommendationGrid({ items }: { items: RubyRecommendation[] }) {
  const owned = items.filter((i) => i.owned);
  const external = items.filter((i) => !i.owned);

  return (
    <div className="mt-3.5 space-y-4">
      {owned.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#4B5436]">
            <Check className="size-3 stroke-[2.2]" />
            From Your Wardrobe ({owned.length})
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {owned.map((rec) => (
              <div
                key={rec.id}
                className="flex items-center gap-3 rounded-2xl border border-white/75 bg-[#FBF7F0]/58 p-2.5 shadow-[0_6px_18px_rgba(40,30,20,0.05),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-md"
              >
                <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#EFE6D8]/70 p-1.5">
                  <img
                    src={rec.image}
                    alt={rec.name}
                    draggable={false}
                    className="max-h-full max-w-full object-contain drop-shadow-[0_6px_8px_rgba(32,24,18,0.16)]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#535B3D]/14 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#434B31]">
                      In Wardrobe
                    </span>
                    <span className="text-[10px] text-[#6B6155]">
                      {rec.categoryLabel}
                    </span>
                  </div>
                  <h4 className="mt-1 truncate text-[12.5px] font-semibold text-[#1E1A16]">
                    {rec.name}
                  </h4>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#4E453B]">
                    {rec.reason}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {external.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.18em] text-[#7A634A]">
            <ShoppingBag className="size-3 stroke-[1.9]" />
            Shopping Discovery &middot; Mock Preview ({external.length})
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {external.map((rec) => (
              <div
                key={rec.id}
                className="flex items-center gap-3 rounded-2xl border border-[#C9B398]/45 bg-[#FFF9F0]/46 p-2.5 shadow-[0_6px_18px_rgba(40,30,20,0.04),inset_0_1px_0_rgba(255,255,255,0.82)] backdrop-blur-md"
              >
                <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-[#EAE0D0]/65 p-1.5">
                  <img
                    src={rec.image}
                    alt={rec.name}
                    draggable={false}
                    className="max-h-full max-w-full object-contain drop-shadow-[0_6px_8px_rgba(32,24,18,0.14)]"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-[#8E7457]/30 bg-[#EFE4D3]/80 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#6A5238]">
                      {rec.retailer} &middot; Preview
                    </span>
                    <span className="text-[10px] text-[#6B6155]">
                      {rec.categoryLabel}
                    </span>
                  </div>
                  <h4 className="mt-1 truncate text-[12.5px] font-semibold text-[#1E1A16]">
                    {rec.name}
                  </h4>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#4E453B]">
                    {rec.reason}
                  </p>
                  <p className="mt-1 text-[9.5px] text-[#7B6D5E]">
                    Live store search connects in a future update.
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Visual selector pulling directly from the real 23 wardrobe items. */
function WardrobeItemPicker({
  onPick,
}: {
  onPick: (item: WardrobeItem) => void;
}) {
  const [cat, setCat] = React.useState<WardrobeCategoryId>("all");

  const items = React.useMemo(
    () =>
      cat === "all"
        ? WARDROBE_ITEMS
        : WARDROBE_ITEMS.filter((w) => w.category === cat),
    [cat],
  );

  return (
    <div className="mt-3.5 rounded-2xl border border-white/75 bg-[#FBF7F0]/46 p-3 backdrop-blur-md">
      <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
        {WARDROBE_CATEGORIES.map((c) => {
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? "border-[#535B3D]/30 bg-[#535B3D] text-[#FBF7F0]"
                  : "border-white/75 bg-white/55 text-[#4E463D] hover:bg-white/85"
              }`}
            >
              {c.shortLabel}
            </button>
          );
        })}
      </div>

      <div className="grid max-h-[210px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onPick(item)}
            className="group flex cursor-pointer flex-col items-center rounded-xl border border-white/70 bg-white/45 p-2 text-center transition-all hover:-translate-y-0.5 hover:border-[#535B3D]/40 hover:bg-white/80 hover:shadow-md"
          >
            <div className="flex h-14 w-full items-center justify-center">
              <img
                src={item.image}
                alt={item.name}
                draggable={false}
                className="max-h-full max-w-full object-contain drop-shadow-[0_4px_8px_rgba(32,24,18,0.14)] transition-transform duration-200 group-hover:scale-105"
              />
            </div>
            <span className="mt-1 line-clamp-1 w-full text-[10px] font-medium text-[#1E1A16]">
              {item.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Floating translucent glassmorphism chat overlay for Ruby, AUREVA's AI stylist.
 * Expands fluidly from Ruby's dashboard orb and reverses smoothly on close.
 */
export function RubyChatOverlay({
  open,
  username,
  originElRef,
  onClose,
}: RubyChatOverlayProps) {
  const prefersReduced = useReducedMotion();
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = React.useState("");
  const [orbState, setOrbState] = React.useState<RubyOrbState>("idle");
  const [voiceActive, setVoiceActive] = React.useState(false);
  const [outfitSeed, setOutfitSeed] = React.useState(0);
  const [originOffset, setOriginOffset] = React.useState({
    dx: -240,
    dy: 60,
    cx: 260,
    cy: 420,
  });

  const scrollEndRef = React.useRef<HTMLDivElement | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const replyTimerRef = React.useRef<number | null>(null);
  const idRef = React.useRef(1);

  const greeting = React.useMemo(
    () => getTimeAwareGreeting(username),
    [username],
  );

  // Capture Ruby's dashboard orb position right before expanding
  React.useLayoutEffect(() => {
    if (!open || typeof window === "undefined") return;
    const rect = originElRef.current?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (rect && rect.width > 0) {
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setOriginOffset({
        dx: cx - vw / 2,
        dy: cy - vh / 2,
        cx,
        cy,
      });
    } else {
      setOriginOffset({ dx: 0, dy: 40, cx: vw / 2, cy: vh / 2 });
    }
  }, [open, originElRef]);

  // Escape key close + gentle scroll lock
  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 420);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  React.useEffect(() => {
    return () => {
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    };
  }, []);

  React.useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, orbState]);

  const nextId = () => `ruby-msg-${idRef.current++}`;

  const pushRubyResponse = React.useCallback(
    (payload: Omit<ChatMessage, "id" | "role">, delay = 620) => {
      setOrbState("responding");
      if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
      replyTimerRef.current = window.setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          { id: nextId(), role: "ruby", ...payload },
        ]);
        setOrbState("idle");
      }, delay);
    },
    [],
  );

  const handleSuggestion = (card: RubySuggestionCard) => {
    setVoiceActive(false);
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: "user", text: card.prompt },
    ]);

    if (card.id === "weather") {
      const rec = getWeatherOutfitRecommendation();
      pushRubyResponse({ text: rec.intro, items: rec.items });
    } else if (card.id === "pair") {
      pushRubyResponse(
        {
          text: "Let's build around something you already love wearing. Choose a piece from your wardrobe below and I'll pair it for you:",
          showWardrobePicker: true,
        },
        420,
      );
    } else if (card.id === "outfit") {
      const rec = getCuratedOutfit(outfitSeed);
      setOutfitSeed((s) => s + 1);
      pushRubyResponse({ text: rec.intro, items: rec.items });
    } else if (card.id === "occasion") {
      pushRubyResponse(
        {
          text: "Where are you heading? Pick an occasion below and I'll curate a look using your wardrobe:",
          showOccasionPicker: true,
        },
        420,
      );
    }
  };

  const handlePickWardrobeItem = (item: WardrobeItem) => {
    setMessages((prev) => [
      ...prev,
      {
        id: nextId(),
        role: "user",
        text: `Pair my ${item.name}`,
        selectedItem: item,
      },
    ]);
    const rec = getMatchesForWardrobeItem(item);
    pushRubyResponse({ text: rec.intro, items: rec.items });
  };

  const handlePickOccasion = (occasion: RubyOccasionId, label: string) => {
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: "user", text: `Dress me for: ${label}` },
    ]);
    const rec = getOccasionRecommendation(occasion);
    pushRubyResponse({ text: rec.intro, items: rec.items });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    setVoiceActive(false);
    setInputValue("");
    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: "user", text: trimmed },
    ]);

    const reply = getRubyReplyForText(trimmed, outfitSeed);
    setOutfitSeed((s) => s + 1);
    pushRubyResponse({
      text: reply.intro,
      items: reply.items,
      showWardrobePicker: reply.openWardrobePicker,
      showOccasionPicker: reply.openOccasionPicker,
    });
  };

  const handleToggleVoice = () => {
    setVoiceActive((prev) => {
      const next = !prev;
      setOrbState(next ? "listening" : "idle");
      return next;
    });
  };

  const handleReset = () => {
    if (replyTimerRef.current) window.clearTimeout(replyTimerRef.current);
    setMessages([]);
    setInputValue("");
    setVoiceActive(false);
    setOrbState("idle");
  };

  const statusLabel =
    orbState === "listening"
      ? "Listening (visual preview)"
      : orbState === "responding"
        ? "Curating ideas..."
        : "Preview assistant";

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Meet Ruby, your personal AI stylist"
        >
          {/* Gradually blurring translucent backdrop keeping the dashboard visibly alive */}
          <motion.button
            type="button"
            aria-label="Close Ruby chat"
            onClick={onClose}
            initial={{ opacity: 0, backdropFilter: "blur(0px)" }}
            animate={{
              opacity: 1,
              backdropFilter: prefersReduced ? "blur(6px)" : "blur(9px)",
            }}
            exit={{ opacity: 0, backdropFilter: "blur(0px)" }}
            transition={{ duration: prefersReduced ? 0.18 : 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 cursor-default bg-[#2E251C]/16"
            style={{
              WebkitBackdropFilter: prefersReduced ? "blur(6px)" : "blur(9px)",
            }}
          />

          {/* Soft iridescent energy pulse expanding from Ruby's dashboard orb */}
          {!prefersReduced && (
            <motion.span
              aria-hidden="true"
              initial={{
                opacity: 0.72,
                scale: 0.4,
                left: originOffset.cx,
                top: originOffset.cy,
              }}
              animate={{ opacity: 0, scale: 9 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none fixed size-28 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
              style={{
                background:
                  "radial-gradient(circle, rgba(186,154,255,0.65) 0%, rgba(255,172,216,0.42) 45%, rgba(132,218,255,0.3) 70%, transparent 80%)",
              }}
            />
          )}

          {/* Main Floating Translucent Cream/Beige Glass Panel */}
          <motion.div
            initial={
              prefersReduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.16,
                    x: originOffset.dx,
                    y: originOffset.dy,
                    borderRadius: "999px",
                  }
            }
            animate={{
              opacity: 1,
              scale: 1,
              x: 0,
              y: 0,
              borderRadius: "30px",
            }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.16,
                    x: originOffset.dx,
                    y: originOffset.dy,
                    borderRadius: "999px",
                  }
            }
            transition={{
              duration: prefersReduced ? 0.18 : 0.54,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative z-10 flex h-[min(86svh,760px)] w-full max-w-[920px] flex-col overflow-hidden border border-white/75 shadow-[0_34px_96px_rgba(32,24,18,0.22),0_4px_20px_rgba(32,24,18,0.08),inset_0_1px_0_rgba(255,255,255,0.92),inset_0_-1px_0_rgba(255,255,255,0.32)]"
            style={{
              background:
                "linear-gradient(148deg, rgba(252,248,241,0.52) 0%, rgba(242,234,221,0.36) 52%, rgba(250,245,237,0.46) 100%)",
              backdropFilter: "blur(26px) saturate(148%)",
              WebkitBackdropFilter: "blur(26px) saturate(148%)",
            }}
          >
            {/* Delicate diagonal glass reflection & edge highlight */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(128deg,rgba(255,255,255,0.48)_0%,rgba(255,255,255,0.06)_36%,transparent_64%,rgba(232,224,255,0.12)_100%)]"
            />

            {/* ── Header: Ruby's Presence ── */}
            <motion.header
              initial={prefersReduced ? false : { opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex items-center justify-between gap-4 border-b border-white/55 px-5 py-4 sm:px-7"
            >
              <div className="flex items-center gap-3.5">
                <RubyOrb
                  size={48}
                  state={orbState}
                  interactive={false}
                  ariaLabel="Ruby AI stylist orb"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-editorial text-[26px] font-normal leading-none tracking-tight text-[#1E1A16] sm:text-[28px]">
                      Meet <span className="italic font-medium">Ruby</span>
                    </h2>
                    <span className="rounded-full border border-white/75 bg-white/48 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-[#4D453B]">
                      {statusLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#4C443B]">
                    Your personal AI stylist.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Start a fresh conversation"
                    title="Reset conversation"
                    className="inline-flex size-9 items-center justify-center rounded-full border border-white/75 bg-white/48 text-[#463F37] transition-colors hover:bg-white/85 hover:text-[#1E1A16]"
                  >
                    <RotateCcw className="size-3.5 stroke-[1.8]" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Ruby stylist panel"
                  className="inline-flex size-9 items-center justify-center rounded-full border border-white/75 bg-white/52 text-[#3A332C] transition-colors hover:bg-white/90 hover:text-[#1E1A16]"
                >
                  <X className="size-4 stroke-[1.8]" />
                </button>
              </div>
            </motion.header>

            {/* ── Scrollable Translucent Conversation Area ── */}
            <div className="relative z-10 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
              {/* Time-aware Greeting + 4 Suggestion Shortcuts */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              >
                <h3 className="font-editorial text-[32px] font-normal leading-[1.08] tracking-tight text-[#1E1A16] sm:text-[38px]">
                  {greeting}
                </h3>
                <p className="mt-2 max-w-[54ch] text-[14px] leading-relaxed text-[#463E35] sm:text-[15px]">
                  Ready to put together something lovely today? I&rsquo;ve got a
                  few styling ideas for you.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {RUBY_SUGGESTIONS.map((card, idx) => (
                    <motion.button
                      key={card.id}
                      type="button"
                      onClick={() => handleSuggestion(card)}
                      initial={
                        prefersReduced ? false : { opacity: 0, y: 12 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        delay: 0.26 + idx * 0.055,
                        duration: 0.34,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      whileHover={prefersReduced ? undefined : { y: -2 }}
                      whileTap={prefersReduced ? undefined : { scale: 0.985 }}
                      className="group flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-white/75 bg-[#FBF8F3]/46 p-4 text-left shadow-[0_8px_24px_rgba(40,30,20,0.05),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200 hover:border-[#535B3D]/35 hover:bg-[#FBF8F3]/72 hover:shadow-[0_14px_30px_rgba(40,30,20,0.1)]"
                    >
                      <div className="flex items-start gap-3">
                        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/80 bg-white/60 text-[#4F573B]">
                          <SuggestionIcon id={card.id} />
                        </span>
                        <div>
                          <p className="text-[13.5px] font-semibold leading-snug text-[#1E1A16]">
                            {card.title}
                          </p>
                          <p className="mt-1 text-[11.5px] leading-snug text-[#534A40]">
                            {card.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="mt-1 size-4 shrink-0 text-[#6B6155] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#1E1A16]" />
                    </motion.button>
                  ))}
                </div>
              </motion.div>

              {/* Conversation Thread */}
              {messages.length > 0 && (
                <div className="mt-7 space-y-4 border-t border-white/50 pt-6">
                  <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                      <motion.div
                        key={msg.id}
                        initial={
                          prefersReduced
                            ? { opacity: 0 }
                            : { opacity: 0, y: 12, scale: 0.98 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className={`flex flex-col ${
                          msg.role === "user" ? "items-end" : "items-start"
                        }`}
                      >
                        {msg.role === "user" ? (
                          <div className="flex max-w-[85%] items-center gap-2.5 rounded-2xl rounded-br-md border border-[#535B3D]/25 bg-[#535B3D]/88 px-4 py-2.5 text-[13.5px] text-[#FAF6EF] shadow-[0_8px_22px_rgba(68,74,48,0.2)] backdrop-blur-md">
                            {msg.selectedItem && (
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#FBF7F0]/90 p-1">
                                <img
                                  src={msg.selectedItem.image}
                                  alt={msg.selectedItem.name}
                                  className="max-h-full max-w-full object-contain"
                                />
                              </span>
                            )}
                            <span>{msg.text}</span>
                          </div>
                        ) : (
                          <div className="w-full rounded-2xl rounded-bl-md border border-white/75 bg-[#FBF7F0]/54 p-4 shadow-[0_10px_28px_rgba(40,30,20,0.06),inset_0_1px_0_rgba(255,255,255,0.88)] backdrop-blur-md">
                            <p className="text-[13.5px] leading-relaxed text-[#2D2620]">
                              {msg.text}
                            </p>

                            {msg.showWardrobePicker && (
                              <WardrobeItemPicker
                                onPick={handlePickWardrobeItem}
                              />
                            )}

                            {msg.showOccasionPicker && (
                              <div className="mt-3.5 flex flex-wrap gap-2">
                                {RUBY_OCCASIONS.map((occ) => (
                                  <button
                                    key={occ.id}
                                    type="button"
                                    onClick={() =>
                                      handlePickOccasion(occ.id, occ.label)
                                    }
                                    className="cursor-pointer rounded-full border border-[#535B3D]/25 bg-white/68 px-4 py-1.5 text-[12.5px] font-medium text-[#1E1A16] shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#535B3D] hover:text-[#FBF7F0]"
                                  >
                                    {occ.label}
                                  </button>
                                ))}
                              </div>
                            )}

                            {msg.items && (
                              <RecommendationGrid items={msg.items} />
                            )}
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {/* Responding indicator */}
                  {orbState === "responding" && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-flex items-center gap-2 rounded-full border border-white/75 bg-[#FBF7F0]/60 px-4 py-2 text-xs text-[#4C443B] backdrop-blur-md"
                    >
                      <span>Ruby is curating</span>
                      <span className="inline-flex gap-1">
                        <span className="size-1.5 animate-bounce rounded-full bg-[#8D7BC4] [animation-delay:-0.2s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[#C985B2] [animation-delay:-0.1s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-[#6BAED8]" />
                      </span>
                    </motion.div>
                  )}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* ── Bottom Translucent Composer Bar ── */}
            <motion.footer
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 border-t border-white/55 px-4 py-3.5 sm:px-6 sm:py-4"
            >
              {voiceActive && (
                <div className="mb-2.5 flex items-center justify-between rounded-full border border-[#8AD2FF]/45 bg-white/52 px-4 py-1.5 text-[11.5px] text-[#3B342E] backdrop-blur-md">
                  <span className="flex items-center gap-2">
                    <span className="size-2 animate-pulse rounded-full bg-[#7A9EF0]" />
                    Voice input visual preview &mdash; live speech connects in a future update.
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleVoice}
                    className="font-medium text-[#535B3D] hover:underline"
                  >
                    Stop
                  </button>
                </div>
              )}

              <form onSubmit={handleSend} className="flex items-center gap-2.5">
                <div className="relative flex flex-1 items-center rounded-full border border-white/80 bg-[#FBF8F3]/64 shadow-[0_6px_20px_rgba(40,30,20,0.05),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-md transition-all focus-within:border-[#535B3D]/45 focus-within:bg-[#FBF8F3]/88">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Ask Ruby what to wear, pair, or pack..."
                    aria-label="Message Ruby"
                    className="h-11 flex-1 bg-transparent pl-5 pr-2 text-[13.5px] text-[#1E1A16] outline-none placeholder:text-[#6E6458]"
                  />
                  <button
                    type="button"
                    onClick={handleToggleVoice}
                    aria-label={
                      voiceActive
                        ? "Stop voice input preview"
                        : "Start voice input preview"
                    }
                    aria-pressed={voiceActive}
                    className={`mr-1.5 inline-flex size-8 items-center justify-center rounded-full transition-colors ${
                      voiceActive
                        ? "bg-[#7A6BC4] text-white shadow-sm"
                        : "text-[#584F45] hover:bg-white/75 hover:text-[#1E1A16]"
                    }`}
                  >
                    <Mic className="size-4 stroke-[1.75]" />
                  </button>
                </div>

                <motion.button
                  type="submit"
                  disabled={!inputValue.trim()}
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  aria-label="Send message to Ruby"
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#535B3D] px-5 text-[13px] font-medium text-[#F9F5EE] shadow-[0_8px_22px_rgba(68,74,48,0.28)] transition-all hover:bg-[#464D33] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span className="hidden sm:inline">Send</span>
                  <Send className="size-3.5 stroke-[2]" />
                </motion.button>
              </form>

              <p className="mt-2 text-center text-[10.5px] text-[#5C5349]">
                Frontend prototype &middot; Wardrobe pairings use your local
                archive; Myntra &amp; Amazon items are mock previews.
              </p>
            </motion.footer>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
