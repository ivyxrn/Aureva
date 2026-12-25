import * as React from "react";
import { ArrowRight } from "lucide-react";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { RubyChatOverlay } from "@/components/dashboard/RubyChatOverlay";
import { RubyOrb } from "@/components/dashboard/RubyOrb";
import { StudioBackdrop } from "@/components/dashboard/StudioBackdrop";
import { StyleBoard } from "@/components/dashboard/StyleBoard";
import { WeatherCard } from "@/components/dashboard/WeatherCard";
import { useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import { getUserDisplayName } from "@/lib/authDisplay";

export function DashboardPage() {
  const [rubyOpen, setRubyOpen] = React.useState(false);
  const orbRef = React.useRef<HTMLButtonElement | null>(null);
  const { navigateWithReveal } = useClipReveal();
  const { user } = useAuth();

  const username = getUserDisplayName(user);

  // Clear any user-specific overlay state on logout.
  React.useEffect(() => {
    if (!user) {
      setRubyOpen(false);
    }
  }, [user]);

  const handleTabChange = (tab: string, originEl?: HTMLElement | null) => {
    if (tab === "wardrobe") {
      navigateWithReveal("/wardrobe", originEl, { direction: "expand" });
    }
  };

  const handleRubyClick = () => {
    setRubyOpen(true);
  };

  return (
    <div className="relative flex min-h-svh w-full flex-col overflow-x-clip bg-[#EFE7DB] text-[#1E1A16]">
      <StudioBackdrop showRug={true} />

      {/* ── Top Frosted Dashboard Navigation Bar (preserved cleanly) ── */}
      <DashboardNavbar
        username={username}
        activeTab="home"
        onTabChange={handleTabChange}
      />

      {/* ── Main Two-Column Dashboard: Preserved Left Column + New Interactive Style Board ── */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-12 px-5 pb-12 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pb-10 lg:pt-6">
        {/* LEFT COLUMN: Strictly Preserved Greeting, Weather Card & Ruby */}
        <section className="relative z-20 flex flex-col items-start lg:col-span-5 xl:pl-4">
          <h1 className="font-editorial text-[46px] font-normal leading-[1.04] tracking-tight text-[#1E1A16] sm:text-[56px] xl:text-[62px]">
            Hello, {username}
          </h1>
          <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed text-[#423B34] sm:text-base">
            A new day, a new look? Let&rsquo;s find something that feels like you.
          </p>

          {/* Weather Card (clearly labelled sample preview) */}
          <div className="mt-7 w-full">
            <WeatherCard
              tempC={24}
              location="Kolkata"
              condition="Light rain"
              feelsLikeC={26}
              humidity={78}
              isPlaceholder={true}
            />
          </div>

          {/* Meet Ruby — Live Iridescent Animated Orb */}
          <div className="mt-9 flex flex-col items-start">
            <div className="flex items-center gap-4">
              <RubyOrb
                ref={orbRef}
                size={68}
                state={rubyOpen ? "responding" : "idle"}
                onClick={handleRubyClick}
                ariaLabel="Meet Ruby, your personal AI stylist"
              />
              <div>
                <h2 className="font-editorial text-[34px] font-normal leading-none tracking-tight text-[#1E1A16] sm:text-[38px]">
                  Meet <span className="italic font-medium">Ruby</span>
                </h2>
                <p className="mt-1.5 text-sm font-medium text-[#4A423A]">
                  Your personal AI stylist.
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-[40ch] text-sm leading-[1.7] text-[#4C443B]">
              From everyday fits to special looks, Ruby understands your style,
              your wardrobe, and even the weather &mdash; to help you dress
              effortlessly, always.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRubyClick}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#535B3D] px-7 py-3 text-[13px] font-medium tracking-wide text-[#F9F5EE] shadow-[0_10px_26px_rgba(68,74,48,0.28)] outline-none transition-[transform,background-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-[#464D33] hover:shadow-[0_14px_30px_rgba(68,74,48,0.34)] focus-visible:ring-2 focus-visible:ring-[#535B3D] focus-visible:ring-offset-2"
              >
                Chat with Ruby
                <ArrowRight className="size-4 stroke-[1.7] transition-transform duration-300 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: New Interactive AUREVA Style Board */}
        <section
          aria-label="Aureva interactive style board"
          className="relative z-10 flex w-full items-center justify-center lg:col-span-7 xl:pr-12"
        >
          <StyleBoard />
        </section>
      </main>

      {/* Floating Translucent Glassmorphism Ruby AI Stylist Overlay */}
      <RubyChatOverlay
        open={rubyOpen}
        username={username}
        originElRef={orbRef}
        onClose={() => setRubyOpen(false)}
      />
    </div>
  );
}
