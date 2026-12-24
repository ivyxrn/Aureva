import * as React from "react";

interface MicroDrop {
  x: number;
  y: number;
  r: number;
  alpha: number;
  elong: number;
}

interface RunnerDrop {
  x: number;
  y: number;
  r: number;
  vy: number;
  wobblePhase: number;
  wobbleSpeed: number;
  pauseTimer: number;
  trail: { x: number; y: number; r: number }[];
}

interface MistStreak {
  x: number;
  y: number;
  len: number;
  vy: number;
  alpha: number;
  width: number;
}

interface RainWindowCanvasProps {
  className?: string;
}

/**
 * Delicate, realistic rain-on-glass simulation layered strictly onto the
 * showroom window panes. Emphasises numerous tiny fine droplets, occasional
 * slender sliding drops with faint wet trails, and soft outdoor mist streaks.
 */
export function RainWindowCanvas({ className = "" }: RainWindowCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let microDrops: MicroDrop[] = [];
    let runners: RunnerDrop[] = [];
    let streaks: MistStreak[] = [];
    let raf = 0;
    let last = 0;

    // Gentle organic clustering so condensation never looks like a uniform grid
    const seededClusterX = () => {
      const bias = Math.random();
      if (bias < 0.25) return Math.random() * width * 0.45 + width * 0.1;
      if (bias < 0.5) return Math.random() * width * 0.35 + width * 0.55;
      return Math.random() * width;
    };

    const createRunner = (randomY = false): RunnerDrop => {
      // Delicate realistic droplet size — never oversized blobs
      const isMedium = Math.random() > 0.78;
      const r = isMedium ? 1.45 + Math.random() * 0.5 : 0.95 + Math.random() * 0.5;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -8 - Math.random() * height * 0.35,
        r,
        vy: isMedium ? 14 + Math.random() * 20 : 9 + Math.random() * 14,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 1.2 + Math.random() * 2.2,
        pauseTimer: Math.random() > 0.55 ? Math.random() * 2.4 : 0,
        trail: [],
      };
    };

    const initParticles = () => {
      const rect = parent.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Numerous tiny delicate condensation droplets (85% micro mist, 15% subtly larger)
      const count = Math.min(540, Math.max(180, Math.round((width * height) / 1150)));
      microDrops = Array.from({ length: count }, () => {
        const tier = Math.random();
        const r =
          tier > 0.94
            ? 1.4 + Math.random() * 0.5 // occasional tiny teardrop bead
            : tier > 0.72
              ? 0.85 + Math.random() * 0.45
              : 0.42 + Math.random() * 0.45; // fine window mist
        return {
          x: seededClusterX(),
          y: Math.random() * height,
          r,
          alpha: tier > 0.88 ? 0.28 + Math.random() * 0.26 : 0.14 + Math.random() * 0.22,
          elong: r > 1.15 ? 1.18 + Math.random() * 0.24 : 1.0 + Math.random() * 0.12,
        };
      });

      // Slender slow-travelling raindrops leaving faint wet trails
      const runnerCount = Math.min(30, Math.max(12, Math.round(width / 30)));
      runners = Array.from({ length: runnerCount }, () => createRunner(true));

      // Very fine airy outdoor rain threads
      const streakCount = Math.min(58, Math.max(24, Math.round(width / 16)));
      streaks = Array.from({ length: streakCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 20 + Math.random() * 48,
        vy: 340 + Math.random() * 280,
        alpha: 0.04 + Math.random() * 0.075,
        width: 0.45 + Math.random() * 0.35,
      }));
    };

    const drawDroplet = (x: number, y: number, r: number, elong: number, alpha: number) => {
      if (r < 0.7) {
        // Ultra-fine mist speck: crisp, tiny, translucent
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 252, 251, ${alpha * 1.15})`;
        ctx.fill();
        return;
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, elong);

      // Subtle lower refraction shadow
      ctx.beginPath();
      ctx.arc(0, 0.3, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(46, 56, 52, ${alpha * 0.22})`;
      ctx.fill();

      // Delicate translucent glass bead
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(244, 249, 248, ${alpha * 0.42})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.65})`;
      ctx.lineWidth = 0.4;
      ctx.stroke();

      // Pinprick upper-left specular glint
      if (r >= 1.05) {
        ctx.beginPath();
        ctx.arc(-r * 0.28, -r * 0.28, Math.max(0.32, r * 0.2), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.82, alpha + 0.28)})`;
        ctx.fill();
      }

      ctx.restore();
    };

    const drawGlassSheen = () => {
      const sheen = ctx.createLinearGradient(0, 0, width * 0.85, height);
      sheen.addColorStop(0, "rgba(255, 255, 255, 0.08)");
      sheen.addColorStop(0.28, "rgba(255, 255, 255, 0)");
      sheen.addColorStop(0.55, "rgba(255, 255, 255, 0.05)");
      sheen.addColorStop(0.76, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, width, height);
    };

    const renderStatic = () => {
      ctx.clearRect(0, 0, width, height);
      drawGlassSheen();
      for (const s of streaks) {
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.len * 0.075, s.y + s.len);
        ctx.strokeStyle = `rgba(255, 255, 255, ${s.alpha})`;
        ctx.lineWidth = s.width;
        ctx.stroke();
      }
      for (const d of microDrops) {
        drawDroplet(d.x, d.y, d.r, d.elong, d.alpha);
      }
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(0.04, (now - last) / 1000) : 1 / 60;
      last = now;
      ctx.clearRect(0, 0, width, height);
      drawGlassSheen();

      // 1) Faint airy falling outdoor rain threads
      ctx.lineCap = "round";
      for (const s of streaks) {
        s.y += s.vy * dt;
        s.x -= s.vy * 0.068 * dt;
        if (s.y > height + s.len || s.x < -10) {
          s.x = Math.random() * (width + 48);
          s.y = -s.len - Math.random() * 60;
        }
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.len * 0.068, s.y + s.len);
        ctx.strokeStyle = `rgba(248, 252, 251, ${s.alpha})`;
        ctx.lineWidth = s.width;
        ctx.stroke();
      }

      // 2) Fine delicate condensation micro-droplets on the window pane
      for (const d of microDrops) {
        drawDroplet(d.x, d.y, d.r, d.elong, d.alpha);
      }

      // 3) Slender slow-sliding raindrops with subtle wet refraction trails
      for (let i = 0; i < runners.length; i++) {
        const drop = runners[i]!;
        if (drop.pauseTimer > 0) {
          drop.pauseTimer -= dt;
        } else {
          drop.wobblePhase += drop.wobbleSpeed * dt;
          const speedMod = 0.72 + 0.45 * Math.sin(drop.wobblePhase * 1.3);
          drop.y += drop.vy * speedMod * dt;
          drop.x += Math.sin(drop.wobblePhase) * 4.2 * dt;

          if (
            drop.trail.length === 0 ||
            Math.abs(drop.y - drop.trail[drop.trail.length - 1]!.y) > 4
          ) {
            drop.trail.push({
              x: drop.x,
              y: drop.y - drop.r * 0.4,
              r: Math.max(0.42, drop.r * 0.28),
            });
            if (drop.trail.length > 34) drop.trail.shift();
          }

          if (Math.random() < 0.0055) {
            drop.pauseTimer = 0.4 + Math.random() * 1.6;
          }
        }

        if (drop.trail.length > 1) {
          for (let j = 1; j < drop.trail.length; j++) {
            const p0 = drop.trail[j - 1]!;
            const p1 = drop.trail[j]!;
            const age = j / drop.trail.length;
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(248, 252, 251, ${age * 0.2})`;
            ctx.lineWidth = Math.max(0.45, p1.r * 1.1);
            ctx.stroke();

            if (j % 7 === 0) {
              drawDroplet(p1.x, p1.y, Math.max(0.42, p1.r * 0.75), 1.12, age * 0.26);
            }
          }
        }

        drawDroplet(drop.x, drop.y, drop.r, 1.3, 0.56);

        if (drop.y - drop.trail.length * 4 > height + 24) {
          runners[i] = createRunner(false);
        }
      }

      raf = requestAnimationFrame(tick);
    };

    initParticles();
    const ro = new ResizeObserver(initParticles);
    ro.observe(parent);

    if (reduced) {
      renderStatic();
    } else {
      raf = requestAnimationFrame(tick);
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block size-full ${className}`}
    />
  );
}
