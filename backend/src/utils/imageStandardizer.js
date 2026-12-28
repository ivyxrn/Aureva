import sharp from "sharp";
import {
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
 * Computes a compact square crop region around Gemini's [ymin, xmin, ymax, xmax] (0..1000)
 * garment bounding box with a gentle 5% margin so edges are never clipped hard.
 */
export function computeSquareCropRegion(width, height, garmentBox) {
  if (!Array.isArray(garmentBox) || garmentBox.length !== 4) {
    return { left: 0, top: 0, cropWidth: width, cropHeight: height };
  }

  const [ymin, xmin, ymax, xmax] = garmentBox;
  const boxLeft = (xmin / 1000) * width;
  const boxTop = (ymin / 1000) * height;
  const boxW = ((xmax - xmin) / 1000) * width;
  const boxH = ((ymax - ymin) / 1000) * height;

  const centerX = boxLeft + boxW / 2;
  const centerY = boxTop + boxH / 2;
  // True compact 1:1 square capped at min(width, height) so tall portrait clutter (e.g. feet) is excluded
  const side = Math.min(
    Math.min(width, height),
    Math.round(Math.max(boxW, boxH) * 1.06),
  );
  const half = side / 2;

  let left = Math.round(centerX - half);
  let top = Math.round(centerY - half);
  let right = Math.round(centerX + half);
  let bottom = Math.round(centerY + half);

  // Shift inside image bounds while preserving square size where possible
  if (left < 0) {
    right = Math.min(width, right - left);
    left = 0;
  }
  if (top < 0) {
    bottom = Math.min(height, bottom - top);
    top = 0;
  }
  if (right > width) {
    left = Math.max(0, left - (right - width));
    right = width;
  }
  if (bottom > height) {
    top = Math.max(0, top - (bottom - height));
    bottom = height;
  }

  const cropWidth = right - left;
  const cropHeight = bottom - top;
  if (cropWidth < 48 || cropHeight < 48) {
    return { left: 0, top: 0, cropWidth: width, cropHeight: height };
  }

  return { left, top, cropWidth, cropHeight };
}

/**
 * Crops an image buffer into a compact square around Gemini's garment bounding box.
 */
export async function cropToGarmentBox(buffer, garmentBox) {
  const oriented = await sharp(buffer)
    .rotate()
    .png()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = oriented.info;
  const region = computeSquareCropRegion(width, height, garmentBox);

  if (
    region.left === 0 &&
    region.top === 0 &&
    region.cropWidth === width &&
    region.cropHeight === height
  ) {
    return { buffer: oriented.data, region, origWidth: width, origHeight: height };
  }

  const cropped = await sharp(oriented.data)
    .extract({
      left: region.left,
      top: region.top,
      width: region.cropWidth,
      height: region.cropHeight,
    })
    .png()
    .toBuffer();

  return { buffer: cropped, region, origWidth: width, origHeight: height };
}

/**
 * Standardises the square garment image (with blurred background) into a
 * uniform 512x512 WebP and 320x320 thumbnail WebP.
 */
export async function standardizeGarmentImage(buffer, category) {
  const canvasDims = getCanvasDimensionsForCategory(category);

  const standardizedPng = await sharp(buffer)
    .rotate()
    .resize(canvasDims.width, canvasDims.height, {
      fit: "cover",
      position: "centre",
    })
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
