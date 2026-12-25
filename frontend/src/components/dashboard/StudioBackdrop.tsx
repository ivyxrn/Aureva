import { RainWindowCanvas } from "@/components/dashboard/RainWindowCanvas";

interface StudioBackdropProps {
  /** Hide the subtle bottom-right sage rug on tall scrollable pages like Wardrobe */
  showRug?: boolean;
}

/**
 * Shared warm sunlit plaster studio backdrop, left arched lamp niche, soft
 * diagonal daylight beam, and live rainy courtyard window edge used across
 * the Dashboard and Wardrobe pages.
 */
export function StudioBackdrop({ showRug = true }: StudioBackdropProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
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

      {/* Optional soft sage woven rug along bottom-right edge */}
      {showRug && (
        <div
          className="absolute -bottom-8 right-[4%] hidden h-[86px] w-[42%] rounded-t-[28px] opacity-80 lg:block"
          style={{
            background:
              "repeating-linear-gradient(90deg, rgba(132,140,108,0.3) 0 2px, rgba(154,162,130,0.24) 2px 5px), linear-gradient(180deg, #A9B093 0%, #8E9578 100%)",
            transform: "perspective(500px) rotateX(28deg)",
            boxShadow: "0 -10px 30px rgba(42,36,28,0.1)",
          }}
        />
      )}

      {/* Soft diagonal window sunlight beam drifting across plaster wall */}
      <div
        className="absolute inset-y-0 right-[6%] w-[52%] opacity-40"
        style={{
          background:
            "linear-gradient(112deg, transparent 10%, rgba(255,252,245,0.68) 42%, transparent 66%)",
        }}
      />

      {/* Left recessed warm-lit arched niche + glowing globe lamp */}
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

      {/* Narrow serene rainy glass window along the far right edge */}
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
  );
}
