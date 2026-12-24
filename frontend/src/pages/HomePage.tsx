import * as React from "react";
import { useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import ClothingRailHero from "@/components/ui/product-rail-gallery";
import { Reveal } from "@/components/motion/ScrollEffects";
import { TransitionLink } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import { RAIL_GARMENTS } from "@/data/rail";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HomePage() {
  const { user, signOut } = useAuth();
  const location = useLocation();

  React.useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace("#", "");
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const scrollToAbout = () => {
    document.getElementById("about")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <main className="relative w-full overflow-x-clip text-foreground">
      {/* ── Diffused Ambient Light Canvas behind frosted glass surfaces ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-24 -top-24 h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(255,250,242,0.88)_0%,rgba(232,220,204,0.38)_48%,transparent_72%)] blur-3xl" />
        <div className="absolute -right-28 top-[22%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(198,172,152,0.44)_0%,rgba(192,170,156,0.18)_50%,transparent_74%)] blur-3xl" />
        <div className="absolute -bottom-24 left-[18%] h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(176,184,162,0.28)_0%,rgba(196,192,178,0.12)_52%,transparent_74%)] blur-3xl" />
      </div>

      {/* ── SECTION 1: HOME / INTERACTIVE CLOTHING RAIL ── */}
      <section id="home" className="px-4 pt-5 sm:px-6 sm:pt-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: LUXURY_EASE }}
            className="glass-stage relative overflow-hidden rounded-[2rem] px-2 pb-4 pt-8 sm:px-6 sm:pb-6 sm:pt-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent"
            />

            <header className="relative z-10 mx-auto max-w-2xl px-4 text-center">
              <span className="glass-chip inline-flex items-center rounded-full px-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.26em] text-muted-foreground">
                Personal Style, Reimagined
              </span>
              <h1 className="mt-4 font-editorial text-4xl font-normal leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-[58px]">
                Dressing with clarity, guided by intuition.
              </h1>
              <p className="mx-auto mt-3.5 max-w-[50ch] text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                Explore colour, silhouette, and personal direction through an
                interactive garment rail powered by intelligent styling.
              </p>
            </header>

            <div className="mt-2 sm:mt-4">
              <ClothingRailHero
                items={RAIL_GARMENTS}
                hanger="wood"
                caption="Brush along the rail, slide a hanger, or lift any piece to inspect it closely."
                autoplay={true}
                interval={2800}
                className="rail-glass-transparent [&>div:last-of-type]:pb-2"
                action={
                  <button
                    type="button"
                    onClick={scrollToAbout}
                    className="group inline-flex items-center gap-2.5 rounded-full bg-foreground px-7 py-3 text-[11px] font-medium uppercase tracking-[0.22em] text-primary-foreground shadow-[0_10px_28px_rgba(29,25,22,0.16)] outline-none transition-[transform,opacity] duration-300 hover:-translate-y-0.5 hover:opacity-92 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none"
                  >
                    Explore Aureva
                    <ArrowDown className="size-3.5 stroke-[1.7] transition-transform duration-300 group-hover:translate-y-0.5" />
                  </button>
                }
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── SECTION 2: ABOUT AUREVA (Brand & AI Stylist together) ── */}
      <section
        id="about"
        className="scroll-mt-24 px-4 pt-10 sm:px-6 sm:pt-14 lg:px-10 lg:pt-16"
      >
        <Reveal className="mx-auto max-w-6xl">
          <div className="glass-panel grid grid-cols-1 items-stretch overflow-hidden rounded-[2rem] lg:grid-cols-12">
            {/* Single aligned editorial fashion image */}
            <div className="relative aspect-[4/3] w-full overflow-hidden lg:col-span-5 lg:aspect-auto lg:min-h-[460px]">
              <img
                src="/images/card-closet.jpg"
                alt="Curated garments on a brass rail in a sunlit dressing room"
                className="h-full w-full object-cover"
                loading="lazy"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D1916]/12 via-transparent to-white/10"
              />
            </div>

            {/* Aligned brand + AI Stylist editorial narrative */}
            <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-14">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground">
                About Aureva
              </p>
              <h2 className="mt-3 font-editorial text-4xl font-normal leading-[1.08] tracking-tight text-foreground sm:text-[46px]">
                Personal styling, made intuitive.
              </h2>
              <p className="mt-5 text-sm leading-[1.8] text-muted-foreground sm:text-[15px]">
                Aureva is a fashion-tech brand created around a simple belief:
                choosing what to wear should feel easier, calmer, and genuinely
                personal. Instead of asking you to scroll through endless feeds
                and disconnected trends, we bring visual garment exploration and
                thoughtful technology into one quiet space.
              </p>

              {/* Integrated AI Stylist subsection */}
              <div className="mt-7 border-t border-border/80 pt-7">
                <div className="flex items-center gap-2.5">
                  <span className="glass-chip inline-flex size-7 items-center justify-center rounded-full text-foreground">
                    <Sparkles className="size-3.5 stroke-[1.6]" />
                  </span>
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.22em] text-foreground">
                    The AI Stylist
                  </h3>
                </div>
                <p className="mt-3 text-sm leading-[1.8] text-muted-foreground sm:text-[15px]">
                  Built to understand individual preferences rather than push
                  generic outfits, the Aureva AI Stylist helps you explore
                  balanced combinations, complementary colours, flattering
                  silhouettes, and styling directions tailored to how you
                  actually dress.
                </p>
                <p className="mt-3 text-sm leading-[1.8] text-muted-foreground sm:text-[15px]">
                  Our vision is to bring personal styling and intelligent
                  technology together &mdash; so every choice in your wardrobe
                  feels deliberate, effortless, and unmistakably yours.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ── SECTION 3: LOG IN / SIGN UP CALL TO ACTION ── */}
      <section
        id="join"
        className="px-4 py-10 sm:px-6 sm:py-14 lg:px-10 lg:py-16"
      >
        <Reveal className="mx-auto max-w-6xl" delay={0.06}>
          <div className="glass-panel flex flex-col items-center rounded-[2rem] px-7 py-12 text-center sm:px-12 sm:py-14">
            <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-muted-foreground">
              Join Aureva
            </p>
            <h2 className="mt-3 font-editorial text-4xl font-normal tracking-tight text-foreground sm:text-5xl">
              Your style, reimagined.
            </h2>
            <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              Ready to discover a more personal way to style yourself? Join
              AUREVA and experience intelligent styling designed around you.
            </p>

            {user ? (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <span className="glass-chip rounded-full px-5 py-2.5 text-xs text-foreground">
                  Signed in as {user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="rounded-full border border-foreground/25 px-7 py-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-foreground transition-colors hover:border-foreground"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
                <TransitionLink
                  to="/login"
                  direction="expand"
                  className="w-full min-w-[160px] rounded-full border border-foreground/25 bg-white/40 px-8 py-3.5 text-center text-[11px] font-medium uppercase tracking-[0.22em] text-foreground outline-none transition-colors hover:border-foreground hover:bg-white/65 focus-visible:ring-2 focus-visible:ring-ring sm:w-auto"
                >
                  Log In
                </TransitionLink>
                <TransitionLink
                  to="/signup"
                  direction="expand"
                  className="group inline-flex w-full min-w-[160px] items-center justify-center gap-2 rounded-full bg-foreground px-8 py-3.5 text-[11px] font-medium uppercase tracking-[0.22em] text-primary-foreground shadow-[0_10px_28px_rgba(29,25,22,0.16)] outline-none transition-[transform,opacity] duration-300 hover:-translate-y-0.5 hover:opacity-92 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
                >
                  Sign Up
                  <ArrowRight className="size-3.5 stroke-[1.6] transition-transform duration-300 group-hover:translate-x-0.5" />
                </TransitionLink>
              </div>
            )}
          </div>
        </Reveal>
      </section>
    </main>
  );
}
