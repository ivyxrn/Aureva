import * as React from "react";

export type RubyOrbState = "idle" | "listening" | "responding";

interface RubyOrbProps {
  size?: number;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  state?: RubyOrbState;
  interactive?: boolean;
}

interface WaveLayer {
  colorA: string;
  colorB: string;
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  yOffset: number;
  alpha: number;
  lineWidth: number;
}

const WAVE_LAYERS: WaveLayer[] = [
  // Deep violet / orchid base ribbon
  {
    colorA: "rgba(154, 114, 245, 0.72)",
    colorB: "rgba(96, 178, 255, 0.58)",
    amp: 0.24,
    freq: 1.55,
    speed: 1.05,
    phase: 0.2,
    yOffset: 0.04,
    alpha: 0.85,
    lineWidth: 1.5,
  },
  // Warm rose / peach silk ribbon
  {
    colorA: "rgba(255, 134, 194, 0.74)",
    colorB: "rgba(164, 126, 255, 0.65)",
    amp: 0.21,
    freq: 1.85,
    speed: -1.28,
    phase: 1.7,
    yOffset: -0.02,
    alpha: 0.82,
    lineWidth: 1.35,
  },
  // Sky cyan / pearl mist ribbon
  {
    colorA: "rgba(130, 214, 255, 0.78)",
    colorB: "rgba(232, 186, 255, 0.62)",
    amp: 0.19,
    freq: 2.1,
    speed: 1.48,
    phase: 3.1,
    yOffset: 0.01,
    alpha: 0.78,
    lineWidth: 1.3,
  },
  // Luminous white crest wave
  {
    colorA: "rgba(255, 255, 255, 0.92)",
    colorB: "rgba(218, 244, 255, 0.82)",
    amp: 0.15,
    freq: 1.65,
    speed: -1.65,
    phase: 4.5,
    yOffset: -0.01,
    alpha: 0.95,
    lineWidth: 1.8,
  },
  // Soft champagne-lilac secondary ripple
  {
    colorA: "rgba(255, 214, 232, 0.68)",
    colorB: "rgba(182, 236, 255, 0.66)",
    amp: 0.12,
    freq: 2.35,
    speed: 1.9,
    phase: 0.9,
    yOffset: 0.03,
    alpha: 0.75,
    lineWidth: 1.1,
  },
];

/**
 * Ruby — AUREVA's live animated iridescent AI stylist orb.
 * Renders continuously flowing multi-layered pearlescent silk waves
 * on a high-DPI HTML5 canvas nested inside a translucent glass sphere.
 */
export const RubyOrb = React.forwardRef<HTMLButtonElement, RubyOrbProps>(
  function RubyOrb(
    {
      size = 64,
      className = "",
      onClick,
      ariaLabel = "Ruby AI stylist orb",
      state = "idle",
      interactive = true,
    },
    ref,
  ) {
    const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
    const hoverRef = React.useRef(false);
    const stateRef = React.useRef<RubyOrbState>(state);
    const boostRef = React.useRef(0);
    const [hovered, setHovered] = React.useState(false);

    React.useEffect(() => {
      stateRef.current = state;
    }, [state]);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxSize = Math.round(size * dpr);
    canvas.width = pxSize;
    canvas.height = pxSize;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let t = 0;
    let last = 0;

    const drawFrame = (time: number, boost: number) => {
      const w = pxSize;
      const h = pxSize;
      const cx = w / 2;
      const cy = h / 2;
      const r = w * 0.49;

      ctx.clearRect(0, 0, w, h);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();

      // Pearlescent luminous interior base
      const baseGrad = ctx.createRadialGradient(
        cx - r * 0.28,
        cy - r * 0.34,
        r * 0.06,
        cx,
        cy,
        r,
      );
      baseGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      baseGrad.addColorStop(0.32, "rgba(246, 236, 248, 0.86)");
      baseGrad.addColorStop(0.68, "rgba(218, 204, 242, 0.72)");
      baseGrad.addColorStop(1, "rgba(182, 168, 214, 0.76)");
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, w, h);

      // Slowly drifting ambient chromatic glow pockets inside the sphere
      const pockets = [
        {
          x: cx + Math.cos(time * 0.55) * r * 0.32,
          y: cy + Math.sin(time * 0.42) * r * 0.24,
          color: `rgba(255, 164, 204, ${0.42 + boost * 0.16})`,
        },
        {
          x: cx + Math.cos(time * 0.48 + 2.2) * r * 0.34,
          y: cy + Math.sin(time * 0.52 + 1.5) * r * 0.28,
          color: `rgba(148, 122, 255, ${0.46 + boost * 0.16})`,
        },
        {
          x: cx + Math.cos(time * 0.44 + 4.3) * r * 0.3,
          y: cy + Math.sin(time * 0.38 + 3.4) * r * 0.26,
          color: `rgba(122, 224, 255, ${0.44 + boost * 0.16})`,
        },
      ];
      for (const p of pockets) {
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 0.78);
        g.addColorStop(0, p.color);
        g.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // Flowing silk wave ribbons (screen-blended for pearlescent luminance)
      ctx.globalCompositeOperation = "screen";
      const energy = 1 + boost * 0.55;

      for (const wave of WAVE_LAYERS) {
        const grad = ctx.createLinearGradient(0, cy - r * 0.4, w, cy + r * 0.4);
        grad.addColorStop(0, "rgba(255,255,255,0.08)");
        grad.addColorStop(0.26, wave.colorA);
        grad.addColorStop(0.72, wave.colorB);
        grad.addColorStop(1, "rgba(255,255,255,0.12)");

        const samples = 44;
        // Draw filled ribbon envelope pinched organically at left & right poles
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples; // 0..1
          const x = u * w;
          const env = Math.pow(Math.sin(u * Math.PI), 1.35);
          const waveY =
            Math.sin(u * Math.PI * 2 * wave.freq + time * wave.speed + wave.phase) *
              r *
              wave.amp *
              energy +
            Math.cos(u * Math.PI * 3.1 - time * wave.speed * 0.6) *
              r *
              0.045 *
              energy;
          const thickness = r * (0.14 + 0.08 * Math.sin(time * 1.1 + wave.phase)) * env;
          const y = cy + wave.yOffset * r + waveY * env - thickness;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = samples; i >= 0; i--) {
          const u = i / samples;
          const x = u * w;
          const env = Math.pow(Math.sin(u * Math.PI), 1.35);
          const waveY =
            Math.sin(u * Math.PI * 2 * wave.freq + time * wave.speed + wave.phase) *
              r *
              wave.amp *
              energy +
            Math.cos(u * Math.PI * 3.1 - time * wave.speed * 0.6) *
              r *
              0.045 *
              energy;
          const thickness = r * (0.11 + 0.07 * Math.cos(time * 0.9 + wave.phase)) * env;
          const y = cy + wave.yOffset * r + waveY * env + thickness;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.globalAlpha = Math.min(1, wave.alpha + boost * 0.14);
        ctx.fill();

        // Crisp luminous silk crest line
        ctx.beginPath();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const x = u * w;
          const env = Math.pow(Math.sin(u * Math.PI), 1.3);
          const waveY =
            Math.sin(u * Math.PI * 2 * wave.freq + time * wave.speed + wave.phase) *
              r *
              wave.amp *
              energy;
          const y = cy + wave.yOffset * r + waveY * env;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.72 + boost * 0.22})`;
        ctx.lineWidth = wave.lineWidth * dpr;
        ctx.stroke();
      }

      // Inner glass caustic rim & soft shadow for sphere depth
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      const rim = ctx.createRadialGradient(cx, cy, r * 0.62, cx, cy, r);
      rim.addColorStop(0, "rgba(255,255,255,0)");
      rim.addColorStop(0.84, "rgba(255,255,255,0.22)");
      rim.addColorStop(0.96, "rgba(255,255,255,0.82)");
      rim.addColorStop(1, "rgba(255,255,255,0.92)");
      ctx.fillStyle = rim;
      ctx.fillRect(0, 0, w, h);

      // Upper-left crisp pearlescent specular reflection arc
      const spec = ctx.createRadialGradient(
        cx - r * 0.34,
        cy - r * 0.38,
        r * 0.02,
        cx - r * 0.3,
        cy - r * 0.32,
        r * 0.45,
      );
      spec.addColorStop(0, "rgba(255,255,255,0.92)");
      spec.addColorStop(0.45, "rgba(255,255,255,0.34)");
      spec.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = spec;
      ctx.fillRect(0, 0, w, h);

      ctx.restore();
    };

    if (reduced) {
      drawFrame(1.4, 0);
      return;
    }

    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const stateBoost =
        stateRef.current === "responding"
          ? 1.15
          : stateRef.current === "listening"
            ? 0.72
            : 0;
      const targetBoost = Math.max(hoverRef.current ? 0.9 : 0, stateBoost);
      boostRef.current += (targetBoost - boostRef.current) * Math.min(1, dt * 4.5);
      t += dt * (1.0 + boostRef.current * 0.92);
      drawFrame(t, boostRef.current);
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  const isListening = state === "listening";
  const isResponding = state === "responding";

  const visualContent = (
    <>
      {/* Outer luminous iridescent aura */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-2.5 rounded-full blur-xl transition-opacity duration-500 ${
          hovered || isListening || isResponding ? "opacity-95" : "opacity-65"
        }`}
        style={{
          background: isListening
            ? "radial-gradient(circle, rgba(132,216,255,0.62) 0%, rgba(164,132,255,0.44) 44%, rgba(255,158,208,0.28) 72%, transparent 82%)"
            : "radial-gradient(circle, rgba(186,146,255,0.5) 0%, rgba(255,158,208,0.34) 40%, rgba(132,216,255,0.28) 68%, transparent 80%)",
        }}
      />

      {/* Soft listening pulse ring */}
      {(isListening || isResponding) && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-1.5 rounded-full border ${
            isListening
              ? "animate-ping border-[#8AD2FF]/55 [animation-duration:1.9s]"
              : "animate-pulse border-[#C7A6FF]/55"
          }`}
        />
      )}

      {/* Soft contact shadow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full shadow-[0_8px_24px_rgba(128,96,196,0.26),0_2px_8px_rgba(40,32,28,0.12),inset_0_1px_1px_rgba(255,255,255,0.92)]"
      />

      {/* Live wave canvas */}
      <canvas
        ref={canvasRef}
        className="relative size-full rounded-full"
        style={{ width: size, height: size }}
      />

      {/* Subtle glass rim ring */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full border border-white/80"
      />
    </>
  );

  if (!interactive) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        style={{ width: size, height: size }}
        className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
      >
        {visualContent}
      </div>
    );
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      onMouseEnter={() => {
        hoverRef.current = true;
        setHovered(true);
      }}
      onMouseLeave={() => {
        hoverRef.current = false;
        setHovered(false);
      }}
      onFocus={() => {
        hoverRef.current = true;
        setHovered(true);
      }}
      onBlur={() => {
        hoverRef.current = false;
        setHovered(false);
      }}
      style={{ width: size, height: size }}
      className={`group relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-transform duration-500 ease-out focus-visible:ring-2 focus-visible:ring-foreground/40 focus-visible:ring-offset-2 ${hovered ? "scale-[1.08]" : "scale-100"} ${className}`}
    >
      {visualContent}
    </button>
  );
  },
);
