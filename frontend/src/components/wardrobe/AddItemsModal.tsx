import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  CameraCaptureView,
  type CapturedDraftPhoto,
} from "@/components/wardrobe/CameraCaptureView";
import {
  UploadPhotosView,
  type UploadedDraftPhoto,
} from "@/components/wardrobe/UploadPhotosView";
import {
  ADD_ITEM_CATEGORIES,
  type WardrobeGarmentCategory,
  type WardrobeItem,
} from "@/data/wardrobeItems";
import {
  analyzeGarmentApi,
  analyzeGarmentBatchApi,
  commitWardrobeItemApi,
  createWardrobeUploadUrlsApi,
  uploadWardrobeItemApi,
  type ApiWardrobeItem,
  type GeminiGarmentAnalysis,
} from "@/lib/api";
import {
  applyGeminiPolygonGuidance,
  compositeGarmentOverBlurredBackground,
  extractGarmentCutout,
  healAsymmetricCutoutWithMirror,
  validateAndCleanCutout,
  warmupBackgroundRemoval,
  type CutoutQualityReport,
  type PhotoProcessingMode,
} from "@/lib/garmentExtractor";
import {
  preResizeForProcessing,
  standardizeGarmentInBrowser,
  validateImageFile,
  validateImageForProcessing,
} from "@/lib/imageProcessor";

type AddStep = "choose" | "camera" | "upload" | "review";
type ItemPipelineStatus =
  | "waiting"
  | "validating"
  | "processing"
  | "awaiting_approval"
  | "approved"
  | "uploading"
  | "saved"
  | "failed";

interface DraftWardrobeItem {
  id: string;
  originalBlob: Blob;
  originalPreviewUrl: string;
  fileName?: string;
  processedBlob: Blob | null;
  processedPreviewUrl: string | null;
  showOriginalPreview: boolean;
  useOriginalFallback: boolean;
  photoMode: PhotoProcessingMode;
  autoSwitchedFromFlatLay: boolean;
  cutoutReport: CutoutQualityReport | null;
  qualityWarnings: string[];
  validationError: string | null;
  processProgress: number;
  processStage: string;
  name: string;
  category: WardrobeGarmentCategory;
  subcategory: string;
  color: string;
  swatchHex: string;
  pattern: string;
  style: string;
  occasion: string;
  brand: string;
  season: string;
  notes: string;
  expanded: boolean;
  status: ItemPipelineStatus;
  error?: string;
}

const COLOR_PRESETS = [
  { name: "Black", hex: "#1E1E20" },
  { name: "White", hex: "#F4F2ED" },
  { name: "Cream", hex: "#E6DFCE" },
  { name: "Brown", hex: "#574337" },
  { name: "Navy", hex: "#24344D" },
  { name: "Blue", hex: "#5B6F82" },
  { name: "Olive", hex: "#535B3D" },
  { name: "Grey", hex: "#76767A" },
  { name: "Red", hex: "#8B3A3A" },
];

const SEASON_OPTIONS = ["Everyday", "Summer", "Layering", "Evening"];
const PATTERN_OPTIONS = [
  "Plain",
  "Striped",
  "Floral",
  "Checked",
  "Graphic",
  "Textured",
];
const STYLE_OPTIONS = [
  "Casual",
  "Minimal",
  "Tailored",
  "Streetwear",
  "Evening",
  "Sporty",
];

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundColor: "#F5F0E8",
  backgroundImage:
    "linear-gradient(45deg, #E3DCD0 25%, transparent 25%), linear-gradient(-45deg, #E3DCD0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #E3DCD0 75%), linear-gradient(-45deg, transparent 75%, #E3DCD0 75%)",
  backgroundSize: "14px 14px",
  backgroundPosition: "0 0, 0 7px, 7px -7px, -7px 0px",
};

interface AddItemsModalProps {
  open: boolean;
  accessToken: string | null;
  defaultCategory?: WardrobeGarmentCategory;
  onClose: () => void;
  onItemsSaved: (savedItems: WardrobeItem[]) => void;
}

export function mapApiItemToWardrobeItem(api: ApiWardrobeItem): WardrobeItem {
  const cat = (
    [
      "tops",
      "jackets",
      "bottoms",
      "dresses",
      "shoes",
      "accessories",
      "other",
    ].includes(api.category)
      ? api.category
      : "other"
  ) as WardrobeGarmentCategory;

  const displayName =
    api.name?.trim() ||
    api.subcategory?.trim() ||
    ADD_ITEM_CATEGORIES.find((c) => c.id === cat)?.label ||
    "Wardrobe Piece";

  return {
    id: api.id,
    name: displayName,
    category: cat,
    subcategory: api.subcategory?.trim() || "Piece",
    colorName: api.color?.trim() || "Neutral",
    swatchHex: api.swatch_hex?.trim() || "#535B3D",
    fabric: api.style?.trim() || api.pattern?.trim() || "Garment",
    season: api.season?.trim() || "Everyday",
    image: api.imageUrl || api.thumbnailUrl || "",
    thumbnailUrl: api.thumbnailUrl || api.imageUrl || "",
    pattern: api.pattern ?? undefined,
    style: api.style ?? undefined,
    occasion: api.occasion ?? undefined,
    brand: api.brand ?? undefined,
    note: api.notes?.trim() || "Added to your personal AUREVA wardrobe archive.",
    tags: [
      cat,
      api.subcategory ?? "",
      api.color ?? "",
      api.pattern ?? "",
      api.style ?? "",
      api.brand ?? "",
      ...(api.occasion ?? []),
    ]
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  };
}

function getStatusBadgeLabel(status: ItemPipelineStatus): string {
  switch (status) {
    case "waiting":
      return "Ready";
    case "validating":
      return "Validating";
    case "processing":
      return "Processing";
    case "awaiting_approval":
      return "Needs Review";
    case "approved":
      return "Approved";
    case "uploading":
      return "Uploading";
    case "saved":
      return "Saved";
    case "failed":
      return "Failed";
  }
}

export function AddItemsModal({
  open,
  accessToken,
  defaultCategory = "tops",
  onClose,
  onItemsSaved,
}: AddItemsModalProps) {
  const prefersReduced = useReducedMotion();
  const [step, setStep] = React.useState<AddStep>("choose");
  const [drafts, setDrafts] = React.useState<DraftWardrobeItem[]>([]);
  const [batchCategory, setBatchCategory] =
    React.useState<WardrobeGarmentCategory>(defaultCategory);
  const [batchSeason, setBatchSeason] = React.useState("Everyday");
  const [batchPhotoMode, setBatchPhotoMode] =
    React.useState<PhotoProcessingMode>("flat-lay");
  const [extractingBatch, setExtractingBatch] = React.useState(false);
  const [savingBatch, setSavingBatch] = React.useState(false);
  const [batchError, setBatchError] = React.useState<string | null>(null);
  const [batchSuccessCount, setBatchSuccessCount] = React.useState(0);

  const replaceInputRef = React.useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = React.useRef<string | null>(null);
  const draftsRef = React.useRef<DraftWardrobeItem[]>(drafts);

  React.useEffect(() => {
    draftsRef.current = drafts;
  }, [drafts]);

  const resetAll = React.useCallback(() => {
    setDrafts((prev) => {
      for (const d of prev) {
        URL.revokeObjectURL(d.originalPreviewUrl);
        if (d.processedPreviewUrl) URL.revokeObjectURL(d.processedPreviewUrl);
      }
      return [];
    });
    setStep("choose");
    setBatchCategory(defaultCategory);
    setBatchSeason("Everyday");
    setBatchPhotoMode("flat-lay");
    setExtractingBatch(false);
    setSavingBatch(false);
    setBatchError(null);
    setBatchSuccessCount(0);
  }, [defaultCategory]);

  React.useEffect(() => {
    if (!open) {
      resetAll();
    } else {
      // Pre-warm and cache the background removal engine in the background
      void warmupBackgroundRemoval().catch(() => {});
    }
  }, [open, resetAll]);

  const handleClose = () => {
    if (savingBatch || extractingBatch) return;
    onClose();
  };

  const updateDraft = React.useCallback(
    (id: string, patch: Partial<DraftWardrobeItem>) => {
      setDrafts((prev) =>
        prev.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      );
    },
    [],
  );

  const runValidationAndExtract = React.useCallback(
    async (items: DraftWardrobeItem[]) => {
      const validItems: DraftWardrobeItem[] = [];

      for (const item of items) {
        updateDraft(item.id, {
          status: "validating",
          validationError: null,
          qualityWarnings: [],
        });
        const result = await validateImageForProcessing(
          item.originalBlob,
          item.fileName,
        );
        if (!result.valid) {
          updateDraft(item.id, {
            status: "failed",
            validationError: result.blockingError,
            error: result.blockingError ?? "Invalid photograph.",
            qualityWarnings: [],
          });
        } else {
          updateDraft(item.id, {
            status: "waiting",
            validationError: null,
            error: undefined,
            qualityWarnings: result.warnings,
          });
          validItems.push(item);
        }
      }

      if (validItems.length === 0) return;

      setExtractingBatch(true);
      setBatchError(null);

      // Batch Gemini analysis: 1 frontend request for up to 15 images (5 images per Gemini call)
      const preResizedMap = new Map<string, Blob>();
      const batchAnalysisMap = new Map<string, GeminiGarmentAnalysis>();

      try {
        for (const validItem of validItems) {
          updateDraft(validItem.id, {
            status: "processing",
            processStage: "Preparing photo...",
            processProgress: 8,
          });
          const { preResizedBlob } = await preResizeForProcessing(
            validItem.originalBlob,
          );
          preResizedMap.set(validItem.id, preResizedBlob);
        }

        if (accessToken && validItems.length > 1) {
          for (const validItem of validItems) {
            updateDraft(validItem.id, {
              processStage: "Analyzing batch with Gemini...",
              processProgress: 14,
            });
          }
          const formData = new FormData();
          const categories: string[] = [];
          const modes: string[] = [];
          for (const validItem of validItems) {
            const blob = preResizedMap.get(validItem.id);
            if (blob) formData.append("images", blob, "garment.png");
            categories.push(validItem.category);
            modes.push(validItem.photoMode);
          }
          formData.append("categories", JSON.stringify(categories));
          formData.append("modes", JSON.stringify(modes));

          const batchRes = await analyzeGarmentBatchApi(accessToken, formData);
          validItems.forEach((validItem, idx) => {
            const res = batchRes.results[idx];
            if (res) batchAnalysisMap.set(validItem.id, res);
          });
        }
      } catch (batchErr) {
        console.warn("Batch Gemini analysis fallback:", batchErr);
      }

      for (const validItem of validItems) {
        const latest = draftsRef.current.find((d) => d.id === validItem.id);
        if (!latest || latest.validationError) continue;
        await extractSingleItemRef.current(
          latest,
          undefined,
          preResizedMap.get(validItem.id),
          batchAnalysisMap.get(validItem.id),
        );
      }
      setExtractingBatch(false);
    },
    [updateDraft],
  );

  const createDraftBase = (
    id: string,
    blob: Blob,
    previewUrl: string,
    category: WardrobeGarmentCategory,
    name: string,
    fileName?: string,
  ): DraftWardrobeItem => ({
    id,
    originalBlob: blob,
    originalPreviewUrl: previewUrl,
    fileName,
    processedBlob: null,
    processedPreviewUrl: null,
    showOriginalPreview: false,
    useOriginalFallback: false,
    photoMode: batchPhotoMode,
    autoSwitchedFromFlatLay: false,
    cutoutReport: null,
    qualityWarnings: [],
    validationError: null,
    processProgress: 0,
    processStage: "",
    name,
    category,
    subcategory: "",
    color: "",
    swatchHex: "#535B3D",
    pattern: "",
    style: "",
    occasion: "",
    brand: "",
    season: batchSeason,
    notes: "",
    expanded: false,
    status: "validating",
  });

  const handleCameraFinish = (captured: CapturedDraftPhoto[]) => {
    setBatchError(null);
    setBatchSuccessCount(0);
    const mapped = captured.map((c) =>
      createDraftBase(c.id, c.blob, c.previewUrl, c.category, ""),
    );
    setDrafts(mapped);
    setStep("review");
    void runValidationAndExtract(mapped);
  };

  const handleUploadFinish = (uploaded: UploadedDraftPhoto[]) => {
    setBatchError(null);
    setBatchSuccessCount(0);
    const mapped = uploaded.map((u) =>
      createDraftBase(
        u.id,
        u.file,
        u.previewUrl,
        u.category,
        u.name,
        u.file.name,
      ),
    );
    setDrafts(mapped);
    setStep("review");
    void runValidationAndExtract(mapped);
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => {
      const target = prev.find((d) => d.id === id);
      if (target) {
        URL.revokeObjectURL(target.originalPreviewUrl);
        if (target.processedPreviewUrl) {
          URL.revokeObjectURL(target.processedPreviewUrl);
        }
      }
      const next = prev.filter((d) => d.id !== id);
      if (next.length === 0) {
        setStep("choose");
      }
      return next;
    });
  };

  const handleReplacePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replaceTargetIdRef.current;
    e.target.value = "";
    if (!file || !targetId) return;

    const err = validateImageFile(file);
    if (err) {
      setBatchError(err);
      return;
    }

    const existing = draftsRef.current.find((d) => d.id === targetId);
    if (!existing) return;

    setBatchError(null);
    URL.revokeObjectURL(existing.originalPreviewUrl);
    if (existing.processedPreviewUrl) {
      URL.revokeObjectURL(existing.processedPreviewUrl);
    }

    const updatedItem: DraftWardrobeItem = {
      ...existing,
      originalBlob: file,
      originalPreviewUrl: URL.createObjectURL(file),
      fileName: file.name,
      processedBlob: null,
      processedPreviewUrl: null,
      showOriginalPreview: false,
      useOriginalFallback: false,
      photoMode: batchPhotoMode,
      autoSwitchedFromFlatLay: false,
      cutoutReport: null,
      qualityWarnings: [],
      validationError: null,
      processProgress: 0,
      processStage: "",
      status: "validating",
      error: undefined,
    };

    setDrafts((prev) =>
      prev.map((d) => (d.id === targetId ? updatedItem : d)),
    );
    void runValidationAndExtract([updatedItem]);
  };

  const extractSingleItem = React.useCallback(
    async (
      item: DraftWardrobeItem,
      overrideMode?: PhotoProcessingMode,
      precomputedResizedBlob?: Blob,
      precomputedAiRes?: GeminiGarmentAnalysis,
    ) => {
    if (item.validationError) return;
    const activeMode = overrideMode ?? item.photoMode;

    try {
      updateDraft(item.id, {
        status: "processing",
        photoMode: activeMode,
        autoSwitchedFromFlatLay: false,
        cutoutReport: null,
        error: undefined,
        processProgress: 5,
        processStage: "Resizing for extraction...",
        useOriginalFallback: false,
        showOriginalPreview: false,
      });

      const preResizedBlob =
        precomputedResizedBlob ??
        (await preResizeForProcessing(item.originalBlob)).preResizedBlob;

      let extractionInputBlob = preResizedBlob;
      let effectiveInputMode = activeMode;
      let geminiCroppedPolygon: Array<[number, number]> | null = null;
      const autoMetaPatch: Partial<DraftWardrobeItem> = {};

      if (precomputedAiRes || accessToken) {
        let aiRes: GeminiGarmentAnalysis | undefined = precomputedAiRes;
        if (!aiRes && accessToken) {
          updateDraft(item.id, {
            processStage: "Analyzing garment with Gemini...",
            processProgress: 12,
          });
          try {
            const formData = new FormData();
            formData.append("image", preResizedBlob, "garment.png");
            formData.append("category", item.category);
            formData.append("mode", activeMode);
            aiRes = await analyzeGarmentApi(accessToken, formData);
          } catch (aiErr) {
            console.warn("Gemini analysis skipped:", aiErr);
          }
        }

        if (aiRes) {
          if (aiRes.available && !aiRes.isGarment) {
            updateDraft(item.id, {
              processedBlob: null,
              processedPreviewUrl: null,
              status: "failed",
              error:
                aiRes.rejectionReason ||
                "No clear garment was detected. Please upload a photo of a clothing item.",
              processProgress: 0,
              processStage: "",
            });
            return;
          }

          if (aiRes.available && aiRes.isGarment && aiRes.croppedImageBase64) {
            const binary = atob(aiRes.croppedImageBase64);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            extractionInputBlob = new Blob([bytes], {
              type: aiRes.mimeType || "image/png",
            });
            geminiCroppedPolygon = aiRes.croppedPolygon ?? null;
            effectiveInputMode =
              overrideMode ??
              (aiRes.analysis?.photoType === "worn" ? "worn" : activeMode);

            if (aiRes.analysis) {
              const isGenericFileName =
                !item.name.trim() ||
                /^(whatsapp image|img[_-]?\d|pxl[_-]?\d|dsc[_-]?\d|screenshot)/i.test(
                  item.name.trim(),
                );
              if (isGenericFileName && aiRes.analysis.suggestedName) {
                autoMetaPatch.name = aiRes.analysis.suggestedName;
              }
              if (!item.subcategory.trim() && aiRes.analysis.subcategory) {
                autoMetaPatch.subcategory = aiRes.analysis.subcategory;
              }
              if (!item.color.trim() && aiRes.analysis.color) {
                autoMetaPatch.color = aiRes.analysis.color;
              }
              if (aiRes.analysis.swatchHex) {
                autoMetaPatch.swatchHex = aiRes.analysis.swatchHex;
              }
              if (!item.pattern.trim() && aiRes.analysis.pattern) {
                autoMetaPatch.pattern = aiRes.analysis.pattern;
              }
              if (!item.style.trim() && aiRes.analysis.style) {
                autoMetaPatch.style = aiRes.analysis.style;
              }
              if (aiRes.analysis.season) {
                autoMetaPatch.season = aiRes.analysis.season;
              }
            }
          }
        }
      }

      const extractionResult = await extractGarmentCutout({
        preResizedBlob: extractionInputBlob,
        mode: effectiveInputMode,
        category: item.category,
        subcategory: autoMetaPatch.subcategory ?? item.subcategory,
        onProgress: ({ stage, progress }) => {
          updateDraft(item.id, {
            processStage: stage,
            processProgress: progress,
          });
        },
      });

      let cutoutBlob = extractionResult.blob;
      let report = extractionResult.report;
      const effectiveMode = extractionResult.effectiveMode;
      const autoSwitchedFromFlatLay = extractionResult.autoSwitchedFromFlatLay;

      // Apply Gemini polygon guidance to heal eroded light-fabric areas & erase outside clutter
      if (geminiCroppedPolygon && report.status !== "rejected") {
        cutoutBlob = await applyGeminiPolygonGuidance(
          cutoutBlob,
          extractionInputBlob,
          geminiCroppedPolygon,
        );
        const revalidated = await validateAndCleanCutout(
          cutoutBlob,
          item.category,
        );
        cutoutBlob = revalidated.cleanedBlob;
        report = revalidated.report;
      }

      // Zero-token local symmetry heal when a symmetric garment category
      // (tops/jackets/bottoms/dresses) has an asymmetric/eroded cutout (< 0.78)
      const isSymmetricCategory =
        item.category === "tops" ||
        item.category === "jackets" ||
        item.category === "bottoms" ||
        item.category === "dresses";

      if (
        isSymmetricCategory &&
        (report.symmetryScore < 0.78 || report.status === "rejected")
      ) {
        cutoutBlob = await healAsymmetricCutoutWithMirror(
          cutoutBlob,
          extractionInputBlob,
          geminiCroppedPolygon,
        );
        const healedCheck = await validateAndCleanCutout(
          cutoutBlob,
          item.category,
        );
        cutoutBlob = healedCheck.cleanedBlob;
        report = healedCheck.report;
      }

      // Composite sharp garment over softly blurred square background
      if (report.status !== "rejected") {
        cutoutBlob = await compositeGarmentOverBlurredBackground(
          cutoutBlob,
          extractionInputBlob,
        );
      }

      const existing = draftsRef.current.find((d) => d.id === item.id);
      if (existing?.processedPreviewUrl) {
        URL.revokeObjectURL(existing.processedPreviewUrl);
      }

      if (report.status === "rejected") {
        updateDraft(item.id, {
          ...autoMetaPatch,
          processedBlob: null,
          processedPreviewUrl: null,
          cutoutReport: report,
          photoMode: effectiveMode,
          autoSwitchedFromFlatLay: Boolean(autoSwitchedFromFlatLay),
          status: "failed",
          error:
            report.warnings[0] ??
            "No garment was detected in this cutout. Please try a clearer photo.",
          processProgress: 0,
          processStage: "",
        });
        return;
      }

      const cutoutUrl = URL.createObjectURL(cutoutBlob);
      const nextStatus: ItemPipelineStatus =
        report.status === "approved" ? "approved" : "awaiting_approval";

      updateDraft(item.id, {
        ...autoMetaPatch,
        processedBlob: cutoutBlob,
        processedPreviewUrl: cutoutUrl,
        cutoutReport: report,
        photoMode: effectiveMode,
        autoSwitchedFromFlatLay: Boolean(autoSwitchedFromFlatLay),
        status: nextStatus,
        processProgress: 100,
        processStage:
          nextStatus === "approved" ? "Approved" : "Needs review",
        error: undefined,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Extraction failed. You can retry, switch mode, or use the original photo.";
      updateDraft(item.id, {
        status: "failed",
        error: message,
        processProgress: 0,
        processStage: "",
      });
    }
  }, [accessToken, updateDraft]);

  const extractSingleItemRef = React.useRef(extractSingleItem);
  React.useEffect(() => {
    extractSingleItemRef.current = extractSingleItem;
  }, [extractSingleItem]);

  const applyCategoryToAll = (cat: WardrobeGarmentCategory) => {
    setBatchCategory(cat);
    setDrafts((prev) =>
      prev.map((d) => (d.status === "saved" ? d : { ...d, category: cat })),
    );
  };

  const applySeasonToAll = (season: string) => {
    setBatchSeason(season);
    setDrafts((prev) =>
      prev.map((d) => (d.status === "saved" ? d : { ...d, season })),
    );
  };

  const applyPhotoModeToAll = (mode: PhotoProcessingMode) => {
    setBatchPhotoMode(mode);
    setDrafts((prev) =>
      prev.map((d) =>
        d.status === "saved" || d.status === "uploading"
          ? d
          : { ...d, photoMode: mode },
      ),
    );
  };

  const approveAllExtracted = () => {
    setDrafts((prev) =>
      prev.map((d) =>
        d.status === "awaiting_approval" ? { ...d, status: "approved" } : d,
      ),
    );
  };

  const saveItems = async (onlyFailed = false) => {
    if (!accessToken) {
      setBatchError("Your session has expired. Please sign in again.");
      return;
    }

    const targets = drafts.filter((d) => {
      if (d.validationError) return false;
      if (onlyFailed) {
        return d.status === "failed" && (Boolean(d.processedBlob) || d.useOriginalFallback);
      }
      return d.status === "approved";
    });
    if (targets.length === 0) return;

    setSavingBatch(true);
    setBatchError(null);

    const savedResults: WardrobeItem[] = [];
    const concurrency = 2;
    let cursor = 0;

    const worker = async () => {
      while (cursor < targets.length) {
        const index = cursor;
        cursor += 1;
        const item = targets[index];
        if (!item) continue;

        try {
          const uploadBlob =
            item.useOriginalFallback || !item.processedBlob
              ? item.originalBlob
              : item.processedBlob;

          updateDraft(item.id, { status: "uploading", error: undefined });
          const processingStatus =
            item.useOriginalFallback || !item.processedBlob
              ? "original"
              : "processed";

          // Perform final EXIF stripping, category canvas resizing, and thumbnail WebP generation in the browser
          const { originalWebp, thumbnailWebp } =
            await standardizeGarmentInBrowser(uploadBlob, item.category);

          let apiItem: ApiWardrobeItem | null = null;

          // Preferred path: presigned direct-to-Supabase Storage upload (0 image bytes touch Node.js)
          try {
            const urls = await createWardrobeUploadUrlsApi(
              accessToken,
              item.category,
            );
            const [origPut, thumbPut] = await Promise.all([
              fetch(urls.imageUploadUrl, {
                method: "PUT",
                headers: {
                  "Content-Type": "image/webp",
                  "x-upsert": "false",
                  "cache-control": "max-age=31536000",
                },
                body: originalWebp,
              }),
              fetch(urls.thumbnailUploadUrl, {
                method: "PUT",
                headers: {
                  "Content-Type": "image/webp",
                  "x-upsert": "false",
                  "cache-control": "max-age=31536000",
                },
                body: thumbnailWebp,
              }),
            ]);

            if (!origPut.ok || !thumbPut.ok) {
              throw new Error("Direct storage upload failed.");
            }

            const committed = await commitWardrobeItemApi(accessToken, {
              itemId: urls.itemId,
              imagePath: urls.imagePath,
              thumbnailPath: urls.thumbnailPath,
              category: item.category,
              processing_status: processingStatus,
              name: item.name.trim() || null,
              subcategory: item.subcategory.trim() || null,
              color: item.color.trim() || null,
              swatch_hex: item.swatchHex || null,
              pattern: item.pattern.trim() || null,
              style: item.style.trim() || null,
              occasion: item.occasion.trim() || null,
              brand: item.brand.trim() || null,
              season: item.season.trim() || null,
              notes: item.notes.trim() || null,
            });
            apiItem = committed.item;
          } catch {
            // Fallback path: stream pre-standardized WebPs through Node without running Sharp
            const formData = new FormData();
            formData.append("image", originalWebp, "garment.webp");
            formData.append("thumbnail", thumbnailWebp, "thumbnail.webp");
            formData.append("category", item.category);
            formData.append("processing_status", processingStatus);
            if (item.name.trim()) formData.append("name", item.name.trim());
            if (item.subcategory.trim()) {
              formData.append("subcategory", item.subcategory.trim());
            }
            if (item.color.trim()) formData.append("color", item.color.trim());
            if (item.swatchHex) formData.append("swatch_hex", item.swatchHex);
            if (item.pattern.trim()) {
              formData.append("pattern", item.pattern.trim());
            }
            if (item.style.trim()) formData.append("style", item.style.trim());
            if (item.occasion.trim()) {
              formData.append("occasion", item.occasion.trim());
            }
            if (item.brand.trim()) formData.append("brand", item.brand.trim());
            if (item.season.trim()) formData.append("season", item.season.trim());
            if (item.notes.trim()) formData.append("notes", item.notes.trim());

            const uploaded = await uploadWardrobeItemApi(accessToken, formData);
            apiItem = uploaded.item;
          }
          const mapped = mapApiItemToWardrobeItem(apiItem);
          savedResults.push(mapped);
          updateDraft(item.id, { status: "saved", error: undefined });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Failed to save item.";
          updateDraft(item.id, { status: "failed", error: message });
        }
      }
    };

    await Promise.all(
      Array.from({ length: Math.min(concurrency, targets.length) }, () =>
        worker(),
      ),
    );

    setSavingBatch(false);

    if (savedResults.length > 0) {
      setBatchSuccessCount((prev) => prev + savedResults.length);
      onItemsSaved(savedResults);
    }

    const failedCount = targets.length - savedResults.length;
    if (failedCount > 0) {
      setBatchError(
        `${failedCount} ${failedCount === 1 ? "item" : "items"} failed to save. Review the errors below and retry.`,
      );
    } else if (
      draftsRef.current.every((d) => d.status === "saved")
    ) {
      window.setTimeout(() => {
        onClose();
      }, 650);
    }
  };

  const awaitingApprovalCount = drafts.filter(
    (d) => d.status === "awaiting_approval",
  ).length;
  const approvedCount = drafts.filter((d) => d.status === "approved").length;
  const hasFailedUpload = drafts.some(
    (d) =>
      d.status === "failed" &&
      !d.validationError &&
      (Boolean(d.processedBlob) || d.useOriginalFallback),
  );
  const allSaved =
    drafts.length > 0 && drafts.every((d) => d.status === "saved");

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Add items to wardrobe"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#231D17]/35 p-3 backdrop-blur-[8px] sm:p-6"
        >
          <motion.div
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.97 }
            }
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-[880px] flex-col overflow-hidden rounded-[28px] border border-white/85 bg-[#FBF7F0]/96 shadow-[0_32px_84px_rgba(28,22,16,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#1E1A16]/10 px-6 py-4 sm:px-7">
              <div>
                <h2 className="font-editorial text-[26px] font-normal leading-tight text-[#1E1A16] sm:text-[30px]">
                  {step === "choose" && "Add to Your Archive"}
                  {step === "camera" && "Take Garment Photos"}
                  {step === "upload" && "Upload Garment Photos"}
                  {step === "review" && "Extract, Preview & Save"}
                </h2>
                <p className="mt-0.5 text-xs text-[#5E5449]">
                  {step === "choose" &&
                    "Capture garments with your camera or upload from your device."}
                  {step === "camera" &&
                    "Capture multiple pieces in one session with category silhouette guides."}
                  {step === "upload" &&
                    "Select one or more clothing photographs to add to your wardrobe."}
                  {step === "review" &&
                    "Validate photos, extract transparent cutouts, review previews, and save your batch."}
                </p>
              </div>
              <button
                type="button"
                disabled={savingBatch || extractingBatch}
                onClick={handleClose}
                aria-label="Close modal"
                className="inline-flex size-9 items-center justify-center rounded-full border border-[#1E1A16]/12 bg-white/75 text-[#463F37] transition-colors hover:bg-white disabled:opacity-45"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-7">
              {step === "choose" && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setStep("camera")}
                    className="group flex flex-col items-start rounded-[24px] border border-white/85 bg-gradient-to-br from-white/85 to-[#F3ECE1]/70 p-6 text-left shadow-[0_12px_28px_rgba(44,34,24,0.06)] transition-all hover:-translate-y-0.5 hover:border-[#535B3D]/40 hover:shadow-[0_18px_36px_rgba(44,34,24,0.1)]"
                  >
                    <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-[#535B3D] text-[#FBF7F0] shadow-sm transition-transform group-hover:scale-105">
                      <Camera className="size-5 stroke-[1.7]" />
                    </span>
                    <h3 className="mt-4 font-editorial text-[24px] text-[#1E1A16]">
                      Take Photos
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5B5248]">
                      Use your camera with category silhouette guides to capture
                      multiple garments in one session.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep("upload")}
                    className="group flex flex-col items-start rounded-[24px] border border-white/85 bg-gradient-to-br from-white/85 to-[#F3ECE1]/70 p-6 text-left shadow-[0_12px_28px_rgba(44,34,24,0.06)] transition-all hover:-translate-y-0.5 hover:border-[#535B3D]/40 hover:shadow-[0_18px_36px_rgba(44,34,24,0.1)]"
                  >
                    <span className="inline-flex size-12 items-center justify-center rounded-2xl border border-[#535B3D]/25 bg-white text-[#535B3D] shadow-sm transition-transform group-hover:scale-105">
                      <Upload className="size-5 stroke-[1.7]" />
                    </span>
                    <h3 className="mt-4 font-editorial text-[24px] text-[#1E1A16]">
                      Upload Photos
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5B5248]">
                      Select or drag-and-drop multiple JPEG, PNG, or WebP
                      photographs from your gallery or computer.
                    </p>
                  </button>
                </div>
              )}

              {step === "camera" && (
                <CameraCaptureView
                  initialCategory={defaultCategory}
                  initialPhotos={[]}
                  onFinish={handleCameraFinish}
                  onCancel={() => setStep("choose")}
                />
              )}

              {step === "upload" && (
                <UploadPhotosView
                  initialPhotos={[]}
                  onFinish={handleUploadFinish}
                  onCancel={() => setStep("choose")}
                />
              )}

              {step === "review" && (
                <div className="flex flex-col gap-4">
                  {/* Batch Defaults Bar */}
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#1E1A16]/10 bg-white/65 p-3.5">
                    <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#5E5449]">
                      Batch Defaults
                    </span>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="batch-photo-mode"
                        className="text-xs text-[#4C443B]"
                      >
                        Photo Type:
                      </label>
                      <select
                        id="batch-photo-mode"
                        disabled={savingBatch || extractingBatch}
                        value={batchPhotoMode}
                        onChange={(e) =>
                          applyPhotoModeToAll(
                            e.target.value as PhotoProcessingMode,
                          )
                        }
                        className="rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                      >
                        <option value="flat-lay">Flat-lay / Hanger</option>
                        <option value="worn">Worn / Selfie</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="batch-category"
                        className="text-xs text-[#4C443B]"
                      >
                        Category:
                      </label>
                      <select
                        id="batch-category"
                        disabled={savingBatch || extractingBatch}
                        value={batchCategory}
                        onChange={(e) =>
                          applyCategoryToAll(
                            e.target.value as WardrobeGarmentCategory,
                          )
                        }
                        className="rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                      >
                        {ADD_ITEM_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="batch-season"
                        className="text-xs text-[#4C443B]"
                      >
                        Season:
                      </label>
                      <select
                        id="batch-season"
                        disabled={savingBatch || extractingBatch}
                        value={batchSeason}
                        onChange={(e) => applySeasonToAll(e.target.value)}
                        className="rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                      >
                        {SEASON_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {batchError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-2xl border border-[#7A2E2A]/25 bg-[#FAF1EE] px-4 py-2.5 text-xs text-[#7A2E2A]"
                    >
                      <AlertCircle className="mt-0.5 size-4 shrink-0" />
                      <p>{batchError}</p>
                    </div>
                  )}

                  {allSaved && (
                    <div
                      role="status"
                      className="flex items-center gap-2 rounded-2xl border border-[#535B3D]/25 bg-[#535B3D]/10 px-4 py-3 text-xs font-medium text-[#3E452D]"
                    >
                      <CheckCircle2 className="size-4 shrink-0" />
                      <p>
                        {batchSuccessCount}{" "}
                        {batchSuccessCount === 1 ? "item" : "items"} processed
                        and saved to your wardrobe!
                      </p>
                    </div>
                  )}

                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleReplacePhoto}
                  />

                  {/* Per-item Cards */}
                  <div className="space-y-3">
                    {drafts.map((item, idx) => {
                      const catMeta = ADD_ITEM_CATEGORIES.find(
                        (c) => c.id === item.category,
                      );
                      const isLocked =
                        savingBatch ||
                        item.status === "saved" ||
                        item.status === "uploading" ||
                        item.status === "processing";

                      const previewSrc =
                        item.showOriginalPreview || !item.processedPreviewUrl
                          ? item.originalPreviewUrl
                          : item.processedPreviewUrl;
                      const showingCutout =
                        Boolean(item.processedPreviewUrl) &&
                        !item.showOriginalPreview;

                      return (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-white/85 bg-white/72 p-3.5 shadow-sm"
                        >
                          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start">
                            {/* Preview Stage with Checkerboard Transparency */}
                            <div className="flex shrink-0 flex-col items-center gap-1.5 sm:w-32">
                              <div
                                style={
                                  showingCutout ? CHECKERBOARD_STYLE : undefined
                                }
                                className="relative flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border border-[#1E1A16]/12 bg-[#EFE7DB]"
                              >
                                <img
                                  src={previewSrc}
                                  alt={item.name || `Item ${idx + 1}`}
                                  className="max-h-full max-w-full object-contain"
                                />
                                {item.status === "processing" && (
                                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-2 text-center text-white backdrop-blur-[2px]">
                                    <Loader2 className="size-5 animate-spin" />
                                    <span className="mt-1 text-[10px] font-medium">
                                      {item.processProgress}%
                                    </span>
                                  </div>
                                )}
                              </div>

                              {item.processedPreviewUrl && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateDraft(item.id, {
                                      showOriginalPreview:
                                        !item.showOriginalPreview,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[#535B3D] hover:underline"
                                >
                                  <Eye className="size-3" />
                                  {item.showOriginalPreview
                                    ? "Show Cutout"
                                    : "Compare Original"}
                                </button>
                              )}
                            </div>

                            {/* Primary Metadata & Extraction Controls */}
                            <div className="min-w-0 flex-1 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-medium text-[#6B6155]">
                                    Item {idx + 1}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium ${
                                      item.status === "saved" ||
                                      item.status === "approved"
                                        ? "bg-[#535B3D]/15 text-[#3E452D]"
                                        : item.status === "failed"
                                          ? "bg-[#FAF1EE] text-[#7A2E2A]"
                                          : item.status === "awaiting_approval"
                                            ? "bg-[#E6DFCE] text-[#3C352E]"
                                            : "bg-[#EFE7DB] text-[#4C443B]"
                                    }`}
                                  >
                                    {(item.status === "processing" ||
                                      item.status === "uploading" ||
                                      item.status === "validating") && (
                                      <Loader2 className="size-3 animate-spin" />
                                    )}
                                    {(item.status === "saved" ||
                                      item.status === "approved") && (
                                      <CheckCircle2 className="size-3" />
                                    )}
                                    {getStatusBadgeLabel(item.status)}
                                  </span>
                                  {item.status === "processing" &&
                                    item.processStage && (
                                      <span className="text-[11px] text-[#5E5449]">
                                        {item.processStage}
                                      </span>
                                    )}
                                </div>

                                {!isLocked && (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        replaceTargetIdRef.current = item.id;
                                        replaceInputRef.current?.click();
                                      }}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#535B3D] hover:underline"
                                    >
                                      <RefreshCw className="size-3" />
                                      Replace
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeDraft(item.id)}
                                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A2E2A] hover:underline"
                                    >
                                      <Trash2 className="size-3" />
                                      Remove
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Quality Warnings & Post-Extraction Review Diagnostics */}
                              {(item.qualityWarnings.length > 0 ||
                                (item.cutoutReport &&
                                  item.cutoutReport.warnings.length > 0 &&
                                  item.status === "awaiting_approval") ||
                                item.autoSwitchedFromFlatLay ||
                                (item.cutoutReport &&
                                  item.cutoutReport.removedSpeckCount > 0)) && (
                                <div className="space-y-1.5">
                                  {item.autoSwitchedFromFlatLay && (
                                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#535B3D]/12 px-2.5 py-0.5 text-[10.5px] font-medium text-[#3E452D]">
                                      <Sparkles className="size-3" />
                                      Auto-switched to Worn mode
                                    </div>
                                  )}

                                  {item.cutoutReport &&
                                    item.cutoutReport.removedSpeckCount > 0 && (
                                      <p className="text-[11px] text-[#535B3D]">
                                        Cleaned{" "}
                                        {item.cutoutReport.removedSpeckCount}{" "}
                                        tiny background{" "}
                                        {item.cutoutReport.removedSpeckCount === 1
                                          ? "speck"
                                          : "specks"}{" "}
                                        automatically.
                                      </p>
                                    )}

                                  {(item.qualityWarnings.length > 0 ||
                                    (item.status === "awaiting_approval" &&
                                      (item.cutoutReport?.warnings.length ??
                                        0) > 0)) && (
                                    <div className="flex items-start gap-2 rounded-xl border border-[#B7893D]/25 bg-[#FBF6EB] px-3 py-2 text-[11px] text-[#6B4F1D]">
                                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                      <div className="space-y-0.5">
                                        {item.qualityWarnings.map((w) => (
                                          <p key={w}>{w}</p>
                                        ))}
                                        {item.status === "awaiting_approval" &&
                                          item.cutoutReport?.warnings.map((w) => (
                                            <p key={w}>{w}</p>
                                          ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Blocking Validation or Processing Error */}
                              {(item.validationError || item.error) && (
                                <div className="flex items-start gap-2 rounded-xl border border-[#7A2E2A]/25 bg-[#FAF1EE] px-3 py-2 text-[11px] text-[#7A2E2A]">
                                  <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                                  <p>{item.validationError || item.error}</p>
                                </div>
                              )}

                              {/* Photo Type + Category + Name */}
                              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                <div>
                                  <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                    Photo Type
                                  </label>
                                  <select
                                    disabled={isLocked}
                                    value={item.photoMode}
                                    onChange={(e) =>
                                      updateDraft(item.id, {
                                        photoMode: e.target
                                          .value as PhotoProcessingMode,
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                  >
                                    <option value="flat-lay">
                                      Flat-lay / Hanger
                                    </option>
                                    <option value="worn">Worn / Selfie</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                    Category *
                                  </label>
                                  <select
                                    disabled={isLocked}
                                    value={item.category}
                                    onChange={(e) =>
                                      updateDraft(item.id, {
                                        category: e.target
                                          .value as WardrobeGarmentCategory,
                                      })
                                    }
                                    className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                  >
                                    {ADD_ITEM_CATEGORIES.map((c) => (
                                      <option key={c.id} value={c.id}>
                                        {c.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                    Item Name
                                  </label>
                                  <input
                                    type="text"
                                    disabled={isLocked}
                                    value={item.name}
                                    onChange={(e) =>
                                      updateDraft(item.id, {
                                        name: e.target.value,
                                      })
                                    }
                                    placeholder="e.g. Black Oversized Tee"
                                    className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                  />
                                </div>
                              </div>

                              {/* Per-Item Cutout Action Row */}
                              {!item.validationError &&
                                item.status !== "saved" &&
                                item.status !== "uploading" &&
                                item.status !== "processing" &&
                                item.status !== "validating" && (
                                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                    {item.status === "awaiting_approval" && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateDraft(item.id, {
                                            status: "approved",
                                          })
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-full bg-[#535B3D] px-3.5 py-1 text-[11px] font-medium text-[#FBF7F0] hover:bg-[#464D33]"
                                      >
                                        <Check className="size-3" />
                                        Approve Cutout
                                      </button>
                                    )}

                                    {item.photoMode === "flat-lay" &&
                                      (item.status === "awaiting_approval" ||
                                        item.status === "failed") && (
                                        <button
                                          type="button"
                                          disabled={extractingBatch}
                                          onClick={() =>
                                            void extractSingleItem(item, "worn")
                                          }
                                          className="inline-flex items-center gap-1.5 rounded-full border border-[#535B3D]/40 bg-[#F5EFE6] px-3.5 py-1 text-[11px] font-medium text-[#3E452D] hover:bg-[#EBE2D4] disabled:opacity-45"
                                        >
                                          <RefreshCw className="size-3" />
                                          Switch to Worn &amp; Retry
                                        </button>
                                      )}

                                    {(item.status === "failed" ||
                                      item.status === "awaiting_approval" ||
                                      item.status === "approved") &&
                                      Boolean(item.processedPreviewUrl) && (
                                      <button
                                        type="button"
                                        disabled={extractingBatch}
                                        onClick={() =>
                                          void extractSingleItem(item)
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-full border border-[#535B3D]/30 bg-white px-3.5 py-1 text-[11px] font-medium text-[#1E1A16] hover:bg-[#F5EFE6] disabled:opacity-45"
                                      >
                                        <Sparkles className="size-3 text-[#535B3D]" />
                                        Retry Extraction
                                      </button>
                                    )}

                                    {item.status !== "approved" &&
                                      item.status !== "failed" && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateDraft(item.id, {
                                            useOriginalFallback: true,
                                            showOriginalPreview: true,
                                            status: "approved",
                                            error: undefined,
                                          })
                                        }
                                        className="rounded-full border border-[#1E1A16]/15 bg-white/80 px-3 py-1 text-[11px] font-medium text-[#4C443B] hover:bg-white"
                                      >
                                        Use Original Photo
                                      </button>
                                    )}
                                  </div>
                                )}

                              {/* Optional Details Toggle */}
                              <button
                                type="button"
                                onClick={() =>
                                  updateDraft(item.id, {
                                    expanded: !item.expanded,
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#535B3D] hover:underline"
                              >
                                {item.expanded ? (
                                  <>
                                    <ChevronUp className="size-3.5" />
                                    Hide extra details
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="size-3.5" />
                                    Subcategory, colour, pattern &amp; notes
                                  </>
                                )}
                              </button>

                              {item.expanded && (
                                <div className="grid grid-cols-1 gap-2.5 border-t border-[#1E1A16]/8 pt-2.5 sm:grid-cols-3">
                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Subcategory
                                    </label>
                                    <select
                                      disabled={isLocked}
                                      value={item.subcategory}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          subcategory: e.target.value,
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    >
                                      <option value="">Select</option>
                                      {(catMeta?.subcategories ?? []).map(
                                        (s) => (
                                          <option key={s} value={s}>
                                            {s}
                                          </option>
                                        ),
                                      )}
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Main Colour
                                    </label>
                                    <input
                                      type="text"
                                      disabled={isLocked}
                                      value={item.color}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          color: e.target.value,
                                        })
                                      }
                                      placeholder="e.g. Black"
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    />
                                    <div className="mt-1.5 flex flex-wrap gap-1">
                                      {COLOR_PRESETS.map((c) => (
                                        <button
                                          key={c.name}
                                          type="button"
                                          disabled={isLocked}
                                          title={c.name}
                                          onClick={() =>
                                            updateDraft(item.id, {
                                              color: c.name,
                                              swatchHex: c.hex,
                                            })
                                          }
                                          className={`size-4 rounded-full border ${
                                            item.color === c.name
                                              ? "border-[#535B3D] ring-2 ring-[#535B3D]/40"
                                              : "border-[#1E1A16]/20"
                                          }`}
                                          style={{ backgroundColor: c.hex }}
                                        />
                                      ))}
                                    </div>
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Pattern
                                    </label>
                                    <select
                                      disabled={isLocked}
                                      value={item.pattern}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          pattern: e.target.value,
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    >
                                      <option value="">Select</option>
                                      {PATTERN_OPTIONS.map((p) => (
                                        <option key={p} value={p}>
                                          {p}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Style
                                    </label>
                                    <select
                                      disabled={isLocked}
                                      value={item.style}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          style: e.target.value,
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    >
                                      <option value="">Select</option>
                                      {STYLE_OPTIONS.map((s) => (
                                        <option key={s} value={s}>
                                          {s}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Occasion
                                    </label>
                                    <input
                                      type="text"
                                      disabled={isLocked}
                                      value={item.occasion}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          occasion: e.target.value,
                                        })
                                      }
                                      placeholder="e.g. Everyday, Work"
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Brand
                                    </label>
                                    <input
                                      type="text"
                                      disabled={isLocked}
                                      value={item.brand}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          brand: e.target.value,
                                        })
                                      }
                                      placeholder="Optional"
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    />
                                  </div>

                                  <div className="sm:col-span-3">
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Notes
                                    </label>
                                    <input
                                      type="text"
                                      disabled={isLocked}
                                      value={item.notes}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          notes: e.target.value,
                                        })
                                      }
                                      placeholder="Optional styling notes"
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Review Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1E1A16]/10 pt-4">
                    <button
                      type="button"
                      disabled={savingBatch || extractingBatch}
                      onClick={resetAll}
                      className="rounded-full border border-[#1E1A16]/15 bg-white/75 px-5 py-2.5 text-xs font-medium text-[#1E1A16] transition-colors hover:bg-white disabled:opacity-45"
                    >
                      Start Over
                    </button>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {awaitingApprovalCount > 0 && (
                        <button
                          type="button"
                          disabled={extractingBatch || savingBatch}
                          onClick={approveAllExtracted}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#535B3D]/35 bg-[#535B3D]/12 px-5 py-2.5 text-xs font-medium text-[#3E452D] transition-colors hover:bg-[#535B3D]/20 disabled:opacity-45"
                        >
                          <Check className="size-3.5" />
                          Approve All ({awaitingApprovalCount})
                        </button>
                      )}

                      {hasFailedUpload && (
                        <button
                          type="button"
                          disabled={savingBatch || extractingBatch}
                          onClick={() => void saveItems(true)}
                          className="inline-flex items-center gap-2 rounded-full border border-[#7A2E2A]/30 bg-[#FAF1EE] px-5 py-2.5 text-xs font-medium text-[#7A2E2A] transition-colors hover:bg-[#F5E4DF] disabled:opacity-45"
                        >
                          <RefreshCw className="size-3.5" />
                          Retry Failed
                        </button>
                      )}

                      {!allSaved && (
                        <button
                          type="button"
                          disabled={
                            savingBatch ||
                            extractingBatch ||
                            approvedCount === 0
                          }
                          onClick={() => void saveItems(false)}
                          className="inline-flex items-center gap-2 rounded-full bg-[#535B3D] px-6 py-2.5 text-xs font-medium text-[#FBF7F0] shadow-sm transition-colors hover:bg-[#464D33] disabled:pointer-events-none disabled:opacity-45"
                        >
                          {savingBatch ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin" />
                              Saving Approved...
                            </>
                          ) : (
                            <>Save Approved ({approvedCount})</>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
