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

interface OpenMeteoForecastResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    weather_code?: number;
  };
}

interface OpenMeteoGeocodeResponse {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
  }>;
}

function mapWmoWeatherCode(code: number): {
  condition: string;
  icon: WeatherIconKind;
} {
  if (code === 0) return { condition: "Clear sky", icon: "clear" };
  if (code === 1) return { condition: "Mainly clear", icon: "partly-cloudy" };
  if (code === 2) return { condition: "Partly cloudy", icon: "partly-cloudy" };
  if (code === 3) return { condition: "Overcast", icon: "cloudy" };
  if (code === 45 || code === 48) return { condition: "Foggy", icon: "fog" };
  if (code === 51 || code === 53 || code === 55) {
    return { condition: "Drizzle", icon: "drizzle" };
  }
  if (code === 56 || code === 57) {
    return { condition: "Freezing drizzle", icon: "drizzle" };
  }
  if (code === 61 || code === 80) return { condition: "Light rain", icon: "rain" };
  if (code === 63 || code === 81) return { condition: "Moderate rain", icon: "rain" };
  if (code === 65 || code === 82) return { condition: "Heavy rain", icon: "rain" };
  if (code === 66 || code === 67) return { condition: "Freezing rain", icon: "rain" };
  if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) {
    return { condition: "Snow", icon: "snow" };
  }
  if (code === 95 || code === 96 || code === 99) {
    return { condition: "Thunderstorm", icon: "thunderstorm" };
  }
  return { condition: "Clear", icon: "clear" };
}

async function resolveCoordinates(
  location: SelectedLocation | null,
  fallbackCity: string | null,
  signal?: AbortSignal,
): Promise<{ latitude: number; longitude: number; name: string } | null> {
  if (
    location &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude)
  ) {
    return {
      latitude: location.latitude,
      longitude: location.longitude,
      name: location.city,
    };
  }

  if (!fallbackCity?.trim()) {
    return null;
  }

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    fallbackCity.trim(),
  )}&count=1&language=en&format=json`;
  const res = await fetch(geoUrl, { signal });
  if (!res.ok) return null;
  const geo = (await res.json()) as OpenMeteoGeocodeResponse;
  const first = geo.results?.[0];
  if (!first) return null;
  return {
    latitude: first.latitude,
    longitude: first.longitude,
    name: first.name || fallbackCity.trim(),
  };
}

export async function fetchCurrentWeather(
  location: SelectedLocation | null,
  fallbackCity: string | null,
  signal?: AbortSignal,
): Promise<CurrentWeatherData | null> {
  const coords = await resolveCoordinates(location, fallbackCity, signal);
  if (!coords) {
    return null;
  }

  const params = new URLSearchParams({
    latitude: String(coords.latitude),
    longitude: String(coords.longitude),
    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code",
    timezone: "auto",
  });

  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params.toString()}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error("Unable to load weather forecast right now.");
  }

  const data = (await response.json()) as OpenMeteoForecastResponse;
  const current = data.current;
  if (
    !current ||
    typeof current.temperature_2m !== "number" ||
    typeof current.apparent_temperature !== "number" ||
    typeof current.relative_humidity_2m !== "number"
  ) {
    throw new Error("Weather data is currently unavailable.");
  }

  const mapped = mapWmoWeatherCode(current.weather_code ?? 0);

  return {
    tempC: Math.round(current.temperature_2m),
    feelsLikeC: Math.round(current.apparent_temperature),
    humidity: Math.round(current.relative_humidity_2m),
    condition: mapped.condition,
    icon: mapped.icon,
    locationName: coords.name,
  };
}

