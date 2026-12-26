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

export function fetchWardrobeItemsApi(
  accessToken: string,
): Promise<{ items: ApiWardrobeItem[] }> {
  return apiRequest<{ items: ApiWardrobeItem[] }>("/wardrobe/items", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export async function uploadWardrobeItemApi(
  accessToken: string,
  formData: FormData,
): Promise<{ item: ApiWardrobeItem }> {
  const response = await fetch(`${API_BASE_URL}/wardrobe/items`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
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

export function deleteWardrobeItemApi(
  accessToken: string,
  itemId: string,
): Promise<{ deletedId: string }> {
  return apiRequest<{ deletedId: string }>(`/wardrobe/items/${encodeURIComponent(itemId)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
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

