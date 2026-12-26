export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_IMAGE_FILE_SIZE_BYTES = 12 * 1024 * 1024; // 12 MB
export const MAX_BATCH_UPLOAD_COUNT = 15;
const MIN_IMAGE_DIMENSION = 160;
const PRE_RESIZE_MAX_DIMENSION = 1024;

export interface ImageValidationResult {
  valid: boolean;
  blockingError: string | null;
  warnings: string[];
  width: number;
  height: number;
  detectedMime: string | null;
}

export interface PreResizedImageResult {
  preResizedBlob: Blob;
  width: number;
  height: number;
}

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/**
 * Inspects file magic bytes so validation never trusts file extensions or MIME headers alone.
 */
export async function detectImageMimeFromBytes(
  blob: Blob,
): Promise<string | null> {
  if (blob.size < 12) return null;
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());

  // JPEG: FF D8 FF
  if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47 &&
    header[4] === 0x0d &&
    header[5] === 0x0a &&
    header[6] === 0x1a &&
    header[7] === 0x0a
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    header[0] === 0x52 &&
    header[1] === 0x49 &&
    header[2] === 0x46 &&
    header[3] === 0x46 &&
    header[8] === 0x57 &&
    header[9] === 0x45 &&
    header[10] === 0x42 &&
    header[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return `"${file.name}" is not a supported format. Please use JPEG, PNG, or WebP.`;
  }
  if (file.size === 0) {
    return `"${file.name}" appears to be empty.`;
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `"${file.name}" is ${mb} MB. Maximum allowed size is 12 MB.`;
  }
  return null;
}

export async function loadImageSource(file: Blob): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("We couldn't read this image. Please select another photo."));
    };
    img.src = url;
  });
}

function analyzeImageQuality(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
): { blockingError: string | null; warnings: string[] } {
  const analysisMax = 256;
  const scale = Math.min(1, analysisMax / Math.max(srcWidth, srcHeight));
  const w = Math.max(8, Math.round(srcWidth * scale));
  const h = Math.max(8, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { blockingError: null, warnings: [] };

  ctx.drawImage(source, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const totalPixels = w * h;
  const gray = new Float32Array(totalPixels);

  let sumLum = 0;
  let sumSqLum = 0;
  let opaqueCount = 0;

  for (let i = 0; i < totalPixels; i++) {
    const idx = i * 4;
    const a = data[idx + 3] ?? 255;
    if (a > 10) opaqueCount += 1;
    const lum =
      0.299 * (data[idx] ?? 0) +
      0.587 * (data[idx + 1] ?? 0) +
      0.114 * (data[idx + 2] ?? 0);
    gray[i] = lum;
    sumLum += lum;
    sumSqLum += lum * lum;
  }

  if (opaqueCount < totalPixels * 0.02) {
    return {
      blockingError: "We couldn't read valid pixel data from this image.",
      warnings: [],
    };
  }

  const meanLum = sumLum / totalPixels;
  const lumVariance = Math.max(0, sumSqLum / totalPixels - meanLum * meanLum);

  // Reject severely dark or blank/uniform frames before model inference
  if (lumVariance < 12) {
    return {
      blockingError: "This image appears blank or unreadable. Please select another photo.",
      warnings: [],
    };
  }

  if (meanLum < 45) {
    return {
      blockingError: "This photo is too dark to detect a garment. Please retake it in better lighting.",
      warnings: [],
    };
  }

  const warnings: string[] = [];

  if (meanLum < 65) {
    warnings.push("Lighting is a bit dim. Brighter lighting will give a cleaner cutout.");
  } else if (meanLum > 235) {
    warnings.push("The image looks overexposed. Try softer lighting.");
  }

  // Laplacian variance for blur estimation
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const c = y * w + x;
      const lap =
        gray[c - w]! +
        gray[c + w]! +
        gray[c - 1]! +
        gray[c + 1]! -
        4 * gray[c]!;
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount += 1;
    }
  }
  if (lapCount > 0) {
    const lapMean = lapSum / lapCount;
    const lapVar = lapSqSum / lapCount - lapMean * lapMean;
    if (lapVar < 28) {
      return {
        blockingError: "This photo is too blurry to detect garment details. Please retake it.",
        warnings: [],
      };
    }
    if (lapVar < 52) {
      warnings.push("This photo appears slightly blurry. A sharper photo will improve extraction.");
    }
  }

  // Lightweight framing check: compare center luminance vs border edge variance
  let borderEdgeDiff = 0;
  let borderSamples = 0;
  for (let x = 1; x < w - 1; x++) {
    borderEdgeDiff += Math.abs(gray[x]! - gray[x - 1]!);
    borderEdgeDiff += Math.abs(gray[(h - 1) * w + x]! - gray[(h - 1) * w + x - 1]!);
    borderSamples += 2;
  }
  if (borderSamples > 0 && borderEdgeDiff / borderSamples > 24) {
    warnings.push("Make sure the entire garment is visible inside the frame.");
  }

  return { blockingError: null, warnings };
}

/**
 * Full pre-inference validation: magic bytes, extension consistency,
 * decoding check, minimum resolution, and lightweight quality heuristics.
 */
export async function validateImageForProcessing(
  blob: Blob,
  fileName?: string,
): Promise<ImageValidationResult> {
  if (blob.size === 0) {
    return {
      valid: false,
      blockingError: "This file is empty. Please choose another photograph.",
      warnings: [],
      width: 0,
      height: 0,
      detectedMime: null,
    };
  }

  if (blob.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    const mb = (blob.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      blockingError: `File is ${mb} MB. Maximum allowed size is 12 MB.`,
      warnings: [],
      width: 0,
      height: 0,
      detectedMime: null,
    };
  }

  const detectedMime = await detectImageMimeFromBytes(blob);
  if (!detectedMime || !ALLOWED_IMAGE_MIME_TYPES.has(detectedMime)) {
    return {
      valid: false,
      blockingError:
        "Unsupported or corrupted image file. Please use a valid JPEG, PNG, or WebP photograph.",
      warnings: [],
      width: 0,
      height: 0,
      detectedMime,
    };
  }

  const warnings: string[] = [];
  if (fileName) {
    const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
    const expectedMime = EXTENSION_MIME_MAP[ext];
    if (expectedMime && expectedMime !== detectedMime) {
      warnings.push(
        `File extension (.${ext}) doesn't match actual image format (${detectedMime.replace("image/", "").toUpperCase()}).`,
      );
    }
  }

  let loaded: Awaited<ReturnType<typeof loadImageSource>> | null = null;
  try {
    loaded = await loadImageSource(blob);
    if (
      loaded.width < MIN_IMAGE_DIMENSION ||
      loaded.height < MIN_IMAGE_DIMENSION
    ) {
      return {
        valid: false,
        blockingError:
          "This image resolution is too low. Please use a clearer photograph (at least 160x160px).",
        warnings: [],
        width: loaded.width,
        height: loaded.height,
        detectedMime,
      };
    }

    const quality = analyzeImageQuality(
      loaded.source,
      loaded.width,
      loaded.height,
    );
    if (quality.blockingError) {
      return {
        valid: false,
        blockingError: quality.blockingError,
        warnings: [],
        width: loaded.width,
        height: loaded.height,
        detectedMime,
      };
    }

    return {
      valid: true,
      blockingError: null,
      warnings: [...warnings, ...quality.warnings],
      width: loaded.width,
      height: loaded.height,
      detectedMime,
    };
  } catch (err) {
    return {
      valid: false,
      blockingError:
        err instanceof Error
          ? err.message
          : "We couldn't read this image. Please select another photo.",
      warnings: [],
      width: 0,
      height: 0,
      detectedMime,
    };
  } finally {
    loaded?.cleanup();
  }
}

/**
 * Corrects EXIF orientation and pre-resizes oversized images to ~1024px
 * longest side before model inference, preserving aspect ratio without upscaling.
 */
export async function preResizeForProcessing(
  blob: Blob,
): Promise<PreResizedImageResult> {
  const loaded = await loadImageSource(blob);
  try {
    const scale = Math.min(
      1,
      PRE_RESIZE_MAX_DIMENSION / Math.max(loaded.width, loaded.height),
    );
    const width = Math.max(1, Math.round(loaded.width * scale));
    const height = Math.max(1, Math.round(loaded.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context is unavailable.");
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(loaded.source, 0, 0, width, height);

    const preResizedBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (out) => {
          if (out) resolve(out);
          else reject(new Error("Failed to pre-resize image."));
        },
        "image/png",
        0.95,
      );
    });

    return { preResizedBlob, width, height };
  } finally {
    loaded.cleanup();
  }
}
