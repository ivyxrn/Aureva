import { API_BASE_URL } from "@/lib/api";
import { createClientResourceCache } from "@/lib/clientCache";
import type { SelectedLocation } from "@/lib/location";

export type WeatherIconKind =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "snow"
  | "thunderstorm";

export interface CurrentWeatherData {
  tempC: number;
  feelsLikeC: number;
  humidity: number;
  condition: string;
  icon: WeatherIconKind;
  locationName: string;
}

const weatherClientCache = createClientResourceCache<CurrentWeatherData>({
  namespace: "weather",
  staleTimeMs: 5 * 60 * 1000, // 5 minutes
  gcTimeMs: 20 * 60 * 1000, // 20 minutes
  persist: true,
});

export async function fetchCurrentWeather(
  location: SelectedLocation | null,
  fallbackCity: string | null,
  _signal?: AbortSignal,
): Promise<CurrentWeatherData | null> {
  void _signal;
  const params = new URLSearchParams();
  let scope = "";

  if (
    location &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude)
  ) {
    params.set("lat", String(location.latitude));
    params.set("lon", String(location.longitude));
    if (location.city?.trim()) {
      params.set("city", location.city.trim());
      scope = `city:${location.city.trim().toLowerCase()}`;
    } else {
      scope = `coords:${location.latitude.toFixed(2)}:${location.longitude.toFixed(2)}`;
    }
  } else if (fallbackCity?.trim()) {
    params.set("city", fallbackCity.trim());
    scope = `city:${fallbackCity.trim().toLowerCase()}`;
  } else {
    return null;
  }

  const entry = await weatherClientCache.getOrFetch({
    scope,
    fetcher: async () => {
      const response = await fetch(
        `${API_BASE_URL}/weather?${params.toString()}`,
      );

      if (!response.ok) {
        const errBody = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(
          errBody?.error || "Unable to load weather forecast right now.",
        );
      }

      const data = (await response.json()) as CurrentWeatherData;
      return { data };
    },
  });

  return entry.data;
}
