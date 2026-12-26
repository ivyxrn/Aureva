import sharp from "sharp";
import {
  CANVAS_PADDING_RATIO,
  getCanvasDimensionsForCategory,
  STANDARD_WEBP_ALPHA_QUALITY,
  STANDARD_WEBP_QUALITY,
  THUMBNAIL_MAX_DIMENSION,
  THUMBNAIL_WEBP_QUALITY,
} from "../config/canvasConfig.js";

function hasValidMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return true;
  }
  return false;
}

/**
 * Validates magic-byte signature and verifies Sharp can decode valid pixel dimensions.
 */
export async function validateImageSignature(buffer) {
  if (!hasValidMagicBytes(buffer)) {
    throw new Error("Unsupported or corrupted image file signature.");
  }

  const meta = await sharp(buffer).metadata();
  if (!meta.width || !meta.height || meta.width < 32 || meta.height < 32) {
    throw new Error("Image dimensions are invalid or too small.");
  }
  return meta;
}

/**
 * Trims excess transparent margins, places the garment centered inside
 * a category-specific transparent canvas (fit: contain, preserving aspect ratio),
 * and encodes both standardised original.webp and thumbnail.webp.
 */
export async function standardizeGarmentImage(buffer, category) {
  const canvasDims = getCanvasDimensionsForCategory(category);
  const innerWidth = Math.max(
    64,
    Math.round(canvasDims.width * (1 - CANVAS_PADDING_RATIO * 2)),
  );
  const innerHeight = Math.max(
    64,
    Math.round(canvasDims.height * (1 - CANVAS_PADDING_RATIO * 2)),
  );

  let workingBuffer = await sharp(buffer).rotate().ensureAlpha().png().toBuffer();

  // Attempt automatic transparent-margin trim with gentle threshold so edges are never clipped
  try {
    const trimmed = await sharp(workingBuffer)
      .trim({ threshold: 2 })
      .png()
      .toBuffer({ resolveWithObject: true });

    if (
      trimmed.info &&
      trimmed.info.width >= 16 &&
      trimmed.info.height >= 16
    ) {
      workingBuffer = trimmed.data;
    }
  } catch {
    // Keep untrimmed workingBuffer if trim fails (e.g. completely transparent or solid)
  }

  const fittedBuffer = await sharp(workingBuffer)
    .resize(innerWidth, innerHeight, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      withoutEnlargement: false,
    })
    .png()
    .toBuffer();

  const standardizedPng = await sharp({
    create: {
      width: canvasDims.width,
      height: canvasDims.height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: fittedBuffer, gravity: "centre" }])
    .png()
    .toBuffer();

  const originalWebp = await sharp(standardizedPng)
    .webp({
      quality: STANDARD_WEBP_QUALITY,
      alphaQuality: STANDARD_WEBP_ALPHA_QUALITY,
    })
    .toBuffer();

  const thumbnailWebp = await sharp(standardizedPng)
    .resize(THUMBNAIL_MAX_DIMENSION, THUMBNAIL_MAX_DIMENSION, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({
      quality: THUMBNAIL_WEBP_QUALITY,
      alphaQuality: 90,
    })
    .toBuffer();

  return {
    originalWebp,
    thumbnailWebp,
    width: canvasDims.width,
    height: canvasDims.height,
    mimeType: "image/webp",
  };
}
