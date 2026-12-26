export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const MAX_IMAGE_FILE_SIZE_BYTES = 12 * 1024 * 1024; // 12 MB
export const MAX_BATCH_UPLOAD_COUNT = 15;
const MAX_ORIGINAL_DIMENSION = 1600;
const MAX_THUMBNAIL_DIMENSION = 480;

export interface ProcessedGarmentImages {
  originalBlob: Blob;
  thumbnailBlob: Blob;
  mimeType: string;
  width: number;
  height: number;
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return `"${file.name}" is not a supported format. Please use JPEG, PNG, or WebP.`;
  }
  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return `"${file.name}" is ${mb} MB. Maximum allowed size is 12 MB.`;
  }
  return null;
}

async function loadImageSource(file: Blob): Promise<{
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
      // Fall back to HTMLImageElement if createImageBitmap with options fails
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
      reject(new Error("Could not decode the selected image."));
    };
    img.src = url;
  });
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  preferredMime: string,
  quality: number,
): Promise<{ blob: Blob; mimeType: string }> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve({ blob, mimeType: blob.type || preferredMime });
          return;
        }
        // Fallback to JPEG if WebP encoding is unsupported in the browser
        canvas.toBlob(
          (fallbackBlob) => {
            if (!fallbackBlob) {
              reject(new Error("Failed to process image."));
              return;
            }
            resolve({ blob: fallbackBlob, mimeType: "image/jpeg" });
          },
          "image/jpeg",
          quality,
        );
      },
      preferredMime,
      quality,
    );
  });
}

function renderResized(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  maxDimension: number,
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable.");
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  return { canvas, width, height };
}

/**
 * Processes a garment image in-browser:
 * - Corrects EXIF orientation
 * - Preserves aspect ratio without cropping or stretching
 * - Resizes oversized dimensions
 * - Compresses to WebP (with JPEG fallback) and generates a thumbnail
 */
export async function processGarmentImage(
  file: Blob,
): Promise<ProcessedGarmentImages> {
  const loaded = await loadImageSource(file);
  try {
    const orig = renderResized(
      loaded.source,
      loaded.width,
      loaded.height,
      MAX_ORIGINAL_DIMENSION,
    );
    const thumb = renderResized(
      loaded.source,
      loaded.width,
      loaded.height,
      MAX_THUMBNAIL_DIMENSION,
    );

    const [encodedOrig, encodedThumb] = await Promise.all([
      encodeCanvas(orig.canvas, "image/webp", 0.86),
      encodeCanvas(thumb.canvas, "image/webp", 0.8),
    ]);

    return {
      originalBlob: encodedOrig.blob,
      thumbnailBlob: encodedThumb.blob,
      mimeType: encodedOrig.mimeType,
      width: orig.width,
      height: orig.height,
    };
  } finally {
    loaded.cleanup();
  }
}
