import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function normalizeProjectOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

const supabaseOrigin = normalizeProjectOrigin(supabaseUrl);

export const isSupabaseConfigured = Boolean(
  supabaseOrigin &&
    supabasePublishableKey &&
    !supabaseOrigin.includes("your-project-id") &&
    !supabasePublishableKey.includes("your-publishable-key"),
);

export const supabaseConfigError: string | null = isSupabaseConfigured
  ? null
  : "Authentication service is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/.env.local and restart the dev server.";

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseOrigin!, supabasePublishableKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "aureva-auth-session",
      },
    })
  : null;
