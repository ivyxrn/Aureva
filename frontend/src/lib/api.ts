import type { Session, User } from "@supabase/supabase-js";
import type { SelectedLocation } from "@/lib/location";

const RAW_API_URL = import.meta.env.VITE_API_URL?.trim();
export const API_BASE_URL = (RAW_API_URL || "http://localhost:5000/api").replace(
  /\/+$/,
  "",
);

export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  gender?: string;
  city?: string;
  location?: SelectedLocation;
}

export interface AuthResponse {
  user: User | null;
  session: Session | null;
  accessToken: string | null;
  needsVerification?: boolean;
  message?: string;
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    credentials: "include",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : typeof data?.message === "string"
          ? data.message
          : `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

export function signupApi(payload: SignupPayload): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginApi(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logoutApi(accessToken?: string | null): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/auth/logout", {
    method: "POST",
    headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
  });
}

export const AUTH_STORAGE_KEY = "aureva-auth-session";
export const SESSION_REFRESHED_EVENT = "aureva-session-refreshed";

let inFlightRefreshPromise: Promise<string | null> | null = null;

export async function refreshStoredSession(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  if (inFlightRefreshPromise) return inFlightRefreshPromise;

  inFlightRefreshPromise = (async () => {
    try {
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as {
        session?: { refresh_token?: string } | null;
      };
      const refreshToken = parsed?.session?.refresh_token;
      if (!refreshToken) return null;

      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) return null;
      const refreshed = (await res.json()) as AuthResponse;
      if (!refreshed.accessToken || !refreshed.user) return null;

      const nextState = {
        accessToken: refreshed.accessToken,
        user: refreshed.user,
        session: refreshed.session,
      };
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextState));
      window.dispatchEvent(
        new CustomEvent(SESSION_REFRESHED_EVENT, { detail: nextState }),
      );
      return refreshed.accessToken;
    } catch {
      return null;
    } finally {
      inFlightRefreshPromise = null;
    }
  })();

  return inFlightRefreshPromise;
}

async function fetchWithAutoRefresh(
  endpoint: string,
  accessToken: string,
  init: RequestInit = {},
): Promise<Response> {
  const send = (token: string) =>
    fetch(`${API_BASE_URL}${endpoint}`, {
      ...init,
      headers: {
        ...(init.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });

  let response = await send(accessToken);
  if (response.status === 401) {
    const nextToken = await refreshStoredSession();
    if (nextToken) {
      response = await send(nextToken);
    }
  }
  return response;
}

export function getMeApi(accessToken: string): Promise<{ user: User }> {
  return apiRequest<{ user: User }>("/auth/me", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export interface ApiWardrobeItem {
  id: string;
  user_id: string;
  name: string | null;
  category: string;
  subcategory: string | null;
  color: string | null;
  swatch_hex: string | null;
  pattern: string | null;
  style: string | null;
  occasion: string[] | null;
  brand: string | null;
  season: string | null;
  notes: string | null;
  image_path: string;
  thumbnail_path: string | null;
  image_mime_type: string;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  created_at: string;
  updated_at: string;
}

export interface GeminiGarmentAnalysis {
  available: boolean;
  isGarment: boolean;
  rejectionReason: string | null;
  croppedImageBase64: string | null;
  mimeType: string | null;
  croppedPolygon?: Array<[number, number]> | null;
  analysis: {
    photoType: "flat-lay" | "worn";
    category: string;
    subcategory: string;
    suggestedName: string;
    color: string;
    swatchHex: string;
    pattern: string;
    style: string;
    season: string;
  } | null;
}

export async function analyzeGarmentApi(
  accessToken: string,
  formData: FormData,
): Promise<GeminiGarmentAnalysis> {
  const response = await fetchWithAutoRefresh("/wardrobe/analyze", accessToken, {
    method: "POST",
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Analysis failed with status ${response.status}`;
    throw new Error(message);
  }
  return data as GeminiGarmentAnalysis;
}

export async function analyzeGarmentBatchApi(
  accessToken: string,
  formData: FormData,
): Promise<{ results: GeminiGarmentAnalysis[] }> {
  const response = await fetchWithAutoRefresh(
    "/wardrobe/analyze-batch",
    accessToken,
    {
      method: "POST",
      body: formData,
    },
  );

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Batch analysis failed with status ${response.status}`;
    throw new Error(message);
  }
  return {
    results: Array.isArray(data?.results) ? data.results : [],
  };
}

export async function validateCutoutApi(
  accessToken: string,
  cutoutBlob: Blob,
  category: string,
  mode: "flat-lay" | "worn",
): Promise<{ available: boolean; isClean: boolean; reason: string | null }> {
  const formData = new FormData();
  formData.append("image", cutoutBlob, "cutout.png");
  formData.append("category", category);
  formData.append("mode", mode);

  const response = await fetchWithAutoRefresh(
    "/wardrobe/validate-cutout",
    accessToken,
    {
      method: "POST",
      body: formData,
    },
  );

  if (!response.ok) {
    return { available: false, isClean: true, reason: null };
  }
  const data = await response.json().catch(() => ({}));
  return {
    available: Boolean(data?.available),
    isClean: typeof data?.isClean === "boolean" ? data.isClean : true,
    reason: typeof data?.reason === "string" ? data.reason : null,
  };
}

export interface WardrobeMetaResponse {
  latestUpdatedAt: string | null;
  itemCount: number;
}

export async function fetchWardrobeMetaApi(
  accessToken: string,
): Promise<WardrobeMetaResponse> {
  const response = await fetchWithAutoRefresh("/wardrobe/meta", accessToken, {
    method: "GET",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : `Request failed with status ${response.status}`,
    );
  }
  return data as WardrobeMetaResponse;
}

export async function fetchWardrobeItemsApi(
  accessToken: string,
): Promise<{ items: ApiWardrobeItem[] }> {
  const response = await fetchWithAutoRefresh("/wardrobe/items", accessToken, {
    method: "GET",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : `Request failed with status ${response.status}`,
    );
  }
  return data as { items: ApiWardrobeItem[] };
}

export interface DirectUploadUrlsResponse {
  itemId: string;
  imagePath: string;
  thumbnailPath: string;
  imageUploadUrl: string;
  thumbnailUploadUrl: string;
}

export async function createWardrobeUploadUrlsApi(
  accessToken: string,
  category: string,
): Promise<DirectUploadUrlsResponse> {
  const response = await fetchWithAutoRefresh(
    "/wardrobe/items/upload-urls",
    accessToken,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category }),
    },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : `Failed to initialize upload (${response.status})`,
    );
  }
  return data as DirectUploadUrlsResponse;
}

export async function commitWardrobeItemApi(
  accessToken: string,
  payload: Record<string, unknown>,
): Promise<{ item: ApiWardrobeItem }> {
  const response = await fetchWithAutoRefresh(
    "/wardrobe/items/commit",
    accessToken,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : `Failed to save item (${response.status})`,
    );
  }
  return data as { item: ApiWardrobeItem };
}

export async function uploadWardrobeItemApi(
  accessToken: string,
  formData: FormData,
): Promise<{ item: ApiWardrobeItem }> {
  const response = await fetchWithAutoRefresh("/wardrobe/items", accessToken, {
    method: "POST",
    body: formData,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === "string"
        ? data.error
        : `Upload failed with status ${response.status}`;
    throw new Error(message);
  }
  return data as { item: ApiWardrobeItem };
}

export async function deleteWardrobeItemApi(
  accessToken: string,
  itemId: string,
): Promise<{ deletedId: string }> {
  const response = await fetchWithAutoRefresh(
    `/wardrobe/items/${encodeURIComponent(itemId)}`,
    accessToken,
    { method: "DELETE" },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : `Delete failed with status ${response.status}`,
    );
  }
  return data as { deletedId: string };
}

export function fetchFavoritesApi(
  accessToken: string,
): Promise<{ ids: string[] }> {
  return apiRequest<{ ids: string[] }>("/wardrobe/favorites", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export function addFavoriteApi(
  accessToken: string,
  itemId: string,
): Promise<{ itemId: string }> {
  return apiRequest<{ itemId: string }>("/wardrobe/favorites", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ itemId }),
  });
}

export function removeFavoriteApi(
  accessToken: string,
  itemId: string,
): Promise<{ itemId: string }> {
  return apiRequest<{ itemId: string }>(
    `/wardrobe/favorites/${encodeURIComponent(itemId)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
}

