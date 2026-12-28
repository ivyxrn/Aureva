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
  symmetryScore: number;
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
type ImglyModule = typeof import("@imgly/background-removal");
let cachedImglyPromise: Promise<ImglyModule> | null = null;

function getImglyBaseConfig() {
  return {
    model: "isnet_fp16" as const,
    device: "cpu" as const,
    proxyToWorker: false,
    output: {
      format: "image/png" as const,
      quality: 0.95,
    },
  };
}

/**
 * Lazily loads and pre-warms @imgly/background-removal once per session so
 * subsequent extractions reuse the cached ONNX/WASM engine without re-fetching.
 */
export function warmupBackgroundRemoval(): Promise<ImglyModule> {
  if (!cachedImglyPromise) {
    cachedImglyPromise = (async () => {
      const mod = await import("@imgly/background-removal");
      await mod.preload(getImglyBaseConfig());
      return mod;
    })().catch((err) => {
      cachedImglyPromise = null;
      throw err;
    });
  }
  return cachedImglyPromise;
}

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

export async function validateAndCleanCutout(
  cutoutBlob: Blob,
  _category: WardrobeGarmentCategory,
): Promise<{ cleanedBlob: Blob; report: CutoutQualityReport; skinRatio: number }> {
  void _category;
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

    if (initialOpaqueCount < totalAnalysisPixels * 0.16) {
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
          symmetryScore: 0,
          warnings: [
            "The garment must fill most of the photo. Please move closer or crop tightly around the garment.",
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
    const majorThreshold = initialOpaqueCount * 0.05;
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
          symmetryScore: 0,
          warnings: ["No garment was detected in the cutout."],
        },
      };
    }

    const bboxWidth = maxX - minX + 1;
    const bboxHeight = maxY - minY + 1;
    const fillRatio = remainingOpaque / (bboxWidth * bboxHeight);
    const bboxCoverage = (bboxWidth * bboxHeight) / totalAnalysisPixels;
    const aspectRatio = bboxWidth / bboxHeight;
    const perimeter = 2 * (bboxWidth + bboxHeight);
    const edgeClipRatio = perimeter > 0 ? edgeTouchCount / perimeter : 0;

    // Horizontal mirror symmetry IoU within the trimmed bounding box (<0.5ms, 0 tokens)
    let symIntersect = 0;
    let symUnion = 0;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const mx = maxX - (x - minX);
        const a = cleanedMask[y * aw + x] === 1;
        const b = cleanedMask[y * aw + mx] === 1;
        if (a || b) symUnion += 1;
        if (a && b) symIntersect += 1;
      }
    }
    const symmetryScore = symUnion > 0 ? symIntersect / symUnion : 1;
    const largestComponentRatio =
      majorComponents[0] && remainingOpaque > 0
        ? majorComponents[0].length / remainingOpaque
        : 0;

    // Require garment to dominate the square frame and not be tiny/fragmented
    if (
      fillRatio < 0.30 ||
      fillRatio > 0.96 ||
      bboxCoverage < 0.35 ||
      remainingOpaque < totalAnalysisPixels * 0.16
    ) {
      const reason =
        fillRatio > 0.96
          ? "Background could not be separated. Please try a clearer photo."
          : "The garment is too small or incomplete in the frame. Please ensure the garment fills most of the photo.";
      return {
        cleanedBlob: cutoutBlob,
        skinRatio,
        report: {
          status: "rejected",
          majorComponentCount,
          removedSpeckCount,
          fillRatio,
          aspectRatio,
          edgeClipRatio,
          symmetryScore,
          warnings: [reason],
        },
      };
    }

    const warnings: string[] = [];

    if (majorComponentCount >= 2 && largestComponentRatio < 0.65) {
      warnings.push(
        "Multiple parts detected—check the preview before saving.",
      );
    }

    // Clean speck islands + fill enclosed interior holes + solidify garment alpha
    // so white/light garments don't turn semi-transparent against light backgrounds
    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = loaded.width;
    fullCanvas.height = loaded.height;
    const fullCtx = fullCanvas.getContext("2d", { willReadFrequently: true });
    let cleanedBlob = cutoutBlob;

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

      // Flood-fill exterior background from the 4 borders on the analysis mask
      // to detect enclosed interior holes inside the garment
      const exteriorBg = new Uint8Array(totalAnalysisPixels);
      const bgQueue = new Int32Array(totalAnalysisPixels);
      let bgHead = 0;
      let bgTail = 0;

      const trySeedBg = (idx: number) => {
        if (cleanedMask[idx] === 0 && exteriorBg[idx] === 0) {
          exteriorBg[idx] = 1;
          bgQueue[bgTail++] = idx;
        }
      };

      for (let x = 0; x < aw; x++) {
        trySeedBg(x);
        trySeedBg((ah - 1) * aw + x);
      }
      for (let y = 0; y < ah; y++) {
        trySeedBg(y * aw);
        trySeedBg(y * aw + (aw - 1));
      }

      while (bgHead < bgTail) {
        const curr = bgQueue[bgHead++]!;
        const cx = curr % aw;
        const cy = (curr - cx) / aw;
        if (cx > 0) trySeedBg(curr - 1);
        if (cx < aw - 1) trySeedBg(curr + 1);
        if (cy > 0) trySeedBg(curr - aw);
        if (cy < ah - 1) trySeedBg(curr + aw);
      }

      for (let y = 0; y < loaded.height; y++) {
        const ay = Math.min(ah - 1, Math.floor(y * sy));
        for (let x = 0; x < loaded.width; x++) {
          const ax = Math.min(aw - 1, Math.floor(x * sx));
          const aIdx = ay * aw + ax;
          const pAlphaIdx = (y * loaded.width + x) * 4 + 3;
          const curA = fullData[pAlphaIdx] ?? 0;

          if (cleanedMask[aIdx] === 0) {
            // If enclosed inside the garment (not reachable from outside border), fill solid
            fullData[pAlphaIdx] = exteriorBg[aIdx] === 0 ? 255 : 0;
          } else if (curA >= 130) {
            // Solidify garment interior while keeping soft outer anti-aliased edge
            fullData[pAlphaIdx] = 255;
          } else if (curA < 25) {
            fullData[pAlphaIdx] = 0;
          }
        }
      }

      fullCtx.putImageData(fullImg, 0, 0);
      const reencoded = await new Promise<Blob | null>((resolve) => {
        fullCanvas.toBlob((b) => resolve(b), "image/png", 0.95);
      });
      if (reencoded) cleanedBlob = reencoded;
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
        symmetryScore,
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
      if (garmentRatio < 0.14 || (headRatio > 0.08 && garmentRatio < 0.22)) {
        throw new Error(
          `The ${category} garment is too small in the frame. Please position the garment so it fills most of the photo.`,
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
  const { removeBackground } = await warmupBackgroundRemoval();

  const resultBlob = await removeBackground(preResizedBlob, {
    ...getImglyBaseConfig(),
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

/**
 * Uses Gemini's garmentPolygon (normalized 0..1000 in the cropped image) to:
 * 1) Erase any stray background clutter outside a 2.5% dilated polygon
 * 2) Heal/restore missing interior or sunlit shoulder/chest garment pixels
 *    from sourceCroppedBlob inside a 2.5% inset core polygon
 */
export async function applyGeminiPolygonGuidance(
  cutoutBlob: Blob,
  sourceCroppedBlob: Blob,
  croppedPolygon?: Array<[number, number]> | null,
): Promise<Blob> {
  if (!croppedPolygon || croppedPolygon.length < 6) {
    return cutoutBlob;
  }

  const [cutoutLoaded, sourceLoaded] = await Promise.all([
    loadImageSource(cutoutBlob),
    loadImageSource(sourceCroppedBlob),
  ]);

  try {
    const w = cutoutLoaded.width;
    const h = cutoutLoaded.height;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext("2d", { willReadFrequently: true });
    if (!outCtx) return cutoutBlob;
    outCtx.drawImage(cutoutLoaded.source, 0, 0, w, h);
    const outImg = outCtx.getImageData(0, 0, w, h);
    const outData = outImg.data;

    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
    if (!srcCtx) return cutoutBlob;
    srcCtx.drawImage(sourceLoaded.source, 0, 0, w, h);
    const srcData = srcCtx.getImageData(0, 0, w, h).data;

    const tracePolygon = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      croppedPolygon.forEach(([py, px], idx) => {
        const x = (px / 1000) * w;
        const y = (py / 1000) * h;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
    };

    // 1. Outer mask (polygon + 2.5% outward margin)
    const outerCanvas = document.createElement("canvas");
    outerCanvas.width = w;
    outerCanvas.height = h;
    const outerCtx = outerCanvas.getContext("2d", { willReadFrequently: true });
    if (!outerCtx) return cutoutBlob;
    tracePolygon(outerCtx);
    outerCtx.fillStyle = "#ffffff";
    outerCtx.fill();
    outerCtx.lineJoin = "round";
    outerCtx.lineWidth = Math.max(4, Math.round(Math.min(w, h) * 0.05));
    outerCtx.strokeStyle = "#ffffff";
    outerCtx.stroke();
    const outerData = outerCtx.getImageData(0, 0, w, h).data;

    // 2. Inner core mask (polygon inset by ~2.5% so outer edge stays clean)
    const innerCanvas = document.createElement("canvas");
    innerCanvas.width = w;
    innerCanvas.height = h;
    const innerCtx = innerCanvas.getContext("2d", { willReadFrequently: true });
    if (!innerCtx) return cutoutBlob;
    tracePolygon(innerCtx);
    innerCtx.fillStyle = "#ffffff";
    innerCtx.fill();
    innerCtx.globalCompositeOperation = "destination-out";
    innerCtx.lineJoin = "round";
    innerCtx.lineWidth = Math.max(4, Math.round(Math.min(w, h) * 0.045));
    innerCtx.strokeStyle = "#ffffff";
    innerCtx.stroke();
    innerCtx.globalCompositeOperation = "source-over";
    const innerData = innerCtx.getImageData(0, 0, w, h).data;

    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const inOuter = (outerData[idx + 3] ?? 0) > 127;
      const inInner = (innerData[idx + 3] ?? 0) > 127;

      if (!inOuter) {
        outData[idx + 3] = 0;
      } else if (inInner && (outData[idx + 3] ?? 0) < 220) {
        // Restore missing/eroded garment pixels from original cropped image
        outData[idx] = srcData[idx] ?? outData[idx]!;
        outData[idx + 1] = srcData[idx + 1] ?? outData[idx + 1]!;
        outData[idx + 2] = srcData[idx + 2] ?? outData[idx + 2]!;
        outData[idx + 3] = 255;
      }
    }

    outCtx.putImageData(outImg, 0, 0);
    const guided = await new Promise<Blob | null>((resolve) => {
      outCanvas.toBlob((b) => resolve(b), "image/png", 0.95);
    });
    return guided ?? cutoutBlob;
  } finally {
    cutoutLoaded.cleanup();
    sourceLoaded.cleanup();
  }
}

/**
 * Local zero-token symmetry healing for tops/jackets/bottoms/dresses:
 * Mirrors the fuller side's alpha mask across the garment's vertical centerline
 * (clipped to Gemini's outer polygon if available) and restores missing RGB
 * pixels from sourceBlob.
 */
export async function healAsymmetricCutoutWithMirror(
  cutoutBlob: Blob,
  sourceBlob: Blob,
  croppedPolygon?: Array<[number, number]> | null,
): Promise<Blob> {
  const [cutoutLoaded, sourceLoaded] = await Promise.all([
    loadImageSource(cutoutBlob),
    loadImageSource(sourceBlob),
  ]);

  try {
    const w = cutoutLoaded.width;
    const h = cutoutLoaded.height;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext("2d", { willReadFrequently: true });
    if (!outCtx) return cutoutBlob;
    outCtx.drawImage(cutoutLoaded.source, 0, 0, w, h);
    const outImg = outCtx.getImageData(0, 0, w, h);
    const outData = outImg.data;

    const srcCanvas = document.createElement("canvas");
    srcCanvas.width = w;
    srcCanvas.height = h;
    const srcCtx = srcCanvas.getContext("2d", { willReadFrequently: true });
    if (!srcCtx) return cutoutBlob;
    srcCtx.drawImage(sourceLoaded.source, 0, 0, w, h);
    const srcData = srcCtx.getImageData(0, 0, w, h).data;

    // Optional outer polygon bound so mirrored mask never spills outside garment
    let outerData: Uint8ClampedArray | null = null;
    if (croppedPolygon && croppedPolygon.length >= 6) {
      const outerCanvas = document.createElement("canvas");
      outerCanvas.width = w;
      outerCanvas.height = h;
      const outerCtx = outerCanvas.getContext("2d", { willReadFrequently: true });
      if (outerCtx) {
        outerCtx.beginPath();
        croppedPolygon.forEach(([py, px], idx) => {
          const x = (px / 1000) * w;
          const y = (py / 1000) * h;
          if (idx === 0) outerCtx.moveTo(x, y);
          else outerCtx.lineTo(x, y);
        });
        outerCtx.closePath();
        outerCtx.fillStyle = "#ffffff";
        outerCtx.fill();
        outerCtx.lineJoin = "round";
        outerCtx.lineWidth = Math.max(4, Math.round(Math.min(w, h) * 0.05));
        outerCtx.strokeStyle = "#ffffff";
        outerCtx.stroke();
        outerData = outerCtx.getImageData(0, 0, w, h).data;
      }
    }

    // Find tight bounding box of existing opaque pixels
    let minX = w;
    let maxX = -1;
    let minY = h;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if ((outData[(y * w + x) * 4 + 3] ?? 0) > 120) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX <= minX || maxY <= minY) return cutoutBlob;

    // Mirror opaque mask across vertical center of the garment bounding box
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const idx = (y * w + x) * 4;
        if ((outData[idx + 3] ?? 0) >= 200) continue;
        if (outerData && (outerData[idx + 3] ?? 0) <= 127) continue;

        const mx = maxX - (x - minX);
        const mAlpha = outData[(y * w + mx) * 4 + 3] ?? 0;
        if (mAlpha >= 200) {
          outData[idx] = srcData[idx] ?? outData[idx]!;
          outData[idx + 1] = srcData[idx + 1] ?? outData[idx + 1]!;
          outData[idx + 2] = srcData[idx + 2] ?? outData[idx + 2]!;
          outData[idx + 3] = 255;
        }
      }
    }

    outCtx.putImageData(outImg, 0, 0);
    const healed = await new Promise<Blob | null>((resolve) => {
      outCanvas.toBlob((b) => resolve(b), "image/png", 0.95);
    });
    return healed ?? cutoutBlob;
  } finally {
    cutoutLoaded.cleanup();
    sourceLoaded.cleanup();
  }
}

/**
 * Composites the sharp extracted garment cutout over a softly blurred version
 * of the square-cropped background so the garment stays 100% crisp and intact
 * with a clean studio depth-of-field look.
 */
export async function compositeGarmentOverBlurredBackground(
  cutoutBlob: Blob,
  sourceSquareBlob: Blob,
): Promise<Blob> {
  const [cutoutLoaded, sourceLoaded] = await Promise.all([
    loadImageSource(cutoutBlob),
    loadImageSource(sourceSquareBlob),
  ]);

  try {
    const size = Math.max(sourceLoaded.width, sourceLoaded.height);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return cutoutBlob;

    // Draw softly blurred background (scaled slightly to avoid dark blur borders)
    ctx.save();
    ctx.filter = "blur(18px)";
    const bleed = Math.round(size * 0.06);
    ctx.drawImage(
      sourceLoaded.source,
      -bleed,
      -bleed,
      size + bleed * 2,
      size + bleed * 2,
    );
    ctx.restore();

    // Subtle warm studio veil so the blurred background recedes behind the garment
    ctx.fillStyle = "rgba(239, 231, 219, 0.16)";
    ctx.fillRect(0, 0, size, size);

    // Draw sharp garment cutout centered on top
    ctx.drawImage(cutoutLoaded.source, 0, 0, size, size);

    const out = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/png", 0.95);
    });
    return out ?? cutoutBlob;
  } finally {
    cutoutLoaded.cleanup();
    sourceLoaded.cleanup();
  }
}

export async function eraseClutterBoxesFromCutout(
  cutoutBlob: Blob,
  clutterBoxes: Array<[number, number, number, number]>,
): Promise<Blob> {
  if (!clutterBoxes || clutterBoxes.length === 0) return cutoutBlob;
  const loaded = await loadImageSource(cutoutBlob);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = loaded.width;
    canvas.height = loaded.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return cutoutBlob;

    ctx.drawImage(loaded.source, 0, 0, loaded.width, loaded.height);
    for (const [ymin, xmin, ymax, xmax] of clutterBoxes) {
      const x = Math.max(0, Math.floor((xmin / 1000) * loaded.width));
      const y = Math.max(0, Math.floor((ymin / 1000) * loaded.height));
      const w = Math.max(1, Math.ceil(((xmax - xmin) / 1000) * loaded.width));
      const h = Math.max(1, Math.ceil(((ymax - ymin) / 1000) * loaded.height));
      ctx.clearRect(x, y, w, h);
    }

    const updated = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), "image/png", 0.95);
    });
    return updated ?? cutoutBlob;
  } finally {
    loaded.cleanup();
  }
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
