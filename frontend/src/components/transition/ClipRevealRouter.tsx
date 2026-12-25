import * as React from "react";
import {
  useLocation,
  useNavigate,
  type LinkProps,
  type Location,
  type NavigateOptions,
} from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";

interface ClipOrigin {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TransitionState {
  from: Location;
  to: Location;
  origin: ClipOrigin;
  direction: "expand" | "collapse";
  id: number;
}

interface ClipRevealContextValue {
  navigateWithReveal: (
    to: string,
    originEl?: HTMLElement | null,
    options?: NavigateOptions & { direction?: "expand" | "collapse" },
  ) => void;
  /** Immediately switches routes without a clip-reveal overlay (used on logout / auth guards). */
  navigateImmediate: (to: string, options?: NavigateOptions) => void;
  isTransitioning: boolean;
}

const ClipRevealContext = React.createContext<ClipRevealContextValue | null>(null);

const TRANSITION_DURATION = 0.68;
const REDUCED_DURATION = 0.18;
const CLIP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function defaultOrigin(): ClipOrigin {
  if (typeof window === "undefined") {
    return { x: 50, y: 50, w: 60, h: 36 };
  }
  return {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    w: 72,
    h: 40,
  };
}

function measureOrigin(el?: HTMLElement | null): ClipOrigin {
  if (!el || typeof window === "undefined") return defaultOrigin();
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return defaultOrigin();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    w: Math.max(40, Math.min(180, rect.width)),
    h: Math.max(28, Math.min(64, rect.height)),
  };
}

function toInsetClip(origin: ClipOrigin, radius = 22): string {
  const vw = Math.max(1, window.innerWidth);
  const vh = Math.max(1, window.innerHeight);
  const halfW = origin.w / 2;
  const halfH = origin.h / 2;

  const top = Math.max(0, Math.min(vh - 10, origin.y - halfH));
  const bottom = Math.max(0, Math.min(vh - 10, vh - (origin.y + halfH)));
  const left = Math.max(0, Math.min(vw - 10, origin.x - halfW));
  const right = Math.max(0, Math.min(vw - 10, vw - (origin.x + halfW)));

  return `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${radius}px)`;
}

const FULL_CLIP = "inset(0px 0px 0px 0px round 0px)";

function inferDirection(fromPath: string, toPath: string): "expand" | "collapse" {
  // Returning from auth pages to home collapses the auth window back out.
  const isFromAuth = fromPath === "/login" || fromPath === "/signup";
  const isToHome = toPath === "/";
  if (isFromAuth && isToHome) return "collapse";
  return "expand";
}

interface ClipRevealProviderProps {
  children: (location: Location) => React.ReactNode;
}

export function ClipRevealProvider({ children }: ClipRevealProviderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();

  const [displayedLocation, setDisplayedLocation] = React.useState<Location>(location);
  const [transition, setTransition] = React.useState<TransitionState | null>(null);

  const pendingOrigin = React.useRef<{
    origin: ClipOrigin;
    direction?: "expand" | "collapse";
  } | null>(null);
  const bypassNextRef = React.useRef(false);
  const isBusyRef = React.useRef(false);
  const transitionIdRef = React.useRef(0);
  const fallbackTimerRef = React.useRef<number | null>(null);

  const clearFallbackTimer = React.useCallback(() => {
    if (fallbackTimerRef.current) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const finishTransition = React.useCallback(
    (id: number, target: Location) => {
      if (id !== transitionIdRef.current) return;
      clearFallbackTimer();
      setDisplayedLocation(target);
      setTransition(null);
      isBusyRef.current = false;
      document.body.style.overflow = "";
      if (!target.hash) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    },
    [clearFallbackTimer],
  );

  // Sync displayed location & trigger clip-reveal on pathname changes,
  // bypassing animation cleanly for auth redirects / logout.
  React.useEffect(() => {
    const locState = location.state as { skipReveal?: boolean } | null;
    const shouldSkip = Boolean(bypassNextRef.current || locState?.skipReveal);

    if (location.pathname === displayedLocation.pathname) {
      bypassNextRef.current = false;
      if (
        location.hash !== displayedLocation.hash ||
        location.search !== displayedLocation.search ||
        location.key !== displayedLocation.key
      ) {
        setDisplayedLocation(location);
      }
      return;
    }

    if (shouldSkip) {
      bypassNextRef.current = false;
      pendingOrigin.current = null;
      clearFallbackTimer();
      transitionIdRef.current += 1;
      isBusyRef.current = false;
      setTransition(null);
      setDisplayedLocation(location);
      document.body.style.overflow = "";
      if (!location.hash) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
      return;
    }

    const saved = pendingOrigin.current;
    pendingOrigin.current = null;
    const origin = saved?.origin ?? defaultOrigin();
    const direction =
      saved?.direction ?? inferDirection(displayedLocation.pathname, location.pathname);

    clearFallbackTimer();
    isBusyRef.current = true;
    transitionIdRef.current += 1;
    const activeId = transitionIdRef.current;
    setTransition({
      from: displayedLocation,
      to: location,
      origin,
      direction,
      id: activeId,
    });

    // Safety fallback so a transition can never freeze navigation if onAnimationComplete is skipped.
    fallbackTimerRef.current = window.setTimeout(
      () => finishTransition(activeId, location),
      (prefersReduced ? REDUCED_DURATION : TRANSITION_DURATION) * 1000 + 220,
    );

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [location, displayedLocation, prefersReduced, clearFallbackTimer, finishTransition]);

  React.useEffect(() => {
    return () => clearFallbackTimer();
  }, [clearFallbackTimer]);

  const navigateImmediate = React.useCallback(
    (to: string, options?: NavigateOptions) => {
      bypassNextRef.current = true;
      pendingOrigin.current = null;
      clearFallbackTimer();
      transitionIdRef.current += 1;
      isBusyRef.current = false;
      setTransition(null);
      document.body.style.overflow = "";
      const existingState =
        options?.state && typeof options.state === "object" ? options.state : {};
      navigate(to, {
        ...options,
        state: { ...existingState, skipReveal: true },
      });
    },
    [navigate, clearFallbackTimer],
  );

  const navigateWithReveal = React.useCallback(
    (
      to: string,
      originEl?: HTMLElement | null,
      options?: NavigateOptions & { direction?: "expand" | "collapse" },
    ) => {
      if (isBusyRef.current) return;

      const targetPath = to.split("#")[0]?.split("?")[0] || "/";
      if (targetPath === location.pathname && !to.includes("#")) {
        return;
      }

      pendingOrigin.current = {
        origin: measureOrigin(originEl),
        direction: options?.direction,
      };

      const { direction: _dir, ...navOptions } = options ?? {};
      void _dir;
      navigate(to, navOptions);
    },
    [location.pathname, navigate],
  );

  const contextValue = React.useMemo<ClipRevealContextValue>(
    () => ({
      navigateWithReveal,
      navigateImmediate,
      isTransitioning: transition !== null,
    }),
    [navigateWithReveal, navigateImmediate, transition],
  );

  const startClip = transition ? toInsetClip(transition.origin, 24) : FULL_CLIP;
  const baseLocation = transition
    ? transition.direction === "expand"
      ? transition.from
      : transition.to
    : displayedLocation;
  const overlayLocation = transition
    ? transition.direction === "expand"
      ? transition.to
      : transition.from
    : null;

  return (
    <ClipRevealContext.Provider value={contextValue}>
      <div className="relative min-h-svh w-full">
        {/* Base layer: idle page, outgoing page during expand, or ready destination during collapse */}
        <div
          aria-hidden={Boolean(transition)}
          className={
            transition
              ? "pointer-events-none fixed inset-0 z-[90] overflow-hidden"
              : "min-h-svh w-full"
          }
        >
          {children(baseLocation)}
        </div>

        {/* Clip-reveal animated window layer */}
        {transition && overlayLocation && (
          <motion.div
            key={`${transition.direction}-${transition.id}`}
            initial={
              prefersReduced
                ? { opacity: transition.direction === "expand" ? 0 : 1 }
                : {
                    clipPath:
                      transition.direction === "expand" ? startClip : FULL_CLIP,
                    scale: transition.direction === "expand" ? 1.02 : 1,
                    opacity: 1,
                  }
            }
            animate={
              prefersReduced
                ? { opacity: transition.direction === "expand" ? 1 : 0 }
                : {
                    clipPath:
                      transition.direction === "expand" ? FULL_CLIP : startClip,
                    scale: 1,
                    opacity: transition.direction === "expand" ? 1 : 0.92,
                  }
            }
            transition={{
              duration: prefersReduced ? REDUCED_DURATION : TRANSITION_DURATION,
              ease: CLIP_EASE,
            }}
            onAnimationComplete={() =>
              finishTransition(transition.id, transition.to)
            }
            className="fixed inset-0 z-[100] overflow-hidden shadow-[0_24px_80px_rgba(29,25,22,0.24)] will-change-[clip-path,transform,opacity]"
          >
            {children(overlayLocation)}
          </motion.div>
        )}
      </div>
    </ClipRevealContext.Provider>
  );
}

export function useClipReveal() {
  const ctx = React.useContext(ClipRevealContext);
  if (!ctx) {
    throw new Error("useClipReveal must be used within a ClipRevealProvider");
  }
  return ctx;
}

export interface TransitionLinkProps extends Omit<LinkProps, "to"> {
  to: string;
  direction?: "expand" | "collapse";
}

/**
 * Drop-in anchor link that triggers AUREVA's signature clip-reveal
 * transition expanding from (or collapsing back toward) the clicked element.
 */
export function TransitionLink({
  to,
  direction,
  onClick,
  children,
  ...rest
}: TransitionLinkProps) {
  const { navigateWithReveal } = useClipReveal();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    navigateWithReveal(to, event.currentTarget, { direction });
  };

  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
