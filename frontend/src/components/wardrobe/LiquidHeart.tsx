import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface LiquidHeartProps {
  filled: boolean;
  size?: number;
  className?: string;
}

const HEART_PATH =
  "M12 20.6C11.7 20.6 11.4 20.5 11.2 20.3C6.1 16 2.8 12.8 2.8 8.9C2.8 5.9 5.1 3.7 8 3.7C9.6 3.7 11.1 4.5 12 5.7C12.9 4.5 14.4 3.7 16 3.7C18.9 3.7 21.2 5.9 21.2 8.9C21.2 12.8 17.9 16 12.8 20.3C12.6 20.5 12.3 20.6 12 20.6Z";

/**
 * Interactive liquid-fill heart using AUREVA's existing olive-green token (#535B3D).
 * On fill, olive liquid rises from the bottom with a gently sloshing wave surface
 * and settles with a delicate ripple. On drain, it empties smoothly top-to-bottom.
 */
export function LiquidHeart({
  filled,
  size = 18,
  className = "",
}: LiquidHeartProps) {
  const prefersReduced = useReducedMotion();
  const clipId = React.useId().replace(/:/g, "");
  const [rippleKey, setRippleKey] = React.useState(0);
  const [waveActive, setWaveActive] = React.useState(false);
  const prevFilled = React.useRef(filled);

  React.useEffect(() => {
    if (filled && !prevFilled.current && !prefersReduced) {
      setRippleKey((k) => k + 1);
      setWaveActive(true);
      const timer = window.setTimeout(() => setWaveActive(false), 760);
      prevFilled.current = filled;
      return () => window.clearTimeout(timer);
    }
    if (!filled && prevFilled.current && !prefersReduced) {
      setWaveActive(true);
      const timer = window.setTimeout(() => setWaveActive(false), 560);
      prevFilled.current = filled;
      return () => window.clearTimeout(timer);
    }
    prevFilled.current = filled;
  }, [filled, prefersReduced]);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Subtle settle ripple when liquid reaches the top */}
      <AnimatePresence>
        {!prefersReduced && rippleKey > 0 && filled && (
          <motion.span
            key={rippleKey}
            aria-hidden="true"
            initial={{ opacity: 0.52, scale: 0.68 }}
            animate={{ opacity: 0, scale: 1.75 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0 rounded-full border border-[#535B3D]/55"
          />
        )}
      </AnimatePresence>

      <motion.svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        animate={
          prefersReduced
            ? undefined
            : filled
              ? { scale: [1, 0.86, 1.12, 1] }
              : { scale: [1, 0.9, 1] }
        }
        transition={{ duration: filled ? 0.42 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        aria-hidden="true"
        className="overflow-visible"
      >
        <defs>
          <clipPath id={`liquid-heart-clip-${clipId}`}>
            <path d={HEART_PATH} />
          </clipPath>
        </defs>

        {/* Subtle translucent glass heart base */}
        <path
          d={HEART_PATH}
          fill="rgba(255, 252, 247, 0.28)"
          stroke={filled ? "#535B3D" : "currentColor"}
          strokeWidth="1.65"
          strokeLinejoin="round"
          className="transition-colors duration-300"
        />

        {/* Rising / draining AUREVA olive liquid clipped strictly inside the heart */}
        <g clipPath={`url(#liquid-heart-clip-${clipId})`}>
          {prefersReduced ? (
            <rect
              x="0"
              y="0"
              width="24"
              height="24"
              fill="#535B3D"
              opacity={filled ? 1 : 0}
              className="transition-opacity duration-150"
            />
          ) : (
            <motion.g
              initial={false}
              animate={{ y: filled ? 0 : 21.5 }}
              transition={{
                duration: filled ? 0.64 : 0.48,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {/* Gently sloshing liquid surface crest */}
              <g
                className={
                  waveActive ? "liquid-heart-wave-active" : "liquid-heart-wave-idle"
                }
              >
                <path
                  d="M-24 2.6 Q-18 -0.8 -12 2.6 T0 2.6 T12 2.6 T24 2.6 T36 2.6 T48 2.6 V26 H-24 Z"
                  fill="#535B3D"
                />
                {/* Soft sunlit liquid meniscus highlight */}
                <path
                  d="M-24 2.6 Q-18 -0.8 -12 2.6 T0 2.6 T12 2.6 T24 2.6 T36 2.6 T48 2.6"
                  fill="none"
                  stroke="rgba(235, 240, 224, 0.55)"
                  strokeWidth="0.9"
                />
              </g>
            </motion.g>
          )}
        </g>

        {/* Crisp outer rim stroke drawn on top so edges stay razor-clean */}
        <path
          d={HEART_PATH}
          fill="none"
          stroke={filled ? "#464D33" : "currentColor"}
          strokeWidth="1.55"
          strokeLinejoin="round"
          className="transition-colors duration-300"
        />
      </motion.svg>
    </span>
  );
}
