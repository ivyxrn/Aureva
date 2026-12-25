export interface SelectedLocation {
  city: string;
  state: string | null;
  country: string;
  country_code: string;
  latitude: number;
  longitude: number;
}

interface OpenMeteoResult {
  id?: number;
  name?: string;
  admin1?: string;
  country?: string;
  country_code?: string;
  latitude?: number;
  longitude?: number;
}

interface OpenMeteoResponse {
  results?: OpenMeteoResult[];
}

export function formatLocationSecondary(loc: SelectedLocation): string {
  return [loc.state, loc.country].filter(Boolean).join(", ");
}

export function formatLocationDisplay(loc: SelectedLocation): string {
  const parts = [loc.city, loc.state, loc.country].filter(Boolean);
  return parts.join(", ");
}

/**
 * Searches cities worldwide using the Open-Meteo Geocoding API (no API key required).
 * Returns city-level entries with geographical coordinates for future weather styling.
 */
export async function searchCities(
  query: string,
  signal?: AbortSignal,
): Promise<SelectedLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=8&language=en&format=json`;
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Geocoding service responded with status ${response.status}.`);
  }

  const data = (await response.json()) as OpenMeteoResponse;
  const rawResults = Array.isArray(data.results) ? data.results : [];

  const seen = new Set<string>();
  const locations: SelectedLocation[] = [];

  for (const r of rawResults) {
    if (
      typeof r.name !== "string" ||
      typeof r.country !== "string" ||
      typeof r.latitude !== "number" ||
      typeof r.longitude !== "number"
    ) {
      continue;
    }

    const loc: SelectedLocation = {
      city: r.name.trim(),
      state: typeof r.admin1 === "string" && r.admin1.trim() ? r.admin1.trim() : null,
      country: r.country.trim(),
      country_code:
        typeof r.country_code === "string" ? r.country_code.trim().toUpperCase() : "",
      latitude: r.latitude,
      longitude: r.longitude,
    };

    const dedupeKey = `${loc.city.toLowerCase()}|${(loc.state ?? "").toLowerCase()}|${loc.country_code}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    locations.push(loc);
  }

  return locations;
}
