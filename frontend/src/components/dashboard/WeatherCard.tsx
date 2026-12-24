import { CloudRain, MapPin } from "lucide-react";

interface WeatherCardProps {
  tempC?: number;
  location?: string;
  condition?: string;
  feelsLikeC?: number;
  humidity?: number;
  isPlaceholder?: boolean;
}

export function WeatherCard({
  tempC = 24,
  location = "Kolkata",
  condition = "Light rain",
  feelsLikeC = 26,
  humidity = 78,
  isPlaceholder = true,
}: WeatherCardProps) {
  return (
    <div className="w-full max-w-[440px]">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-white/80 bg-[#FBF8F3]/62 px-5 py-4 shadow-[0_12px_34px_rgba(44,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-lg sm:flex-nowrap sm:px-6">
        {/* Left: Primary Weather Readout */}
        <div className="flex items-center gap-3.5">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/75 bg-white/55 text-[#5E564C]">
            <CloudRain className="size-6 stroke-[1.45]" />
          </span>

          <div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[28px] font-medium leading-none tracking-tight text-[#1E1A16] tabular-nums">
                {tempC}&deg;C
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3C352E]">
                <MapPin className="size-3 stroke-[1.8]" />
                {location}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5E554B]">{condition}</p>
          </div>
        </div>

        {/* Hairline Vertical Divider */}
        <span aria-hidden="true" className="hidden h-10 w-px bg-[#1E1A16]/12 sm:block" />

        {/* Right: Secondary Readouts */}
        <div className="flex gap-5 text-xs text-[#3E3730] sm:flex-col sm:gap-1.5 sm:text-right">
          <p className="tabular-nums">
            Feels like <span className="font-medium text-[#1E1A16]">{feelsLikeC}&deg;C</span>
          </p>
          <p className="tabular-nums">
            Humidity <span className="font-medium text-[#1E1A16]">{humidity}%</span>
          </p>
        </div>
      </div>

      {isPlaceholder && (
        <p className="mt-2 pl-2 text-[10.5px] tracking-wide text-[#6E6459]">
          Sample weather preview &mdash; live forecast connects later.
        </p>
      )}
    </div>
  );
}
