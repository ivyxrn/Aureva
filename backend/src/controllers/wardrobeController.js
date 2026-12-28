import crypto from "crypto";
import sharp from "sharp";
import { createUserSupabaseClient } from "../config/supabase.js";
import { cacheService } from "../services/cacheService.js";
import {
  analyzeGarmentBatchWithGemini,
  analyzeGarmentWithGemini,
  validateCutoutWithGemini,
} from "../services/geminiGarmentService.js";
import {
  cropToGarmentBox,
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

export async function analyzeWardrobeGarment(req, res) {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "Garment image file is required." });
    }

    try {
      await validateImageSignature(file.buffer);
    } catch (valErr) {
      return res.status(400).json({
        error:
          valErr instanceof Error
            ? valErr.message
            : "Invalid or corrupted image file.",
      });
    }

    const requestedCategory =
      typeof req.body?.category === "string" ? req.body.category.trim() : "";
    const requestedMode =
      typeof req.body?.mode === "string" ? req.body.mode.trim() : "flat-lay";

    const analysis = await analyzeGarmentWithGemini(
      file.buffer,
      file.mimetype,
      requestedCategory,
      requestedMode,
    );

    if (!analysis.available) {
      return res.status(200).json({
        available: false,
        isGarment: true,
        croppedImageBase64: null,
        mimeType: null,
        analysis: null,
      });
    }

    if (!analysis.isGarment) {
      return res.status(200).json({
        available: true,
        isGarment: false,
        rejectionReason:
          analysis.rejectionReason ||
          "No clear clothing item was detected. Please position the garment so it fills most of the frame.",
        croppedImageBase64: null,
        mimeType: null,
        analysis,
      });
    }

    if (Array.isArray(analysis.garmentBox) && analysis.garmentBox.length === 4) {
      const [ymin, xmin, ymax, xmax] = analysis.garmentBox;
      const boxAreaRatio = ((ymax - ymin) * (xmax - xmin)) / 1_000_000;
      if (boxAreaRatio < 0.14) {
        return res.status(200).json({
          available: true,
          isGarment: false,
          rejectionReason:
            "The garment is too small in the frame. Please take a closer photo so the garment fills most of the image.",
          croppedImageBase64: null,
          mimeType: null,
          analysis,
        });
      }
    }

    const {
      buffer: croppedBuffer,
      region,
      origWidth,
      origHeight,
    } = await cropToGarmentBox(file.buffer, analysis.garmentBox);

    let croppedPolygon = null;
    if (Array.isArray(analysis.garmentPolygon) && analysis.garmentPolygon.length >= 6) {
      croppedPolygon = analysis.garmentPolygon.map(([py, px]) => {
        const absX = (px / 1000) * origWidth;
        const absY = (py / 1000) * origHeight;
        return [
          Math.max(0, Math.min(1000, Math.round(((absY - region.top) / region.cropHeight) * 1000))),
          Math.max(0, Math.min(1000, Math.round(((absX - region.left) / region.cropWidth) * 1000))),
        ];
      });
    }

    return res.status(200).json({
      available: true,
      isGarment: true,
      rejectionReason: null,
      croppedImageBase64: croppedBuffer.toString("base64"),
      mimeType: "image/png",
      croppedPolygon,
      analysis,
    });
  } catch (err) {
    console.warn("Gemini garment analysis fallback:", err?.message || err);
    return res.status(200).json({
      available: false,
      isGarment: true,
      croppedImageBase64: null,
      mimeType: null,
      analysis: null,
    });
  }
}

export async function analyzeWardrobeGarmentBatch(req, res) {
  try {
    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length === 0) {
      return res.status(400).json({ error: "At least one image is required." });
    }

    let categories = [];
    let modes = [];
    try {
      categories = JSON.parse(req.body?.categories || "[]");
    } catch {
      categories = [];
    }
    try {
      modes = JSON.parse(req.body?.modes || "[]");
    } catch {
      modes = [];
    }

    // Validate signatures and prepare compact <=512px JPEGs for Gemini to minimize tokens
    const prepared = await Promise.all(
      files.map(async (f, idx) => {
        await validateImageSignature(f.buffer);
        const compactJpeg = await sharp(f.buffer)
          .rotate()
          .resize(512, 512, { fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 80 })
          .toBuffer();

        return {
          buffer: compactJpeg,
          mimeType: "image/jpeg",
          category: typeof categories[idx] === "string" ? categories[idx] : "",
          mode: typeof modes[idx] === "string" ? modes[idx] : "flat-lay",
        };
      }),
    );

    const analyses = await analyzeGarmentBatchWithGemini(prepared);

    const results = await Promise.all(
      files.map(async (f, idx) => {
        const analysis = analyses[idx];
        if (!analysis || !analysis.available) {
          return {
            available: false,
            isGarment: true,
            rejectionReason: null,
            croppedImageBase64: null,
            mimeType: null,
            croppedPolygon: null,
            analysis: null,
          };
        }

        if (!analysis.isGarment) {
          return {
            available: true,
            isGarment: false,
            rejectionReason:
              analysis.rejectionReason ||
              "No clear clothing item was detected. Please position the garment so it fills most of the frame.",
            croppedImageBase64: null,
            mimeType: null,
            croppedPolygon: null,
            analysis,
          };
        }

        if (
          Array.isArray(analysis.garmentBox) &&
          analysis.garmentBox.length === 4
        ) {
          const [ymin, xmin, ymax, xmax] = analysis.garmentBox;
          const boxAreaRatio = ((ymax - ymin) * (xmax - xmin)) / 1_000_000;
          if (boxAreaRatio < 0.14) {
            return {
              available: true,
              isGarment: false,
              rejectionReason:
                "The garment is too small in the frame. Please take a closer photo so the garment fills most of the image.",
              croppedImageBase64: null,
              mimeType: null,
              croppedPolygon: null,
              analysis,
            };
          }
        }

        const {
          buffer: croppedBuffer,
          region,
          origWidth,
          origHeight,
        } = await cropToGarmentBox(f.buffer, analysis.garmentBox);

        let croppedPolygon = null;
        if (
          Array.isArray(analysis.garmentPolygon) &&
          analysis.garmentPolygon.length >= 6
        ) {
          croppedPolygon = analysis.garmentPolygon.map(([py, px]) => {
            const absX = (px / 1000) * origWidth;
            const absY = (py / 1000) * origHeight;
            return [
              Math.max(
                0,
                Math.min(
                  1000,
                  Math.round(((absY - region.top) / region.cropHeight) * 1000),
                ),
              ),
              Math.max(
                0,
                Math.min(
                  1000,
                  Math.round(((absX - region.left) / region.cropWidth) * 1000),
                ),
              ),
            ];
          });
        }

        return {
          available: true,
          isGarment: true,
          rejectionReason: null,
          croppedImageBase64: croppedBuffer.toString("base64"),
          mimeType: "image/png",
          croppedPolygon,
          analysis,
        };
      }),
    );

    return res.status(200).json({ results });
  } catch (err) {
    console.warn("Gemini batch analysis fallback:", err?.message || err);
    const count = Array.isArray(req.files) ? req.files.length : 0;
    return res.status(200).json({
      results: Array.from({ length: count }, () => ({
        available: false,
        isGarment: true,
        rejectionReason: null,
        croppedImageBase64: null,
        mimeType: null,
        croppedPolygon: null,
        analysis: null,
      })),
    });
  }
}

export async function validateWardrobeCutout(req, res) {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "Cutout image is required." });
    }

    const category =
      typeof req.body?.category === "string" ? req.body.category.trim() : "";
    const mode =
      typeof req.body?.mode === "string" ? req.body.mode.trim() : "flat-lay";

    // Composite cutout onto AUREVA warm ivory (#EFE7DB) & resize <=512px to minimize tokens
    const previewJpeg = await sharp(file.buffer)
      .resize(512, 512, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: { r: 239, g: 231, b: 219 } })
      .jpeg({ quality: 82 })
      .toBuffer();

    const result = await validateCutoutWithGemini(previewJpeg, category, mode);
    return res.status(200).json(result);
  } catch (err) {
    console.warn("Gemini cutout validation skipped:", err?.message || err);
    return res.status(200).json({ available: false, isClean: true, reason: null });
  }
}

export async function getWardrobeMeta(req, res) {
  try {
    const cacheKey = `wardrobe:user:${req.user.id}:meta`;
    const { data: payload, hit } = await cacheService.getOrSet(
      cacheKey,
      120,
      async () => {
        const client = createUserSupabaseClient(req.accessToken);
        const { data, count, error } = await client
          .from("wardrobe_items")
          .select("updated_at", { count: "exact" })
          .eq("user_id", req.user.id)
          .order("updated_at", { ascending: false })
          .limit(1);

        if (error) {
          if (isMissingRelationError(error)) {
            return { latestUpdatedAt: null, itemCount: 0 };
          }
          throw error;
        }

        return {
          latestUpdatedAt: data?.[0]?.updated_at ?? null,
          itemCount: typeof count === "number" ? count : 0,
        };
      },
    );

    res.setHeader("Cache-Control", "private, max-age=30");
    res.setHeader("X-Cache", hit ? "HIT" : "MISS");
    return res.status(200).json(payload);
  } catch (err) {
    return res.status(err?.status || 500).json({
      error: err?.message || "Failed to load wardrobe metadata.",
    });
  }
}

export async function listWardrobeItems(req, res) {
  try {
    const rawLimit = Number(req.query?.limit);
    const limit =
      Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(100, Math.floor(rawLimit))
        : 50;
    const cursor =
      typeof req.query?.cursor === "string" && req.query.cursor.trim()
        ? req.query.cursor.trim()
        : null;

    const cacheKey = `wardrobe:user:${req.user.id}:list:${cursor || "head"}:${limit}`;
    const { data: payload, hit } = await cacheService.getOrSet(
      cacheKey,
      120,
      async () => {
        const client = createUserSupabaseClient(req.accessToken);
        let query = client
          .from("wardrobe_items")
          .select("*")
          .eq("user_id", req.user.id)
          .order("created_at", { ascending: false })
          .limit(limit + 1);

        if (cursor) {
          query = query.lt("created_at", cursor);
        }

        const { data, error } = await query;

        if (error) {
          if (isMissingRelationError(error)) {
            console.warn(
              "[wardrobe] public.wardrobe_items table not found. Run supabase/migrations/20261227_create_wardrobe_items.sql in Supabase SQL Editor.",
            );
            return { items: [], nextCursor: null };
          }
          throw error;
        }

        const rows = data ?? [];
        const hasMore = rows.length > limit;
        const pageRows = hasMore ? rows.slice(0, limit) : rows;
        const nextCursor =
          hasMore && pageRows.length > 0
            ? pageRows[pageRows.length - 1].created_at
            : null;

        const items = await attachSignedUrls(client, pageRows);
        return { items, nextCursor };
      },
    );

    const etag = `"${crypto
      .createHash("sha1")
      .update(JSON.stringify(payload.items.map((i) => i.id + i.updated_at)))
      .digest("hex")}"`;
    res.setHeader("Cache-Control", "private, max-age=30");
    res.setHeader("ETag", etag);
    res.setHeader("X-Cache", hit ? "HIT" : "MISS");

    return res.status(200).json(payload);
  } catch (err) {
    console.error("List wardrobe items error:", err);
    return res
      .status(500)
      .json({ error: "Unable to load your wardrobe right now." });
  }
}

async function insertWardrobeRecord(client, userId, record) {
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
    throw insertError;
  }

  await cacheService.delByPrefix(`wardrobe:user:${userId}:`);
  const [hydrated] = await attachSignedUrls(client, [inserted]);
  return hydrated;
}

export async function createWardrobeUploadUrls(req, res) {
  try {
    const rawCategory =
      typeof req.body?.category === "string"
        ? req.body.category.trim().toLowerCase()
        : "";
    if (!VALID_CATEGORIES.has(rawCategory)) {
      return res.status(400).json({ error: "Valid garment category is required." });
    }

    const client = createUserSupabaseClient(req.accessToken);
    const itemId = crypto.randomUUID();
    const imagePath = `${req.user.id}/wardrobe/${itemId}/original.webp`;
    const thumbnailPath = `${req.user.id}/wardrobe/${itemId}/thumbnail.webp`;

    const [origSigned, thumbSigned] = await Promise.all([
      client.storage.from(BUCKET_NAME).createSignedUploadUrl(imagePath),
      client.storage.from(BUCKET_NAME).createSignedUploadUrl(thumbnailPath),
    ]);

    if (origSigned.error || thumbSigned.error || !origSigned.data?.signedUrl || !thumbSigned.data?.signedUrl) {
      return res.status(502).json({
        error: "Unable to initialize direct upload URLs.",
      });
    }

    return res.status(200).json({
      itemId,
      imagePath,
      thumbnailPath,
      imageUploadUrl: origSigned.data.signedUrl,
      thumbnailUploadUrl: thumbSigned.data.signedUrl,
    });
  } catch (err) {
    console.error("Create upload URLs exception:", err);
    return res.status(500).json({ error: "Unable to initialize upload." });
  }
}

export async function commitWardrobeItem(req, res) {
  const client = createUserSupabaseClient(req.accessToken);
  try {
    const itemId = typeof req.body?.itemId === "string" ? req.body.itemId.trim() : "";
    const imagePath = typeof req.body?.imagePath === "string" ? req.body.imagePath.trim() : "";
    const thumbnailPath = typeof req.body?.thumbnailPath === "string" ? req.body.thumbnailPath.trim() : "";
    const rawCategory =
      typeof req.body?.category === "string"
        ? req.body.category.trim().toLowerCase()
        : "";

    if (!itemId || !VALID_CATEGORIES.has(rawCategory)) {
      return res.status(400).json({ error: "Valid itemId and category are required." });
    }

    const expectedPrefix = `${req.user.id}/wardrobe/${itemId}/`;
    if (
      !imagePath.startsWith(expectedPrefix) ||
      !thumbnailPath.startsWith(expectedPrefix)
    ) {
      return res.status(403).json({ error: "Invalid storage path ownership." });
    }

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

    const hydrated = await insertWardrobeRecord(client, req.user.id, record);
    return res.status(201).json({ item: hydrated });
  } catch (err) {
    console.error("Commit wardrobe item error:", err);
    return res.status(500).json({
      error: "Unable to save this item right now. Please try again.",
    });
  }
}

export async function createWardrobeItem(req, res) {
  const client = createUserSupabaseClient(req.accessToken);
  const uploadedPaths = [];

  try {
    const originalFile = req.files?.image?.[0];
    const thumbnailFile = req.files?.thumbnail?.[0];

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
      if (thumbnailFile) {
        await validateImageSignature(thumbnailFile.buffer);
      }
    } catch (valErr) {
      return res.status(400).json({
        error:
          valErr instanceof Error
            ? valErr.message
            : "Invalid or corrupted image file.",
      });
    }

    // If the browser already standardized & stripped EXIF into WebP + thumbnail, skip Sharp on the server
    let finalOriginalBuffer;
    let finalThumbnailBuffer;
    let imageMimeType = "image/webp";

    if (thumbnailFile) {
      finalOriginalBuffer = originalFile.buffer;
      finalThumbnailBuffer = thumbnailFile.buffer;
      imageMimeType = originalFile.mimetype || "image/webp";
    } else {
      const standardized = await standardizeGarmentImage(
        originalFile.buffer,
        rawCategory,
      );
      finalOriginalBuffer = standardized.originalWebp;
      finalThumbnailBuffer = standardized.thumbnailWebp;
    }

    const itemId = crypto.randomUUID();
    const imagePath = `${req.user.id}/wardrobe/${itemId}/original.webp`;
    const thumbnailPath = `${req.user.id}/wardrobe/${itemId}/thumbnail.webp`;

    const { error: origUploadErr } = await client.storage
      .from(BUCKET_NAME)
      .upload(imagePath, finalOriginalBuffer, {
        contentType: imageMimeType,
        cacheControl: "31536000",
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
      .upload(thumbnailPath, finalThumbnailBuffer, {
        contentType: "image/webp",
        cacheControl: "31536000",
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
      image_mime_type: imageMimeType,
      processing_status: processingStatus,
    };

    try {
      const hydrated = await insertWardrobeRecord(client, req.user.id, record);
      return res.status(201).json({ item: hydrated });
    } catch (insertError) {
      console.error("Database insert error:", insertError);
      if (uploadedPaths.length > 0) {
        await client.storage.from(BUCKET_NAME).remove(uploadedPaths);
      }
      return res.status(500).json({
        error: "Unable to save this item right now. Please try again.",
      });
    }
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

    await cacheService.delByPrefix(`wardrobe:user:${req.user.id}:`);
    return res.status(200).json({ deletedId: itemId });
  } catch (err) {
    console.error("Delete wardrobe item exception:", err);
    return res.status(500).json({ error: "Unable to delete wardrobe item." });
  }
}

export async function listFavorites(req, res) {
  try {
    const cacheKey = `wardrobe:user:${req.user.id}:favorites`;
    const { data: ids } = await cacheService.getOrSet(
      cacheKey,
      120,
      async () => {
        const client = createUserSupabaseClient(req.accessToken);
        const { data, error } = await client
          .from("user_favorites")
          .select("item_id")
          .eq("user_id", req.user.id);

        if (error) {
          if (isMissingRelationError(error)) {
            return [];
          }
          throw error;
        }

        return (data ?? [])
          .map((r) => r.item_id)
          .filter((id) => typeof id === "string" && id.length > 0);
      },
    );

    return res.status(200).json({ ids });
  } catch (err) {
    console.error("List favorites error:", err);
    return res
      .status(500)
      .json({ error: "Unable to load favourites right now." });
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
      return res
        .status(500)
        .json({ error: "Unable to save favourite right now." });
    }

    await cacheService.del(`wardrobe:user:${req.user.id}:favorites`);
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
      return res
        .status(500)
        .json({ error: "Unable to remove favourite right now." });
    }

    await cacheService.del(`wardrobe:user:${req.user.id}:favorites`);
    return res.status(200).json({ itemId });
  } catch (err) {
    console.error("Remove favorite error:", err);
    return res.status(500).json({ error: "Unable to remove favourite." });
  }
}
