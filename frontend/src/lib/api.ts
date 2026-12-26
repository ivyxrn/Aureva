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

