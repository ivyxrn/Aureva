import { cacheService } from "../services/cacheService.js";

const WEATHER_TTL_SECONDS = 900; // 15 minutes per city
const GEOCODE_TTL_SECONDS = 86_400; // 24 hours per city name

function mapWmoWeatherCode(code) {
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
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { condition: "Snow", icon: "snow" };
  }
  if ([95, 96, 99].includes(code)) {
    return { condition: "Thunderstorm", icon: "thunderstorm" };
  }
  return { condition: "Clear", icon: "clear" };
}

async function resolveCityCoordinates(city) {
  const normalized = city.trim().toLowerCase();
  const geoCacheKey = `weather:geo:${normalized}`;
  const cachedGeo = await cacheService.get(geoCacheKey);
  if (cachedGeo) return cachedGeo;

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    city.trim(),
  )}&count=1&language=en&format=json`;
  const res = await fetch(geoUrl);
  if (!res.ok) return null;

  const geo = await res.json();
  const first = geo.results?.[0];
  if (!first) return null;

  const resolved = {
    latitude: first.latitude,
    longitude: first.longitude,
    name: first.name || city.trim(),
  };
  await cacheService.set(geoCacheKey, resolved, GEOCODE_TTL_SECONDS);
  return resolved;
}

export async function getCityWeather(req, res) {
  const rawCity = typeof req.query.city === "string" ? req.query.city.trim() : "";
  const rawLat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
  const rawLon = req.query.lon !== undefined ? Number(req.query.lon) : NaN;
  const hasCoords = Number.isFinite(rawLat) && Number.isFinite(rawLon);

  if (!rawCity && !hasCoords) {
    return res.status(400).json({
      error: "Provide either city or lat/lon query parameters.",
    });
  }

  const cityCacheKey = rawCity ? `weather:city:${rawCity.toLowerCase()}` : null;
  if (cityCacheKey) {
    const cachedByCity = await cacheService.get(cityCacheKey);
    if (cachedByCity) {
      res.setHeader("Cache-Control", "public, max-age=300");
      res.setHeader("X-Cache", "HIT");
      return res.status(200).json(cachedByCity);
    }
  }

  let coords;
  if (hasCoords) {
    coords = {
      latitude: rawLat,
      longitude: rawLon,
      name: rawCity || `${rawLat.toFixed(2)}, ${rawLon.toFixed(2)}`,
    };
  } else {
    coords = await resolveCityCoordinates(rawCity);
    if (!coords) {
      return res.status(404).json({
        error: "Unable to resolve coordinates for that city.",
      });
    }
  }

  const cacheKey =
    cityCacheKey ||
    `weather:coords:${coords.latitude.toFixed(2)}:${coords.longitude.toFixed(2)}`;

  const cached = await cacheService.get(cacheKey);
  if (cached) {
    res.setHeader("Cache-Control", "public, max-age=300");
    res.setHeader("X-Cache", "HIT");
    return res.status(200).json(cached);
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
  );

  if (!response.ok) {
    return res.status(502).json({
      error: "Unable to load weather forecast right now.",
    });
  }

  const data = await response.json();
  const current = data.current;
  if (
    !current ||
    typeof current.temperature_2m !== "number" ||
    typeof current.apparent_temperature !== "number" ||
    typeof current.relative_humidity_2m !== "number"
  ) {
    return res.status(502).json({
      error: "Weather data is currently unavailable.",
    });
  }

  const mapped = mapWmoWeatherCode(current.weather_code ?? 0);
  const payload = {
    tempC: Math.round(current.temperature_2m),
    feelsLikeC: Math.round(current.apparent_temperature),
    humidity: Math.round(current.relative_humidity_2m),
    condition: mapped.condition,
    icon: mapped.icon,
    locationName: coords.name,
  };

  await cacheService.set(cacheKey, payload, WEATHER_TTL_SECONDS);

  res.setHeader("Cache-Control", "public, max-age=300");
  res.setHeader("X-Cache", "MISS");
  return res.status(200).json(payload);
}
