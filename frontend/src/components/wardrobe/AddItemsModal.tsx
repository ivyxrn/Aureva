import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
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
import { uploadWardrobeItemApi, type ApiWardrobeItem } from "@/lib/api";
import { processGarmentImage, validateImageFile } from "@/lib/imageProcessor";

type AddStep = "choose" | "camera" | "upload" | "review";
type ItemUploadStatus = "waiting" | "processing" | "uploading" | "saved" | "failed";

interface DraftWardrobeItem {
  id: string;
  blob: Blob;
  previewUrl: string;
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
  status: ItemUploadStatus;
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
const PATTERN_OPTIONS = ["Plain", "Striped", "Floral", "Checked", "Graphic", "Textured"];
const STYLE_OPTIONS = ["Casual", "Minimal", "Tailored", "Streetwear", "Evening", "Sporty"];

interface AddItemsModalProps {
  open: boolean;
  accessToken: string | null;
  defaultCategory?: WardrobeGarmentCategory;
  onClose: () => void;
  onItemsSaved: (savedItems: WardrobeItem[]) => void;
}

export function mapApiItemToWardrobeItem(api: ApiWardrobeItem): WardrobeItem {
  const cat = (
    ["tops", "jackets", "bottoms", "dresses", "shoes", "accessories", "other"].includes(
      api.category,
    )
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
  const [savingBatch, setSavingBatch] = React.useState(false);
  const [batchError, setBatchError] = React.useState<string | null>(null);
  const [batchSuccessCount, setBatchSuccessCount] = React.useState(0);

  const replaceInputRef = React.useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = React.useRef<string | null>(null);

  const resetAll = React.useCallback(() => {
    setDrafts((prev) => {
      for (const d of prev) {
        URL.revokeObjectURL(d.previewUrl);
      }
      return [];
    });
    setStep("choose");
    setBatchCategory(defaultCategory);
    setBatchSeason("Everyday");
    setSavingBatch(false);
    setBatchError(null);
    setBatchSuccessCount(0);
  }, [defaultCategory]);

  React.useEffect(() => {
    if (!open) {
      resetAll();
    }
  }, [open, resetAll]);

  const handleClose = () => {
    if (savingBatch) return;
    onClose();
  };

  const handleCameraFinish = (captured: CapturedDraftPhoto[]) => {
    const mapped: DraftWardrobeItem[] = captured.map((c) => ({
      id: c.id,
      blob: c.blob,
      previewUrl: c.previewUrl,
      name: "",
      category: c.category,
      subcategory: "",
      color: "",
      swatchHex: "#535B3D",
      pattern: "",
      style: "",
      occasion: "",
      brand: "",
      season: "Everyday",
      notes: "",
      expanded: false,
      status: "waiting",
    }));
    setDrafts(mapped);
    setStep("review");
  };

  const handleUploadFinish = (uploaded: UploadedDraftPhoto[]) => {
    const mapped: DraftWardrobeItem[] = uploaded.map((u) => ({
      id: u.id,
      blob: u.file,
      previewUrl: u.previewUrl,
      name: u.name,
      category: u.category,
      subcategory: "",
      color: "",
      swatchHex: "#535B3D",
      pattern: "",
      style: "",
      occasion: "",
      brand: "",
      season: "Everyday",
      notes: "",
      expanded: false,
      status: "waiting",
    }));
    setDrafts(mapped);
    setStep("review");
  };

  const updateDraft = (id: string, patch: Partial<DraftWardrobeItem>) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    );
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => {
      const target = prev.find((d) => d.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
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

    setBatchError(null);
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== targetId) return d;
        URL.revokeObjectURL(d.previewUrl);
        return {
          ...d,
          blob: file,
          previewUrl: URL.createObjectURL(file),
          status: "waiting",
          error: undefined,
        };
      }),
    );
  };

  const applyCategoryToAll = (cat: WardrobeGarmentCategory) => {
    setBatchCategory(cat);
    setDrafts((prev) =>
      prev.map((d) =>
        d.status === "saved" ? d : { ...d, category: cat },
      ),
    );
  };

  const applySeasonToAll = (season: string) => {
    setBatchSeason(season);
    setDrafts((prev) =>
      prev.map((d) => (d.status === "saved" ? d : { ...d, season })),
    );
  };

  const saveItems = async (onlyFailed = false) => {
    if (!accessToken) {
      setBatchError("Your session has expired. Please sign in again.");
      return;
    }

    const targets = drafts.filter((d) =>
      onlyFailed ? d.status === "failed" : d.status !== "saved",
    );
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
          updateDraft(item.id, { status: "processing", error: undefined });
          const processed = await processGarmentImage(item.blob);

          updateDraft(item.id, { status: "uploading" });
          const ext = processed.mimeType === "image/webp" ? "webp" : "jpg";
          const formData = new FormData();
          formData.append(
            "image",
            processed.originalBlob,
            `original.${ext}`,
          );
          formData.append(
            "thumbnail",
            processed.thumbnailBlob,
            `thumbnail.${ext}`,
          );
          formData.append("category", item.category);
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

          const { item: apiItem } = await uploadWardrobeItemApi(
            accessToken,
            formData,
          );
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
        `${failedCount} ${failedCount === 1 ? "item" : "items"} failed to save. Review the errors below and click Retry Failed.`,
      );
    } else {
      window.setTimeout(() => {
        onClose();
      }, 650);
    }
  };

  const hasFailed = drafts.some((d) => d.status === "failed");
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
            className="relative flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[28px] border border-white/85 bg-[#FBF7F0]/96 shadow-[0_32px_84px_rgba(28,22,16,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#1E1A16]/10 px-6 py-4 sm:px-7">
              <div>
                <h2 className="font-editorial text-[26px] font-normal leading-tight text-[#1E1A16] sm:text-[30px]">
                  {step === "choose" && "Add to Your Archive"}
                  {step === "camera" && "Take Garment Photos"}
                  {step === "upload" && "Upload Garment Photos"}
                  {step === "review" && "Review & Add Details"}
                </h2>
                <p className="mt-0.5 text-xs text-[#5E5449]">
                  {step === "choose" &&
                    "Capture garments with your camera or upload from your device."}
                  {step === "camera" &&
                    "Capture multiple pieces in one session with category silhouette guides."}
                  {step === "upload" &&
                    "Select one or more clothing photographs to add to your wardrobe."}
                  {step === "review" &&
                    "Assign categories and optional details, then save the whole batch."}
                </p>
              </div>
              <button
                type="button"
                disabled={savingBatch}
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
                        htmlFor="batch-category"
                        className="text-xs text-[#4C443B]"
                      >
                        Category:
                      </label>
                      <select
                        id="batch-category"
                        disabled={savingBatch}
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
                        disabled={savingBatch}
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
                        {batchSuccessCount === 1 ? "item" : "items"} saved to
                        your wardrobe!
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

                  {/* Per-item Metadata Cards */}
                  <div className="space-y-3">
                    {drafts.map((item, idx) => {
                      const catMeta = ADD_ITEM_CATEGORIES.find(
                        (c) => c.id === item.category,
                      );
                      const isLocked =
                        savingBatch || item.status === "saved";

                      return (
                        <div
                          key={item.id}
                          className="rounded-2xl border border-white/85 bg-white/72 p-3.5 shadow-sm"
                        >
                          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start">
                            {/* Thumbnail + Status */}
                            <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-[#EFE7DB]">
                              <img
                                src={item.previewUrl}
                                alt={item.name || `Item ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                            </div>

                            {/* Primary Metadata */}
                            <div className="min-w-0 flex-1 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-medium text-[#6B6155]">
                                    Item {idx + 1}
                                  </span>
                                  {item.status !== "waiting" && (
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-medium ${
                                        item.status === "saved"
                                          ? "bg-[#535B3D]/15 text-[#3E452D]"
                                          : item.status === "failed"
                                            ? "bg-[#FAF1EE] text-[#7A2E2A]"
                                            : "bg-[#EFE7DB] text-[#4C443B]"
                                      }`}
                                    >
                                      {(item.status === "processing" ||
                                        item.status === "uploading") && (
                                        <Loader2 className="size-3 animate-spin" />
                                      )}
                                      {item.status === "saved" && (
                                        <CheckCircle2 className="size-3" />
                                      )}
                                      {item.status === "processing" &&
                                        "Processing"}
                                      {item.status === "uploading" &&
                                        "Uploading"}
                                      {item.status === "saved" && "Saved"}
                                      {item.status === "failed" && "Failed"}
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

                              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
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
                                    {(catMeta?.subcategories ?? []).map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </div>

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
                                    Add colour, pattern, style &amp; notes
                                  </>
                                )}
                              </button>

                              {item.expanded && (
                                <div className="grid grid-cols-1 gap-2.5 border-t border-[#1E1A16]/8 pt-2.5 sm:grid-cols-3">
                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Main Colour
                                    </label>
                                    <div className="mt-1 flex items-center gap-1.5">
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
                                        className="w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                      />
                                    </div>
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

                                  <div>
                                    <label className="block text-[10px] font-medium uppercase tracking-[0.14em] text-[#6B6155]">
                                      Season
                                    </label>
                                    <select
                                      disabled={isLocked}
                                      value={item.season}
                                      onChange={(e) =>
                                        updateDraft(item.id, {
                                          season: e.target.value,
                                        })
                                      }
                                      className="mt-1 w-full rounded-lg border border-[#1E1A16]/15 bg-white px-2.5 py-1.5 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                                    >
                                      {SEASON_OPTIONS.map((s) => (
                                        <option key={s} value={s}>
                                          {s}
                                        </option>
                                      ))}
                                    </select>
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

                              {item.error && (
                                <p className="text-[11px] text-[#7A2E2A]">
                                  {item.error}
                                </p>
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
                      disabled={savingBatch}
                      onClick={() => setStep("choose")}
                      className="rounded-full border border-[#1E1A16]/15 bg-white/75 px-5 py-2.5 text-xs font-medium text-[#1E1A16] transition-colors hover:bg-white disabled:opacity-45"
                    >
                      Start Over
                    </button>

                    <div className="flex items-center gap-2.5">
                      {hasFailed && (
                        <button
                          type="button"
                          disabled={savingBatch}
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
                          disabled={savingBatch || drafts.length === 0}
                          onClick={() => void saveItems(false)}
                          className="inline-flex items-center gap-2 rounded-full bg-[#535B3D] px-6 py-2.5 text-xs font-medium text-[#FBF7F0] shadow-sm transition-colors hover:bg-[#464D33] disabled:pointer-events-none disabled:opacity-45"
                        >
                          {savingBatch ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin" />
                              Saving Items...
                            </>
                          ) : (
                            <>Save All ({drafts.filter((d) => d.status !== "saved").length})</>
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
