import type { User } from "@supabase/supabase-js";
import type { SelectedLocation } from "@/lib/location";

/**
 * Returns a clean first name for greetings without exposing raw emails.
 */
export function getUserDisplayName(user: User | null | undefined): string {
  if (!user) return "Guest";
  const metaName = user.user_metadata?.full_name;
  if (typeof metaName === "string" && metaName.trim().length > 0) {
    return metaName.trim().split(/\s+/)[0]!;
  }
  const emailPrefix = user.email?.split("@")[0]?.trim();
  if (emailPrefix && emailPrefix.length > 0) {
    return emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1);
  }
  return "there";
}

export function getUserLocation(user: User | null | undefined): SelectedLocation | null {
  const loc = user?.user_metadata?.location;
  if (!loc || typeof loc !== "object") return null;
  const candidate = loc as Partial<SelectedLocation>;
  if (
    typeof candidate.city !== "string" ||
    typeof candidate.country !== "string" ||
    typeof candidate.latitude !== "number" ||
    typeof candidate.longitude !== "number"
  ) {
    return null;
  }
  return {
    city: candidate.city,
    state: typeof candidate.state === "string" ? candidate.state : null,
    country: candidate.country,
    country_code:
      typeof candidate.country_code === "string" ? candidate.country_code : "",
    latitude: candidate.latitude,
    longitude: candidate.longitude,
  };
}

export function getUserCity(user: User | null | undefined): string | null {
  const loc = getUserLocation(user);
  if (loc?.city) return loc.city;
  const city = user?.user_metadata?.city;
  return typeof city === "string" && city.trim().length > 0 ? city.trim() : null;
}

export function getUserGender(user: User | null | undefined): string | null {
  const gender = user?.user_metadata?.gender;
  return typeof gender === "string" && gender.trim().length > 0
    ? gender.trim()
    : null;
}

/**
 * Translates common Supabase Auth error messages into clear, safe copy.
 */
export function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Invalid email or password. Please check your details and try again.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address from the link in your inbox before signing in.";
  }
  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered")
  ) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (lower.includes("password should be at least")) {
    return "Please choose a stronger password (at least 6 characters).";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Too many attempts right now. Please wait a moment and try again.";
  }
  if (lower.includes("same password") || lower.includes("different from the old")) {
    return "Your new password must be different from your current password.";
  }
  if (lower.includes("network") || lower.includes("failed to fetch")) {
    return "Unable to reach the authentication service. Please check your connection and try again.";
  }
  return message;
}
