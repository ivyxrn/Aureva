import * as React from "react";
import { ArrowRight } from "lucide-react";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { RainWindowCanvas } from "@/components/dashboard/RainWindowCanvas";
import { RubyOrb } from "@/components/dashboard/RubyOrb";
import { StyleBoard } from "@/components/dashboard/StyleBoard";
import { WeatherCard } from "@/components/dashboard/WeatherCard";

export function DashboardPage() {
  const [activeTab, setActiveTab] = React.useState("home");
  const [rubyNotice, setRubyNotice] = React.useState(false);

  const username = "Ivy";

  const handleRubyClick = () => {
    setRubyNotice(true);
    window.setTimeout(() => setRubyNotice(false), 3800);
  };

  return (
    <div className="relative flex min-h-svh w-full flex-col overflow-x-clip bg-[#EFE7DB] text-[#1E1A16]">
      {/* ── Warm Sunlit Studio Wall Backdrop, Arched Lamp Niche & Subtle Rainy Edge Window ── */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {/* Warm sunlit plaster wall */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(88% 82% at 14% 24%, #FBF6EE 0%, #EFE6D8 48%, #E4DACB 100%)",
          }}
        />

        {/* Soft floor horizon reflection plane */}
        <div
          className="absolute inset-x-0 bottom-0 h-[18%]"
          style={{
            background:
              "linear-gradient(180deg, rgba(214,202,186,0.16) 0%, #E6DAC8 40%, #D9CCB9 100%)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
          }}
        />

        {/* Soft sage woven rug peeking gently along bottom-right edge */}
        <div
          className="absolute -bottom-8 right-[4%] hidden h-[86px] w-[42%] rounded-t-[28px] opacity-80 lg:block"
          style={{
            background:
              "repeating-linear-gradient(90deg, rgba(132,140,108,0.3) 0 2px, rgba(154,162,130,0.24) 2px 5px), linear-gradient(180deg, #A9B093 0%, #8E9578 100%)",
            transform: "perspective(500px) rotateX(28deg)",
            boxShadow: "0 -10px 30px rgba(42,36,28,0.1)",
          }}
        />

        {/* Soft diagonal window sunlight beam drifting across plaster wall */}
        <div
          className="absolute inset-y-0 right-[6%] w-[52%] opacity-40"
          style={{
            background:
              "linear-gradient(112deg, transparent 10%, rgba(255,252,245,0.68) 42%, transparent 66%)",
          }}
        />

        {/* Left recessed warm-lit arched niche + glowing globe lamp (preserved cleanly) */}
        <div className="hidden lg:block">
          <div
            className="absolute -left-14 top-16 h-[56%] w-[150px] rounded-tr-full"
            style={{
              background:
                "linear-gradient(90deg, #F5DEC0 0%, #EAD6BC 55%, rgba(235,222,205,0) 100%)",
              boxShadow: "inset -18px 0 38px rgba(255,214,158,0.45)",
            }}
          />
          <div className="absolute left-[18px] top-[53%]">
            <div className="size-11 rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFFDF7_0%,#FBE3BE_55%,#E5BA80_100%)] shadow-[0_0_46px_14px_rgba(255,210,140,0.55)]" />
            <div className="mx-auto -mt-1 h-4 w-7 rounded-b-md bg-gradient-to-r from-[#8E7047] via-[#D6B783] to-[#7D603B]" />
          </div>
        </div>

        {/* Narrow serene rainy glass window along the far right edge echoing the weather */}
        <div className="absolute bottom-[10%] right-0 top-0 hidden w-[9%] min-w-[78px] overflow-hidden border-l-[6px] border-[#3F3B36]/65 shadow-[-8px_0_24px_rgba(40,34,26,0.12)] xl:block">
          <img
            src="/images/showroom/rainy-courtyard.jpg"
            alt=""
            className="h-full w-full object-cover object-right blur-[1.2px] saturate-[0.88] brightness-[1.03]"
          />
          <div className="absolute inset-0 bg-[#E6ECEA]/15" />
          <div className="absolute inset-0">
            <RainWindowCanvas />
          </div>
        </div>
      </div>

      {/* ── Top Frosted Dashboard Navigation Bar (preserved cleanly) ── */}
      <DashboardNavbar
        username={username}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* ── Main Two-Column Dashboard: Preserved Left Column + New Interactive Style Board ── */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-12 px-5 pb-12 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pb-10 lg:pt-6">
        {/* LEFT COLUMN: Strictly Preserved Greeting, Weather Card & Ruby */}
        <section className="relative z-20 flex flex-col items-start lg:col-span-5 xl:pl-4">
          <h1 className="font-editorial text-[46px] font-normal leading-[1.04] tracking-tight text-[#1E1A16] sm:text-[56px] xl:text-[62px]">
            Hello, {username}{" "}
            <span
              aria-hidden="true"
              className="inline-block align-top text-[0.78em] text-[#D8A84E]"
            >
              &#10022;
            </span>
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
                size={68}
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

            {rubyNotice && (
              <p
                role="status"
                className="mt-3 rounded-full border border-white/75 bg-[#FBF8F3]/85 px-4 py-1.5 text-xs text-[#3C352E] shadow-sm backdrop-blur-md"
              >
                Ruby chat opens in the next milestone.
              </p>
            )}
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
    </div>
  );
}
