import * as React from "react";
import { DashboardNavbar } from "@/components/dashboard/DashboardNavbar";
import { StudioBackdrop } from "@/components/dashboard/StudioBackdrop";
import { StyleBoard } from "@/components/dashboard/StyleBoard";
import { WeatherCard } from "@/components/dashboard/WeatherCard";
import { useClipReveal } from "@/components/transition/ClipRevealRouter";
import { useAuth } from "@/context/AuthContext";
import {
  getUserCity,
  getUserDisplayName,
  getUserLocation,
} from "@/lib/authDisplay";
import { fetchCurrentWeather, type CurrentWeatherData } from "@/lib/weather";

export function DashboardPage() {
  const { navigateWithReveal } = useClipReveal();
  const { user } = useAuth();

  const username = getUserDisplayName(user);
  const registeredLocation = React.useMemo(() => getUserLocation(user), [user]);
  const registeredCity = React.useMemo(() => getUserCity(user), [user]);

  const [weather, setWeather] = React.useState<CurrentWeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = React.useState<boolean>(
    Boolean(registeredLocation || registeredCity),
  );
  const [weatherError, setWeatherError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!registeredLocation && !registeredCity) {
      setWeather(null);
      setWeatherLoading(false);
      setWeatherError(null);
      return;
    }

    const controller = new AbortController();
    setWeatherLoading(true);
    setWeatherError(null);

    fetchCurrentWeather(registeredLocation, registeredCity, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setWeather(data);
        if (!data) {
          setWeatherError("Unable to resolve weather for your saved location.");
        }
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setWeather(null);
        setWeatherError(
          err instanceof Error
            ? err.message
            : "Unable to load live weather right now.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setWeatherLoading(false);
        }
      });

    return () => controller.abort();
  }, [registeredLocation, registeredCity]);

  const handleTabChange = (tab: string, originEl?: HTMLElement | null) => {
    if (tab === "wardrobe") {
      navigateWithReveal("/wardrobe", originEl, { direction: "expand" });
    }
  };

  return (
    <div className="relative flex min-h-svh w-full flex-col overflow-x-clip bg-[#EFE7DB] text-[#1E1A16]">
      <StudioBackdrop showRug={true} />

      {/* Top Frosted Dashboard Navigation Bar */}
      <DashboardNavbar
        username={username}
        activeTab="home"
        onTabChange={handleTabChange}
      />

      {/* Main Two-Column Dashboard */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 items-center gap-12 px-5 pb-12 pt-8 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:pb-10 lg:pt-6">
        {/* LEFT COLUMN: Greeting & Live Open-Meteo Weather Card */}
        <section className="relative z-20 flex flex-col items-start lg:col-span-5 xl:pl-4">
          <h1 className="font-editorial text-[46px] font-normal leading-[1.04] tracking-tight text-[#1E1A16] sm:text-[56px] xl:text-[62px]">
            Hello, {username}
          </h1>
          <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed text-[#423B34] sm:text-base">
            A new day, a new look? Let&rsquo;s find something that feels like you.
          </p>

          {/* Live Weather Card from Registered Location */}
          <div className="mt-7 w-full">
            <WeatherCard
              weather={weather}
              locationLabel={registeredCity}
              loading={weatherLoading}
              error={weatherError}
            />
          </div>
        </section>

        {/* RIGHT COLUMN: Interactive AUREVA Style Board */}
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
