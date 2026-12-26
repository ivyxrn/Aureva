import crypto from "crypto";
import { createUserSupabaseClient } from "../config/supabase.js";
import {
  standardizeGarmentImage,
  validateImageSignature,
} from "../utils/imageStandardizer.js";

const BUCKET_NAME = "wardrobe-images";
const SIGNED_URL_TTL_SECONDS = 3600;
const VALID_CATEGORIES = new Set([
  "tops",
  "jackets",
  "bottoms",
  "dresses",
  "shoes",
  "accessories",
  "other",
]);

function getExtensionFromMime(mimeType = "") {
  if (mimeType === "image/webp") return "webp";
  if (mimeType === "image/png") return "png";
  return "jpg";
}

function parseOccasion(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((v) => (typeof v === "string" ? v.trim() : ""))
      .filter(Boolean);
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .map((v) => (typeof v === "string" ? v.trim() : ""))
          .filter(Boolean);
      }
    } catch {
      return raw
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function cleanOptionalText(val) {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isMissingRelationError(error) {
  if (!error) return false;
  const msg = String(error.message || "").toLowerCase();
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    msg.includes("schema cache") ||
    msg.includes("does not exist")
  );
}

async function attachSignedUrls(client, rows) {
  if (!rows || rows.length === 0) return [];

  const paths = [];
  for (const row of rows) {
    if (row.image_path) paths.push(row.image_path);
    if (row.thumbnail_path && row.thumbnail_path !== row.image_path) {
      paths.push(row.thumbnail_path);
    }
  }

  const urlMap = new Map();
  if (paths.length > 0) {
    const { data: signedData, error: signError } = await client.storage
      .from(BUCKET_NAME)
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);

    if (!signError && Array.isArray(signedData)) {
      for (const entry of signedData) {
        if (entry.path && entry.signedUrl) {
          urlMap.set(entry.path, entry.signedUrl);
        }
      }
    }
  }

  return rows.map((row) => ({
    ...row,
    imageUrl: urlMap.get(row.image_path) ?? null,
    thumbnailUrl:
      urlMap.get(row.thumbnail_path || row.image_path) ??
      urlMap.get(row.image_path) ??
      null,
  }));
}

export async function listWardrobeItems(req, res) {
  try {
    const client = createUserSupabaseClient(req.accessToken);
    const { data, error } = await client
      .from("wardrobe_items")
      .select("*")
      .eq("user_id", req.user.id)
      .order("created_at", { ascending: false });

    if (error) {
      if (isMissingRelationError(error)) {
        console.warn(
          "[wardrobe] public.wardrobe_items table not found. Run supabase/migrations/20261227_create_wardrobe_items.sql in Supabase SQL Editor.",
        );
        return res.status(200).json({ items: [] });
      }
      console.error("List wardrobe items error:", error);
      return res
        .status(500)
        .json({ error: "Unable to load your wardrobe right now." });
    }

    const items = await attachSignedUrls(client, data ?? []);
    return res.status(200).json({ items });
  } catch (err) {
    console.error("List wardrobe items exception:", err);
    return res.status(500).json({ error: "Unable to load wardrobe items." });
  }
}

export async function createWardrobeItem(req, res) {
  const client = createUserSupabaseClient(req.accessToken);
  const uploadedPaths = [];

  try {
    const originalFile = req.files?.image?.[0];

    if (!originalFile) {
      return res.status(400).json({ error: "Garment image file is required." });
    }

    const rawCategory =
      typeof req.body?.category === "string"
        ? req.body.category.trim().toLowerCase()
        : "";

    if (!VALID_CATEGORIES.has(rawCategory)) {
      return res.status(400).json({ error: "Valid garment category is required." });
    }

    try {
      await validateImageSignature(originalFile.buffer);
    } catch (valErr) {
      return res.status(400).json({
        error:
          valErr instanceof Error
            ? valErr.message
            : "Invalid or corrupted image file.",
      });
    }

    const standardized = await standardizeGarmentImage(
      originalFile.buffer,
      rawCategory,
    );

    const itemId = crypto.randomUUID();
    const imagePath = `${req.user.id}/wardrobe/${itemId}/original.webp`;
    const thumbnailPath = `${req.user.id}/wardrobe/${itemId}/thumbnail.webp`;

    const { error: origUploadErr } = await client.storage
      .from(BUCKET_NAME)
      .upload(imagePath, standardized.originalWebp, {
        contentType: "image/webp",
        upsert: false,
      });

    if (origUploadErr) {
      console.error("Original image upload error:", origUploadErr);
      return res.status(502).json({
        error: "Unable to upload garment image. Please try again.",
      });
    }
    uploadedPaths.push(imagePath);

    const { error: thumbUploadErr } = await client.storage
      .from(BUCKET_NAME)
      .upload(thumbnailPath, standardized.thumbnailWebp, {
        contentType: "image/webp",
        upsert: false,
      });

    if (thumbUploadErr) {
      console.error("Thumbnail upload error:", thumbUploadErr);
      await client.storage.from(BUCKET_NAME).remove(uploadedPaths);
      return res.status(502).json({
        error: "Unable to upload garment thumbnail. Please try again.",
      });
    }
    uploadedPaths.push(thumbnailPath);

    const processingStatus =
      req.body?.processing_status === "original" ? "original" : "processed";

    const record = {
      id: itemId,
      user_id: req.user.id,
      name: cleanOptionalText(req.body?.name),
      category: rawCategory,
      subcategory: cleanOptionalText(req.body?.subcategory),
      color: cleanOptionalText(req.body?.color),
      swatch_hex: cleanOptionalText(req.body?.swatch_hex),
      pattern: cleanOptionalText(req.body?.pattern),
      style: cleanOptionalText(req.body?.style),
      occasion: parseOccasion(req.body?.occasion),
      brand: cleanOptionalText(req.body?.brand),
      season: cleanOptionalText(req.body?.season),
      notes: cleanOptionalText(req.body?.notes),
      image_path: imagePath,
      thumbnail_path: thumbnailPath,
      image_mime_type: "image/webp",
      processing_status: processingStatus,
    };

    let { data: inserted, error: insertError } = await client
      .from("wardrobe_items")
      .insert(record)
      .select("*")
      .single();

    // Backwards-compatible retry if processing_status column hasn't been added yet
    if (
      insertError &&
      String(insertError.message || "")
        .toLowerCase()
        .includes("processing_status")
    ) {
      const { processing_status: _ignored, ...fallbackRecord } = record;
      void _ignored;
      ({ data: inserted, error: insertError } = await client
        .from("wardrobe_items")
        .insert(fallbackRecord)
        .select("*")
        .single());
    }

    if (insertError) {
      console.error("Database insert error:", insertError);
      // Roll back orphaned storage files if DB insert fails
      if (uploadedPaths.length > 0) {
        await client.storage.from(BUCKET_NAME).remove(uploadedPaths);
      }
      return res.status(500).json({
        error: "Unable to save this item right now. Please try again.",
      });
    }

    const [hydrated] = await attachSignedUrls(client, [inserted]);
    return res.status(201).json({ item: hydrated });
  } catch (err) {
    console.error("Create wardrobe item exception:", err);
    if (uploadedPaths.length > 0) {
      await client.storage.from(BUCKET_NAME).remove(uploadedPaths).catch(() => {});
    }
    return res.status(500).json({ error: "Unable to save wardrobe item." });
  }
}

export async function deleteWardrobeItem(req, res) {
  try {
    const itemId = req.params.id;
    if (!itemId) {
      return res.status(400).json({ error: "Item ID is required." });
    }

    const client = createUserSupabaseClient(req.accessToken);
    const { data: existing, error: fetchError } = await client
      .from("wardrobe_items")
      .select("id, image_path, thumbnail_path")
      .eq("id", itemId)
      .eq("user_id", req.user.id)
      .maybeSingle();

    if (fetchError) {
      console.error("Fetch wardrobe item for delete error:", fetchError);
      return res.status(500).json({ error: "Unable to delete this item right now." });
    }
    if (!existing) {
      return res.status(404).json({ error: "Wardrobe item not found." });
    }

    const { error: deleteError } = await client
      .from("wardrobe_items")
      .delete()
      .eq("id", itemId)
      .eq("user_id", req.user.id);

    if (deleteError) {
      console.error("Delete wardrobe item error:", deleteError);
      return res.status(500).json({ error: "Unable to delete this item right now." });
    }

    const pathsToRemove = [existing.image_path, existing.thumbnail_path].filter(
      Boolean,
    );
    if (pathsToRemove.length > 0) {
      await client.storage.from(BUCKET_NAME).remove(pathsToRemove);
    }

    return res.status(200).json({ deletedId: itemId });
  } catch (err) {
    console.error("Delete wardrobe item exception:", err);
    return res.status(500).json({ error: "Unable to delete wardrobe item." });
  }
}

export async function listFavorites(req, res) {
  try {
    const client = createUserSupabaseClient(req.accessToken);
    const { data, error } = await client
      .from("user_favorites")
      .select("item_id")
      .eq("user_id", req.user.id);

    if (error) {
      if (isMissingRelationError(error)) {
        return res.status(200).json({ ids: [] });
      }
      console.error("List favorites error:", error);
      return res.status(500).json({ error: "Unable to load favourites right now." });
    }

    const ids = (data ?? [])
      .map((r) => r.item_id)
      .filter((id) => typeof id === "string" && id.length > 0);
    return res.status(200).json({ ids });
  } catch (err) {
    console.error("List favorites error:", err);
    return res.status(500).json({ error: "Unable to load favourites." });
  }
}

export async function addFavorite(req, res) {
  try {
    const itemId = req.body?.itemId;
    if (typeof itemId !== "string" || !itemId.trim()) {
      return res.status(400).json({ error: "itemId is required." });
    }

    const client = createUserSupabaseClient(req.accessToken);
    const { error } = await client
      .from("user_favorites")
      .insert({ user_id: req.user.id, item_id: itemId.trim() });

    if (error && error.code !== "23505") {
      console.error("Add favorite error:", error);
      return res.status(500).json({ error: "Unable to save favourite right now." });
    }

    return res.status(201).json({ itemId: itemId.trim() });
  } catch (err) {
    console.error("Add favorite error:", err);
    return res.status(500).json({ error: "Unable to save favourite." });
  }
}

export async function removeFavorite(req, res) {
  try {
    const itemId = req.params.itemId;
    if (!itemId) {
      return res.status(400).json({ error: "itemId is required." });
    }

    const client = createUserSupabaseClient(req.accessToken);
    const { error } = await client
      .from("user_favorites")
      .delete()
      .eq("user_id", req.user.id)
      .eq("item_id", itemId);

    if (error) {
      console.error("Remove favorite error:", error);
      return res.status(500).json({ error: "Unable to remove favourite right now." });
    }

    return res.status(200).json({ itemId });
  } catch (err) {
    console.error("Remove favorite error:", err);
    return res.status(500).json({ error: "Unable to remove favourite." });
  }
}
