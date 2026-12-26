import {
  addFavoriteApi,
  fetchFavoritesApi,
  removeFavoriteApi,
} from "@/lib/api";

const AUTH_STORAGE_KEY = "aureva-auth-session";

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
  void userId;
  const token = getStoredAccessToken();
  if (!token) {
    return { ids: new Set(), error: null };
  }

  try {
    const { ids } = await fetchFavoritesApi(token);
    return { ids: new Set(ids), error: null };
  } catch (err) {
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
  void userId;
  const token = getStoredAccessToken();
  if (!token) {
    return { error: "Your session has expired. Please sign in again." };
  }

  try {
    await addFavoriteApi(token, itemId);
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
  void userId;
  const token = getStoredAccessToken();
  if (!token) {
    return { error: "Your session has expired. Please sign in again." };
  }

  try {
    await removeFavoriteApi(token, itemId);
    return { error: null };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Could not remove favourite.",
    };
  }
}
