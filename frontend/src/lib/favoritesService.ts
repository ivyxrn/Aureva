import { supabase } from "@/lib/supabase";

export interface FavoritesLoadResult {
  ids: Set<string>;
  error: string | null;
  tableMissing?: boolean;
}

export interface FavoritesMutateResult {
  error: string | null;
  tableMissing?: boolean;
}

interface PostgrestLikeError {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

function isTableMissingError(err: PostgrestLikeError | null): boolean {
  if (!err) return false;
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    (err.message?.toLowerCase().includes("user_favorites") &&
      err.message?.toLowerCase().includes("does not exist")) ||
    false
  );
}

function formatFavoritesError(action: string, err: PostgrestLikeError): string {
  if (err.code === "42501") {
    return "Permission denied for user_favorites (code 42501). Run: GRANT SELECT, INSERT, DELETE ON TABLE public.user_favorites TO authenticated; in the Supabase SQL Editor.";
  }
  const codePart = err.code ? ` (${err.code})` : "";
  const msgPart = err.message ? `: ${err.message}` : "";
  return `Could not ${action} favourite${codePart}${msgPart}`;
}

const MISSING_TABLE_MSG =
  "Favourites sync needs the user_favorites table in Supabase. Run the SQL migration from supabase/migrations/20261225_create_user_favorites.sql in your Supabase SQL Editor.";

async function ensureActiveSession(): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: "Supabase is not configured." };
  }
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) {
    return {
      error: "Your session has expired. Please sign in again to save favourites.",
    };
  }
  return { error: null };
}

export async function fetchUserFavorites(
  userId: string,
): Promise<FavoritesLoadResult> {
  if (!supabase) {
    return {
      ids: new Set(),
      error: "Supabase is not configured. Unable to load saved favourites.",
    };
  }

  try {
    const { data, error, status } = await supabase
      .from("user_favorites")
      .select("item_id")
      .eq("user_id", userId);

    if (error) {
      console.error("[AUREVA favorites] load failed", {
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      if (isTableMissingError(error)) {
        return { ids: new Set(), error: MISSING_TABLE_MSG, tableMissing: true };
      }
      return { ids: new Set(), error: formatFavoritesError("load", error) };
    }

    const ids = new Set<string>();
    for (const row of data ?? []) {
      if (typeof row.item_id === "string" && row.item_id.length > 0) {
        ids.add(row.item_id);
      }
    }
    return { ids, error: null };
  } catch {
    return { ids: new Set(), error: "Could not reach Supabase to load favourites." };
  }
}

export async function addUserFavorite(
  userId: string,
  itemId: string,
): Promise<FavoritesMutateResult> {
  if (!supabase) {
    return { error: "Supabase is not configured." };
  }

  const sessionCheck = await ensureActiveSession();
  if (sessionCheck.error) {
    return { error: sessionCheck.error };
  }

  try {
    const { error, status } = await supabase
      .from("user_favorites")
      .insert({ user_id: userId, item_id: itemId });

    if (error) {
      // Unique constraint violation means this favourite is already saved.
      if (error.code === "23505") {
        return { error: null };
      }
      console.error("[AUREVA favorites] save failed", {
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      if (isTableMissingError(error)) {
        return { error: MISSING_TABLE_MSG, tableMissing: true };
      }
      return { error: formatFavoritesError("save", error) };
    }
    return { error: null };
  } catch {
    return { error: "Network error while saving favourite." };
  }
}

export async function removeUserFavorite(
  userId: string,
  itemId: string,
): Promise<FavoritesMutateResult> {
  if (!supabase) {
    return { error: "Supabase is not configured." };
  }

  const sessionCheck = await ensureActiveSession();
  if (sessionCheck.error) {
    return { error: sessionCheck.error };
  }

  try {
    const { error, status } = await supabase
      .from("user_favorites")
      .delete()
      .eq("user_id", userId)
      .eq("item_id", itemId);

    if (error) {
      console.error("[AUREVA favorites] remove failed", {
        status,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      if (isTableMissingError(error)) {
        return { error: MISSING_TABLE_MSG, tableMissing: true };
      }
      return { error: formatFavoritesError("remove", error) };
    }
    return { error: null };
  } catch {
    return { error: "Network error while removing favourite." };
  }
}
