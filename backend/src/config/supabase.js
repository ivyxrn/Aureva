import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the workspace root .env
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });

const rawSupabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ""
).trim();

function normalizeProjectOrigin(value) {
  if (!value) return "";
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "";
    }
    return parsed.origin;
  } catch {
    return "";
  }
}

const supabaseUrl = normalizeProjectOrigin(rawSupabaseUrl);
export { supabaseUrl };

const supabaseKey = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ""
).trim();

if (!supabaseUrl || !supabaseKey) {
  if (process.env.NODE_ENV !== "test") {
    throw new Error(
      "Missing Supabase credentials. Set SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_ANON_KEY / VITE_SUPABASE_PUBLISHABLE_KEY in the root .env file.",
    );
  }
}

export const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      })
    : null;

export function createUserSupabaseClient(accessToken) {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase credentials are not configured.");
  }
  return createClient(supabaseUrl, supabaseKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

