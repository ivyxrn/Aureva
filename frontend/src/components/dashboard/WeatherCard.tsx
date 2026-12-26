import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  MapPin,
  Snowflake,
  Sun,
} from "lucide-react";
import type { CurrentWeatherData, WeatherIconKind } from "@/lib/weather";

interface WeatherCardProps {
  weather: CurrentWeatherData | null;
  locationLabel: string | null;
  loading: boolean;
  error: string | null;
}

function WeatherGlyph({ kind }: { kind: WeatherIconKind }) {
  const cls = "size-6 stroke-[1.45]";
  switch (kind) {
    case "clear":
      return <Sun className={cls} />;
    case "partly-cloudy":
      return <CloudSun className={cls} />;
    case "cloudy":
      return <Cloud className={cls} />;
    case "fog":
      return <CloudFog className={cls} />;
    case "drizzle":
      return <CloudDrizzle className={cls} />;
    case "rain":
      return <CloudRain className={cls} />;
    case "snow":
      return <Snowflake className={cls} />;
    case "thunderstorm":
      return <CloudLightning className={cls} />;
  }
}

export function WeatherCard({
  weather,
  locationLabel,
  loading,
  error,
}: WeatherCardProps) {
  if (loading) {
    return (
      <div className="w-full max-w-[440px]">
        <div className="flex items-center justify-between gap-4 rounded-[1.5rem] border border-white/80 bg-[#FBF8F3]/62 px-5 py-4 shadow-[0_12px_34px_rgba(44,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-lg sm:px-6">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex size-11 shrink-0 animate-pulse rounded-2xl border border-white/75 bg-white/55" />
            <div className="space-y-2">
              <div className="h-5 w-32 animate-pulse rounded-md bg-[#1E1A16]/10" />
              <div className="h-3 w-20 animate-pulse rounded-md bg-[#1E1A16]/8" />
            </div>
          </div>
          <div className="space-y-2 text-right">
            <div className="h-3 w-20 animate-pulse rounded-md bg-[#1E1A16]/10" />
            <div className="h-3 w-16 animate-pulse rounded-md bg-[#1E1A16]/8" />
          </div>
        </div>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="w-full max-w-[440px]">
        <div className="flex items-center gap-3.5 rounded-[1.5rem] border border-white/80 bg-[#FBF8F3]/62 px-5 py-4 text-xs text-[#5E554B] shadow-[0_12px_34px_rgba(44,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-lg sm:px-6">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-white/75 bg-white/55 text-[#5E564C]">
            <MapPin className="size-4 stroke-[1.6]" />
          </span>
          <div>
            <p className="font-medium text-[#1E1A16]">
              {locationLabel ?? "No location registered"}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#5E554B]">
              {error ??
                "Live weather will appear here once a city is saved to your profile."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[440px]">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] border border-white/80 bg-[#FBF8F3]/62 px-5 py-4 shadow-[0_12px_34px_rgba(44,34,24,0.06),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-lg sm:flex-nowrap sm:px-6">
        {/* Left: Primary Weather Readout */}
        <div className="flex items-center gap-3.5">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/75 bg-white/55 text-[#5E564C]">
            <WeatherGlyph kind={weather.icon} />
          </span>

          <div>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[28px] font-medium leading-none tracking-tight text-[#1E1A16] tabular-nums">
                {weather.tempC}&deg;C
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#3C352E]">
                <MapPin className="size-3 stroke-[1.8]" />
                {locationLabel || weather.locationName}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5E554B]">{weather.condition}</p>
          </div>
        </div>

        {/* Hairline Vertical Divider */}
        <span aria-hidden="true" className="hidden h-10 w-px bg-[#1E1A16]/12 sm:block" />

        {/* Right: Secondary Readouts */}
        <div className="flex gap-5 text-xs text-[#3E3730] sm:flex-col sm:gap-1.5 sm:text-right">
          <p className="tabular-nums">
            Feels like{" "}
            <span className="font-medium text-[#1E1A16]">{weather.feelsLikeC}&deg;C</span>
          </p>
          <p className="tabular-nums">
            Humidity{" "}
            <span className="font-medium text-[#1E1A16]">{weather.humidity}%</span>
          </p>
        </div>
      </div>
    </div>
  );
}
