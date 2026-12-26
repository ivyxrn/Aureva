import type { WardrobeGarmentCategory } from "@/data/wardrobeItems";
import { loadImageSource } from "@/lib/imageProcessor";

export type PhotoProcessingMode = "flat-lay" | "worn";

export type ValidationStatus = "approved" | "needs_review" | "rejected";

export interface CutoutQualityReport {
  status: ValidationStatus;
  majorComponentCount: number;
  removedSpeckCount: number;
  fillRatio: number;
  aspectRatio: number;
  edgeClipRatio: number;
  warnings: string[];
  suggestedMode?: "flat-lay" | "worn";
}

export interface GarmentExtractionResult {
  blob: Blob;
  report: CutoutQualityReport;
  effectiveMode: PhotoProcessingMode;
  autoSwitchedFromFlatLay?: boolean;
}

export interface ExtractionProgress {
  stage: string;
  progress: number; // 0 to 100
}

type SegformerSegment = {
  label: string;
  score: number | null;
  mask: {
    width: number;
    height: number;
    data: Uint8Array | Uint8ClampedArray;
    channels?: number;
  };
};

type SegformerPipeline = (
  input: string | Blob,
) => Promise<SegformerSegment[]>;

let cachedSegformerPromise: Promise<SegformerPipeline> | null = null;

const HEAD_EXCLUDE_LABELS = new Set(["Face", "Hair"]);

const BODY_DETECT_LABELS = new Set([
  "Face",
  "Hair",
  "Left-arm",
  "Right-arm",
  "Left-leg",
  "Right-leg",
]);

export function detectComputeDevice(): "webgpu" | "wasm" {
  if (typeof navigator !== "undefined" && "gpu" in navigator) {
    return "webgpu";
  }
  return "wasm";
}

function getSegformerLabelsForCategory(
  category: WardrobeGarmentCategory,
  subcategory?: string,
): Set<string> {
  const sub = (subcategory || "").toLowerCase();
  switch (category) {
    case "tops":
    case "jackets":
      return new Set(["Upper-clothes"]);
    case "bottoms":
      if (sub.includes("skirt")) return new Set(["Skirt"]);
      if (
        sub.includes("pant") ||
        sub.includes("jean") ||
        sub.includes("trouser") ||
        sub.includes("short")
      ) {
        return new Set(["Pants"]);
      }
      return new Set(["Pants", "Skirt"]);
    case "dresses":
      return new Set(["Dress"]);
    case "shoes":
      return new Set(["Left-shoe", "Right-shoe"]);
    case "accessories":
      return new Set(["Bag", "Hat", "Belt", "Scarf", "Sunglasses"]);
    case "other":
    default:
      return new Set(["Upper-clothes", "Dress", "Pants", "Skirt"]);
  }
}

async function getSegformerPipeline(
  onProgress?: (p: ExtractionProgress) => void,
): Promise<SegformerPipeline> {
  if (!cachedSegformerPromise) {
    cachedSegformerPromise = (async () => {
      onProgress?.({
        stage: "Loading clothing segmentation model...",
        progress: 15,
      });
      const { env, pipeline } = await import("@huggingface/transformers");
      env.allowLocalModels = false;
      const pipe = await pipeline(
        "image-segmentation",
        "Xenova/segformer_b2_clothes",
        {
          device: detectComputeDevice(),
          progress_callback: (info: { status?: string; progress?: number }) => {
            if (typeof info?.progress === "number") {
              onProgress?.({
                stage: "Downloading segmentation model...",
                progress: Math.min(65, Math.round(15 + info.progress * 0.5)),
              });
            }
          },
        },
      );
      return pipe as unknown as SegformerPipeline;
    })().catch((err) => {
      cachedSegformerPromise = null;
      throw err;
    });
  }
  return cachedSegformerPromise;
}

function rasterizeMaskToSize(
  mask: SegformerSegment["mask"],
  targetWidth: number,
  targetHeight: number,
): Uint8ClampedArray {
  const step = mask.channels ?? 1;
  if (mask.width === targetWidth && mask.height === targetHeight) {
    const out = new Uint8ClampedArray(targetWidth * targetHeight);
    for (let i = 0; i < out.length; i++) {
      out[i] = mask.data[i * step] ?? 0;
    }
    return out;
  }

  const tmp = document.createElement("canvas");
  tmp.width = mask.width;
  tmp.height = mask.height;
  const tmpCtx = tmp.getContext("2d");
  if (!tmpCtx) return new Uint8ClampedArray(targetWidth * targetHeight);

  const imgData = tmpCtx.createImageData(mask.width, mask.height);
  for (let i = 0; i < mask.width * mask.height; i++) {
    const val = mask.data[i * step] ?? 0;
    imgData.data[i * 4] = 255;
    imgData.data[i * 4 + 1] = 255;
    imgData.data[i * 4 + 2] = 255;
    imgData.data[i * 4 + 3] = val;
  }
  tmpCtx.putImageData(imgData, 0, 0);

  const scaled = document.createElement("canvas");
  scaled.width = targetWidth;
  scaled.height = targetHeight;
  const scaledCtx = scaled.getContext("2d");
  if (!scaledCtx) return new Uint8ClampedArray(targetWidth * targetHeight);

  scaledCtx.drawImage(tmp, 0, 0, targetWidth, targetHeight);
  const scaledData = scaledCtx.getImageData(0, 0, targetWidth, targetHeight).data;
  const out = new Uint8ClampedArray(targetWidth * targetHeight);
  for (let i = 0; i < out.length; i++) {
    out[i] = scaledData[i * 4 + 3] ?? 0;
  }
  return out;
}

function isAspectRatioOutlier(
  category: WardrobeGarmentCategory,
  aspect: number,
): boolean {
  switch (category) {
    case "tops":
    case "jackets":
      return aspect < 0.45 || aspect > 2.0;
    case "bottoms":
      return aspect < 0.28 || aspect > 1.4;
    case "shoes":
      return aspect < 0.8 || aspect > 3.5;
    case "dresses":
      return aspect < 0.2 || aspect > 1.2;
    default:
      return false;
  }
}

/**
 * Post-extraction RGBA alpha mask validation & tiny-speck cleanup:
 * - Downsamples to max 256px for fast Connected Components Analysis (CCA)
 * - Removes tiny stray specks (< 2% of foreground area) from the full-res cutout
 * - Computes bounding-box fillRatio, edge clipping, and category aspect ratio
 * - Returns 3-state status: approved | needs_review | rejected
 */
export async function validateAndCleanCutout(
  cutoutBlob: Blob,
  category: WardrobeGarmentCategory,
): Promise<{ cleanedBlob: Blob; report: CutoutQualityReport; skinRatio: number }> {
  const loaded = await loadImageSource(cutoutBlob);
  try {
    const analysisMax = 256;
    const scale = Math.min(
      1,
      analysisMax / Math.max(loaded.width, loaded.height),
    );
    const aw = Math.max(8, Math.round(loaded.width * scale));
    const ah = Math.max(8, Math.round(loaded.height * scale));

    const aCanvas = document.createElement("canvas");
    aCanvas.width = aw;
    aCanvas.height = ah;
    const aCtx = aCanvas.getContext("2d", { willReadFrequently: true });
    if (!aCtx) {
      throw new Error("Canvas 2D context is unavailable.");
    }
    aCtx.drawImage(loaded.source, 0, 0, aw, ah);
    const aData = aCtx.getImageData(0, 0, aw, ah).data;

    const totalAnalysisPixels = aw * ah;
    const opaqueMask = new Uint8Array(totalAnalysisPixels);
    let initialOpaqueCount = 0;
    let skinPixels = 0;

    for (let i = 0; i < totalAnalysisPixels; i++) {
      const idx = i * 4;
      const alpha = aData[idx + 3] ?? 0;
      if (alpha > 20) {
        opaqueMask[i] = 1;
        initialOpaqueCount += 1;

        const r = aData[idx] ?? 0;
        const g = aData[idx + 1] ?? 0;
        const b = aData[idx + 2] ?? 0;
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        if (cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173) {
          skinPixels += 1;
        }
      }
    }

    const skinRatio =
      initialOpaqueCount > 0 ? skinPixels / initialOpaqueCount : 0;

    if (initialOpaqueCount < totalAnalysisPixels * 0.015) {
      return {
        cleanedBlob: cutoutBlob,
        skinRatio,
        report: {
          status: "rejected",
          majorComponentCount: 0,
          removedSpeckCount: 0,
          fillRatio: 0,
          aspectRatio: 0,
          edgeClipRatio: 0,
          warnings: [
            "No garment was detected in the cutout. Please try a clearer photo.",
          ],
        },
      };
    }

    // 4-connectivity flood-fill for Connected Components Analysis (CCA)
    const visited = new Uint8Array(totalAnalysisPixels);
    const components: number[][] = [];
    const queue = new Int32Array(totalAnalysisPixels);

    for (let i = 0; i < totalAnalysisPixels; i++) {
      if (opaqueMask[i] === 0 || visited[i] === 1) continue;
      let head = 0;
      let tail = 0;
      queue[tail++] = i;
      visited[i] = 1;
      const pixels: number[] = [];

      while (head < tail) {
        const curr = queue[head++]!;
        pixels.push(curr);
        const cx = curr % aw;
        const cy = (curr - cx) / aw;

        if (cx > 0) {
          const left = curr - 1;
          if (opaqueMask[left] === 1 && visited[left] === 0) {
            visited[left] = 1;
            queue[tail++] = left;
          }
        }
        if (cx < aw - 1) {
          const right = curr + 1;
          if (opaqueMask[right] === 1 && visited[right] === 0) {
            visited[right] = 1;
            queue[tail++] = right;
          }
        }
        if (cy > 0) {
          const up = curr - aw;
          if (opaqueMask[up] === 1 && visited[up] === 0) {
            visited[up] = 1;
            queue[tail++] = up;
          }
        }
        if (cy < ah - 1) {
          const down = curr + aw;
          if (opaqueMask[down] === 1 && visited[down] === 0) {
            visited[down] = 1;
            queue[tail++] = down;
          }
        }
      }

      components.push(pixels);
    }

    components.sort((a, b) => b.length - a.length);
    const majorThreshold = initialOpaqueCount * 0.02;
    const majorComponents = components.filter((c) => c.length >= majorThreshold);
    const speckComponents = components.filter((c) => c.length < majorThreshold);

    const majorComponentCount = majorComponents.length;
    const removedSpeckCount =
      majorComponentCount > 0 ? speckComponents.length : 0;

    // Zero out speck pixels on analysis mask so geometry reflects cleaned garment
    const cleanedMask = new Uint8Array(opaqueMask);
    if (removedSpeckCount > 0) {
      for (const speck of speckComponents) {
        for (const pIdx of speck) {
          cleanedMask[pIdx] = 0;
        }
      }
    }

    // Compute tight bounding box, fillRatio, and edge clipping on cleaned mask
    let minX = aw;
    let minY = ah;
    let maxX = -1;
    let maxY = -1;
    let remainingOpaque = 0;
    let edgeTouchCount = 0;

    for (let i = 0; i < totalAnalysisPixels; i++) {
      if (cleanedMask[i] === 0) continue;
      remainingOpaque += 1;
      const x = i % aw;
      const y = (i - x) / aw;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x === 0 || x === aw - 1 || y === 0 || y === ah - 1) {
        edgeTouchCount += 1;
      }
    }

    if (remainingOpaque === 0 || maxX < minX || maxY < minY) {
      return {
        cleanedBlob: cutoutBlob,
        skinRatio,
        report: {
          status: "rejected",
          majorComponentCount: 0,
          removedSpeckCount,
          fillRatio: 0,
          aspectRatio: 0,
          edgeClipRatio: 0,
          warnings: ["No garment was detected in the cutout."],
        },
      };
    }

    const bboxWidth = maxX - minX + 1;
    const bboxHeight = maxY - minY + 1;
    const fillRatio = remainingOpaque / (bboxWidth * bboxHeight);
    const aspectRatio = bboxWidth / bboxHeight;
    const perimeter = 2 * (bboxWidth + bboxHeight);
    const edgeClipRatio = perimeter > 0 ? edgeTouchCount / perimeter : 0;

    const warnings: string[] = [];

    if (majorComponentCount >= 2) {
      warnings.push(
        "Multiple disconnected parts detected (e.g., head or background clutter).",
      );
    }
    if (fillRatio < 0.32) {
      warnings.push(
        "Cutout looks too sparse or hollow—try Worn / Selfie mode or a clearer photo.",
      );
    } else if (fillRatio > 0.92) {
      warnings.push("Background may not have been removed cleanly.");
    }
    if (edgeClipRatio > 0.15) {
      warnings.push("Garment appears cut off at the frame edge.");
    }
    if (isAspectRatioOutlier(category, aspectRatio)) {
      warnings.push(
        "Garment proportions look unusual for the selected category.",
      );
    }

    // Apply tiny-speck cleanup onto the full-resolution cutout if specks were found
    let cleanedBlob = cutoutBlob;
    if (removedSpeckCount > 0) {
      const fullCanvas = document.createElement("canvas");
      fullCanvas.width = loaded.width;
      fullCanvas.height = loaded.height;
      const fullCtx = fullCanvas.getContext("2d", { willReadFrequently: true });
      if (fullCtx) {
        fullCtx.drawImage(loaded.source, 0, 0, loaded.width, loaded.height);
        const fullImg = fullCtx.getImageData(
          0,
          0,
          loaded.width,
          loaded.height,
        );
        const fullData = fullImg.data;
        const sx = aw / loaded.width;
        const sy = ah / loaded.height;

        for (let y = 0; y < loaded.height; y++) {
          const ay = Math.min(ah - 1, Math.floor(y * sy));
          for (let x = 0; x < loaded.width; x++) {
            const ax = Math.min(aw - 1, Math.floor(x * sx));
            if (cleanedMask[ay * aw + ax] === 0) {
              fullData[(y * loaded.width + x) * 4 + 3] = 0;
            }
          }
        }
        fullCtx.putImageData(fullImg, 0, 0);
        const reencoded = await new Promise<Blob | null>((resolve) => {
          fullCanvas.toBlob((b) => resolve(b), "image/png", 0.95);
        });
        if (reencoded) cleanedBlob = reencoded;
      }
    }

    const status: ValidationStatus =
      warnings.length > 0 ? "needs_review" : "approved";

    return {
      cleanedBlob,
      skinRatio,
      report: {
        status,
        majorComponentCount,
        removedSpeckCount,
        fillRatio,
        aspectRatio,
        edgeClipRatio,
        warnings,
      },
    };
  } finally {
    loaded.cleanup();
  }
}

/**
 * Checks whether SegFormer detects significant human/worn artifacts (> 3% of foreground)
 * in an image uploaded under Flat-lay mode.
 */
async function detectWornPersonArtifacts(
  preResizedBlob: Blob,
  onProgress?: (p: ExtractionProgress) => void,
): Promise<boolean> {
  const pipe = await getSegformerPipeline(onProgress);
  const imageUrl = URL.createObjectURL(preResizedBlob);
  try {
    const segments = await pipe(imageUrl);
    let bodyPixels = 0;
    let totalFgPixels = 0;

    for (const seg of segments) {
      if (seg.label === "Background" || !seg.mask?.data) continue;
      const step = seg.mask.channels ?? 1;
      let count = 0;
      for (let i = 0; i < seg.mask.width * seg.mask.height; i++) {
        if ((seg.mask.data[i * step] ?? 0) > 127) count += 1;
      }
      totalFgPixels += count;
      if (BODY_DETECT_LABELS.has(seg.label)) {
        bodyPixels += count;
      }
    }

    return totalFgPixels > 0 && bodyPixels / totalFgPixels > 0.03;
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

/**
 * Branch B: Worn clothing / selfie segmentation via Xenova/segformer_b2_clothes.
 * Isolates only the selected garment category pixels, subtracts face/hair/neck/limbs,
 * and rejects face-only photos with no clear garment.
 */
async function extractWornGarment(
  preResizedBlob: Blob,
  category: WardrobeGarmentCategory,
  subcategory?: string,
  onProgress?: (p: ExtractionProgress) => void,
): Promise<{ blob: Blob; report: CutoutQualityReport }> {
  const pipe = await getSegformerPipeline(onProgress);
  onProgress?.({ stage: "Segmenting garment from photo...", progress: 72 });

  const imageUrl = URL.createObjectURL(preResizedBlob);
  try {
    const segments = await pipe(imageUrl);
    const targetLabels = getSegformerLabelsForCategory(category, subcategory);
    const matched = segments.filter((seg) => targetLabels.has(seg.label));

    if (matched.length === 0) {
      throw new Error(
        `No ${category} garment was detected in this photo. Only photos showing garments are accepted.`,
      );
    }

    onProgress?.({ stage: "Removing face, neck & background...", progress: 88 });
    const loaded = await loadImageSource(preResizedBlob);
    try {
      const width = loaded.width;
      const height = loaded.height;
      const totalPixels = width * height;

      const garmentAlpha = new Uint8ClampedArray(totalPixels);
      for (const seg of matched) {
        if (!seg.mask?.data) continue;
        const m = rasterizeMaskToSize(seg.mask, width, height);
        for (let i = 0; i < totalPixels; i++) {
          if (m[i]! > garmentAlpha[i]!) garmentAlpha[i] = m[i]!;
        }
      }

      // Only subtract Face & Hair so sleeves/cuffs are never eaten into by arm labels
      const headAlpha = new Uint8ClampedArray(totalPixels);
      let faceOrHairPixels = 0;
      let maxHeadY = 0;
      for (const seg of segments) {
        if (!HEAD_EXCLUDE_LABELS.has(seg.label) || !seg.mask?.data) continue;
        const m = rasterizeMaskToSize(seg.mask, width, height);
        for (let i = 0; i < totalPixels; i++) {
          const v = m[i]!;
          if (v > headAlpha[i]!) headAlpha[i] = v;
          if (v > 127) {
            faceOrHairPixels += 1;
            const y = Math.floor(i / width);
            if (y > maxHeadY) maxHeadY = y;
          }
        }
      }

      const srcCanvas = document.createElement("canvas");
      srcCanvas.width = width;
      srcCanvas.height = height;
      const srcCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
      if (!srcCtx) {
        throw new Error("Canvas 2D context is unavailable.");
      }
      srcCtx.drawImage(loaded.source, 0, 0, width, height);
      const srcPixels = srcCtx.getImageData(0, 0, width, height).data;

      // Neck skin only sits just below the detected head/face region
      const neckBandBottomY =
        faceOrHairPixels > 0 ? Math.min(height, maxHeadY + Math.round(height * 0.12)) : 0;

      const finalAlpha = new Uint8ClampedArray(totalPixels);
      let foregroundPixels = 0;
      for (let i = 0; i < totalPixels; i++) {
        let a = Math.max(0, garmentAlpha[i]! - headAlpha[i]!);
        if (a < 95) {
          a = 0;
        } else if (neckBandBottomY > 0 && Math.floor(i / width) <= neckBandBottomY) {
          const idx = i * 4;
          const r = srcPixels[idx] ?? 0;
          const g = srcPixels[idx + 1] ?? 0;
          const b = srcPixels[idx + 2] ?? 0;
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
          const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
          // Exclude exposed neck skin near the head without touching dark fabric
          if (lum > 45 && cb >= 82 && cb <= 124 && cr >= 136 && cr <= 172) {
            a = 0;
          }
        }
        finalAlpha[i] = a;
        if (a > 0) foregroundPixels += 1;
      }

      const garmentRatio = foregroundPixels / totalPixels;
      const headRatio = faceOrHairPixels / totalPixels;
      if (garmentRatio < 0.03 || (headRatio > 0.06 && garmentRatio < 0.05)) {
        throw new Error(
          `No clear ${category} garment was detected. Only photos showing garments are accepted.`,
        );
      }

      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = width;
      maskCanvas.height = height;
      const maskCtx = maskCanvas.getContext("2d");
      if (!maskCtx) {
        throw new Error("Canvas 2D context is unavailable.");
      }

      const maskImg = maskCtx.createImageData(width, height);
      for (let i = 0; i < totalPixels; i++) {
        maskImg.data[i * 4] = 255;
        maskImg.data[i * 4 + 1] = 255;
        maskImg.data[i * 4 + 2] = 255;
        maskImg.data[i * 4 + 3] = finalAlpha[i]!;
      }
      maskCtx.putImageData(maskImg, 0, 0);

      const outCanvas = document.createElement("canvas");
      outCanvas.width = width;
      outCanvas.height = height;
      const outCtx = outCanvas.getContext("2d");
      if (!outCtx) {
        throw new Error("Canvas 2D context is unavailable.");
      }

      outCtx.drawImage(loaded.source, 0, 0, width, height);
      outCtx.globalCompositeOperation = "destination-in";
      outCtx.drawImage(maskCanvas, 0, 0, width, height);
      outCtx.globalCompositeOperation = "source-over";

      const rawBlob = await new Promise<Blob>((resolve, reject) => {
        outCanvas.toBlob(
          (b) => {
            if (b) resolve(b);
            else reject(new Error("Failed to encode segmented garment."));
          },
          "image/png",
          0.95,
        );
      });

      onProgress?.({ stage: "Validating garment cutout...", progress: 96 });
      const { cleanedBlob, report } = await validateAndCleanCutout(
        rawBlob,
        category,
      );

      onProgress?.({ stage: "Segmentation complete", progress: 100 });
      return { blob: cleanedBlob, report };
    } finally {
      loaded.cleanup();
    }
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

/**
 * Branch A: Flat-lay / hanger / catalog background removal via @imgly/background-removal.
 * Runs post-extraction CCA, fill-ratio, edge-clipping, and aspect-ratio checks.
 * If worn-person artifacts are detected under Flat-lay mode, automatically re-extracts
 * via Branch B (Worn / Selfie) and flags/annotates the result.
 */
async function extractFlatLayGarment(
  preResizedBlob: Blob,
  category: WardrobeGarmentCategory,
  subcategory?: string,
  onProgress?: (p: ExtractionProgress) => void,
): Promise<GarmentExtractionResult> {
  onProgress?.({ stage: "Loading background removal engine...", progress: 15 });
  const { removeBackground } = await import("@imgly/background-removal");

  const resultBlob = await removeBackground(preResizedBlob, {
    output: {
      format: "image/png",
      quality: 0.92,
    },
    progress: (key: string, current: number, total: number) => {
      if (total > 0) {
        const pct = Math.min(
          85,
          Math.max(20, Math.round((current / total) * 65) + 20),
        );
        const label = key.includes("fetch")
          ? "Loading background removal model..."
          : "Removing background...";
        onProgress?.({ stage: label, progress: pct });
      }
    },
  });

  onProgress?.({ stage: "Validating cutout quality...", progress: 90 });
  const { cleanedBlob, report, skinRatio } = await validateAndCleanCutout(
    resultBlob,
    category,
  );

  if (report.status === "rejected") {
    return {
      blob: cleanedBlob,
      report,
      effectiveMode: "flat-lay",
    };
  }

  // If skin/person artifacts or suspicious multi-part / sparse cutout in flat-lay mode,
  // check with SegFormer and auto-switch to Worn mode if a person is detected.
  if (skinRatio > 0.04 || report.status === "needs_review") {
    onProgress?.({ stage: "Checking for worn-person artifacts...", progress: 93 });
    const hasWornPerson = await detectWornPersonArtifacts(
      preResizedBlob,
      onProgress,
    );

    if (hasWornPerson) {
      onProgress?.({
        stage: "Worn photo detected — re-extracting garment...",
        progress: 95,
      });
      const wornResult = await extractWornGarment(
        preResizedBlob,
        category,
        subcategory,
        onProgress,
      );
      return {
        blob: wornResult.blob,
        report: {
          ...wornResult.report,
          suggestedMode: "worn",
        },
        effectiveMode: "worn",
        autoSwitchedFromFlatLay: true,
      };
    }
  }

  onProgress?.({ stage: "Background removed", progress: 100 });
  return {
    blob: cleanedBlob,
    report,
    effectiveMode: "flat-lay",
  };
}

export async function extractGarmentCutout(params: {
  preResizedBlob: Blob;
  mode: PhotoProcessingMode;
  category: WardrobeGarmentCategory;
  subcategory?: string;
  onProgress?: (p: ExtractionProgress) => void;
}): Promise<GarmentExtractionResult> {
  const { preResizedBlob, mode, category, subcategory, onProgress } = params;
  if (mode === "worn") {
    const worn = await extractWornGarment(
      preResizedBlob,
      category,
      subcategory,
      onProgress,
    );
    return {
      blob: worn.blob,
      report: worn.report,
      effectiveMode: "worn",
    };
  }
  return extractFlatLayGarment(preResizedBlob, category, subcategory, onProgress);
}
