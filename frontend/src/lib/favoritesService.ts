import {
  addFavoriteApi,
  fetchFavoritesApi,
  removeFavoriteApi,
} from "@/lib/api";
import { createClientResourceCache } from "@/lib/clientCache";

const AUTH_STORAGE_KEY = "aureva-auth-session";

const favoritesClientCache = createClientResourceCache<string[]>({
  namespace: "favorites",
  staleTimeMs: 3 * 60 * 1000,
  gcTimeMs: 20 * 60 * 1000,
  persist: true,
});

export interface FavoritesLoadResult {
  ids: Set<string>;
  error: string | null;
  tableMissing?: boolean;
}

export interface FavoritesMutateResult {
  error: string | null;
  tableMissing?: boolean;
}

function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: unknown };
    return typeof parsed.accessToken === "string" && parsed.accessToken
      ? parsed.accessToken
      : null;
  } catch {
    return null;
  }
}

export async function fetchUserFavorites(
  userId: string,
): Promise<FavoritesLoadResult> {
  const token = getStoredAccessToken();
  if (!token || !userId) {
    return { ids: new Set(), error: null };
  }

  try {
    const entry = await favoritesClientCache.getOrFetch({
      scope: userId,
      fetcher: async () => {
        const { ids } = await fetchFavoritesApi(token);
        return { data: ids };
      },
    });
    return { ids: new Set(entry.data), error: null };
  } catch (err) {
    const fallback = favoritesClientCache.getSync(userId);
    if (fallback) {
      return { ids: new Set(fallback), error: null };
    }
    return {
      ids: new Set(),
      error:
        err instanceof Error ? err.message : "Could not load saved favourites.",
    };
  }
}

export async function addUserFavorite(
  userId: string,
  itemId: string,
): Promise<FavoritesMutateResult> {
  const token = getStoredAccessToken();
  if (!token) {
    return { error: "Your session has expired. Please sign in again." };
  }

  try {
    await addFavoriteApi(token, itemId);
    if (userId) favoritesClientCache.invalidate(userId);
    return { error: null };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Could not save favourite.",
    };
  }
}

export async function removeUserFavorite(
  userId: string,
  itemId: string,
): Promise<FavoritesMutateResult> {
  const token = getStoredAccessToken();
  if (!token) {
    return { error: "Your session has expired. Please sign in again." };
  }

  try {
    await removeFavoriteApi(token, itemId);
    if (userId) favoritesClientCache.invalidate(userId);
    return { error: null };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Could not remove favourite.",
    };
  }
}
