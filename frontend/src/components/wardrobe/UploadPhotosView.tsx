import * as React from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ImagePlus,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  ADD_ITEM_CATEGORIES,
  type WardrobeGarmentCategory,
} from "@/data/wardrobeItems";
import {
  MAX_BATCH_UPLOAD_COUNT,
  validateImageFile,
} from "@/lib/imageProcessor";

export interface UploadedDraftPhoto {
  id: string;
  file: File;
  previewUrl: string;
  category: WardrobeGarmentCategory;
  name: string;
}

interface UploadPhotosViewProps {
  initialPhotos: UploadedDraftPhoto[];
  onFinish: (photos: UploadedDraftPhoto[]) => void;
  onCancel: () => void;
}

const PHOTOGRAPHY_TIPS = [
  "Place clothing on a clean, plain surface.",
  "Make sure the entire garment is visible.",
  "Photograph from directly above when possible.",
  "Use sufficient lighting and avoid harsh shadows.",
  "Do not overlap multiple garments.",
  "Keep clothing centred and avoid blurry photographs.",
];

export function UploadPhotosView({
  initialPhotos,
  onFinish,
  onCancel,
}: UploadPhotosViewProps) {
  const [photos, setPhotos] =
    React.useState<UploadedDraftPhoto[]>(initialPhotos);
  const [dragActive, setDragActive] = React.useState(false);
  const [validationError, setValidationError] = React.useState<string | null>(
    null,
  );
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const replaceInputRef = React.useRef<HTMLInputElement | null>(null);
  const replaceTargetIdRef = React.useRef<string | null>(null);

  const addFiles = React.useCallback((fileList: FileList | File[]) => {
    setValidationError(null);
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const errors: string[] = [];
    const validPhotos: UploadedDraftPhoto[] = [];

    setPhotos((prev) => {
      const remainingSlots = MAX_BATCH_UPLOAD_COUNT - prev.length;
      if (remainingSlots <= 0) {
        setValidationError(
          `You can upload up to ${MAX_BATCH_UPLOAD_COUNT} photographs per batch.`,
        );
        return prev;
      }

      const slice = incoming.slice(0, remainingSlots);
      if (incoming.length > remainingSlots) {
        errors.push(
          `Only ${remainingSlots} more ${remainingSlots === 1 ? "photo" : "photos"} can be added (batch limit ${MAX_BATCH_UPLOAD_COUNT}).`,
        );
      }

      for (const file of slice) {
        const err = validateImageFile(file);
        if (err) {
          errors.push(err);
          continue;
        }
        const id =
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `upl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        const baseName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();
        validPhotos.push({
          id,
          file,
          previewUrl: URL.createObjectURL(file),
          category: "tops",
          name: baseName.length > 1 ? baseName : "",
        });
      }

      if (errors.length > 0) {
        setValidationError(errors[0] ?? null);
      }
      return [...prev, ...validPhotos];
    });
  }, []);

  const handleReplaceFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetId = replaceTargetIdRef.current;
    e.target.value = "";
    if (!file || !targetId) return;

    const err = validateImageFile(file);
    if (err) {
      setValidationError(err);
      return;
    }

    setValidationError(null);
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== targetId) return p;
        URL.revokeObjectURL(p.previewUrl);
        return {
          ...p,
          file,
          previewUrl: URL.createObjectURL(file),
        };
      }),
    );
  };

  const handleRemove = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Photography Guidelines + Pictorial Examples */}
      <div className="rounded-2xl border border-[#1E1A16]/10 bg-white/55 p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#535B3D]">
          For better wardrobe photographs
        </p>
        <p className="mt-1 text-xs text-[#4C443B]">
          The better the photo quality you upload, the more accurate style
          recommendations will be provided.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
          <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs text-[#4C443B] sm:grid-cols-2 md:col-span-7 md:grid-cols-1">
            {PHOTOGRAPHY_TIPS.map((tip) => (
              <li key={tip} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[#535B3D]/70"
                />
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          {/* Pictorial Do / Don't Examples */}
          <div className="grid grid-cols-2 gap-2.5 md:col-span-5">
            {/* Good Example */}
            <div className="flex flex-col items-center rounded-xl border border-[#535B3D]/25 bg-[#FBF7F0] p-2.5 text-center">
              <div className="relative flex h-20 w-full items-center justify-center rounded-lg bg-[#EFE7DB]/75">
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 inline-flex size-4 items-center justify-center rounded-full bg-[#535B3D] text-[#FBF7F0]"
                >
                  <Check className="size-2.5 stroke-[2.5]" />
                </span>
                <svg
                  viewBox="0 0 80 72"
                  fill="none"
                  className="h-14 w-16"
                  aria-hidden="true"
                >
                  <path
                    d="M28 12 L16 18 L8 31 L18 37 L24 28 L24 62 L56 62 L56 28 L62 37 L72 31 L64 18 L52 12 C48 18 32 18 28 12 Z"
                    fill="#535B3D"
                    fillOpacity="0.16"
                    stroke="#535B3D"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="mt-1.5 text-[10.5px] font-medium text-[#3E452D]">
                Centred &amp; flat
              </span>
            </div>

            {/* Avoid Example */}
            <div className="flex flex-col items-center rounded-xl border border-[#7A2E2A]/22 bg-[#FAF1EE]/65 p-2.5 text-center">
              <div className="relative flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-[#EFE7DB]/65">
                <span
                  aria-hidden="true"
                  className="absolute right-1.5 top-1.5 z-10 inline-flex size-4 items-center justify-center rounded-full bg-[#7A2E2A] text-[#FBF7F0]"
                >
                  <X className="size-2.5 stroke-[2.5]" />
                </span>
                <svg
                  viewBox="0 0 80 72"
                  fill="none"
                  className="h-14 w-16"
                  aria-hidden="true"
                >
                  {/* Harsh shadow blob */}
                  <ellipse cx="44" cy="48" rx="22" ry="12" fill="#1E1A16" fillOpacity="0.12" />
                  {/* Overlapping / cropped garments */}
                  <path
                    d="M16 16 L6 24 L2 36 L12 40 L16 32 L16 68 L44 68 L44 32 L50 24 L38 16 Z"
                    fill="#7A2E2A"
                    fillOpacity="0.14"
                    stroke="#7A2E2A"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                    transform="rotate(-12 30 42)"
                  />
                  <path
                    d="M42 22 L68 22 L74 68 L58 68 L54 42 L50 68 L36 68 Z"
                    fill="#1E1A16"
                    fillOpacity="0.08"
                    stroke="#7A2E2A"
                    strokeWidth="1.3"
                    strokeDasharray="3 2"
                  />
                </svg>
              </div>
              <span className="mt-1.5 text-[10.5px] font-medium text-[#7A2E2A]">
                Overlapping / cropped
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Drag & Drop + File Picker Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-[22px] border-2 border-dashed px-6 py-7 text-center transition-colors ${
          dragActive
            ? "border-[#535B3D] bg-[#535B3D]/10"
            : "border-[#1E1A16]/18 bg-white/45 hover:border-[#535B3D]/55 hover:bg-white/70"
        }`}
      >
        <span className="inline-flex size-11 items-center justify-center rounded-full border border-[#1E1A16]/10 bg-white/85 text-[#535B3D] shadow-sm">
          <Upload className="size-5 stroke-[1.6]" />
        </span>
        <p className="mt-3 text-sm font-medium text-[#1E1A16]">
          Drop clothing photographs here, or{" "}
          <span className="text-[#535B3D] underline underline-offset-4">
            browse files
          </span>
        </p>
        <p className="mt-1 text-xs text-[#6B6155]">
          JPEG, PNG, or WebP &bull; Up to 12 MB each &bull; Max{" "}
          {MAX_BATCH_UPLOAD_COUNT} items per batch
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleReplaceFile}
        />
      </div>

      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[#7A2E2A]/25 bg-[#FAF1EE] px-4 py-2.5 text-xs text-[#7A2E2A]"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <p>{validationError}</p>
        </div>
      )}

      {/* Selected Photos Review Gallery */}
      {photos.length > 0 && (
        <div className="max-h-[280px] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {photos.map((photo, idx) => (
              <div
                key={photo.id}
                className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/70 p-2.5 shadow-sm"
              >
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-[#EFE7DB]">
                  <img
                    src={photo.previewUrl}
                    alt={photo.name || `Selected garment ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <input
                    type="text"
                    value={photo.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPhotos((prev) =>
                        prev.map((p) =>
                          p.id === photo.id ? { ...p, name: val } : p,
                        ),
                      );
                    }}
                    placeholder="Optional item name"
                    className="w-full rounded-lg border border-[#1E1A16]/12 bg-white/85 px-2.5 py-1 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                  />

                  <select
                    value={photo.category}
                    onChange={(e) => {
                      const cat = e.target.value as WardrobeGarmentCategory;
                      setPhotos((prev) =>
                        prev.map((p) =>
                          p.id === photo.id ? { ...p, category: cat } : p,
                        ),
                      );
                    }}
                    aria-label="Category"
                    className="w-full rounded-lg border border-[#1E1A16]/12 bg-white/85 px-2 py-1 text-xs text-[#1E1A16] outline-none focus:border-[#535B3D]"
                  >
                    {ADD_ITEM_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        replaceTargetIdRef.current = photo.id;
                        replaceInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#535B3D] hover:underline"
                    >
                      <RefreshCw className="size-3" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(photo.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A2E2A] hover:underline"
                    >
                      <Trash2 className="size-3" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-[#1E1A16]/15 bg-white/75 px-5 py-2.5 text-xs font-medium text-[#1E1A16] transition-colors hover:bg-white"
          >
            Back
          </button>
          {photos.length > 0 && photos.length < MAX_BATCH_UPLOAD_COUNT && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1E1A16]/15 bg-white/75 px-4 py-2.5 text-xs font-medium text-[#1E1A16] transition-colors hover:bg-white"
            >
              <ImagePlus className="size-3.5" />
              Add More
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={photos.length === 0}
          onClick={() => onFinish(photos)}
          className="inline-flex items-center gap-2 rounded-full bg-[#535B3D] px-6 py-2.5 text-xs font-medium text-[#FBF7F0] shadow-sm transition-colors hover:bg-[#464D33] disabled:pointer-events-none disabled:opacity-45"
        >
          Continue to Metadata ({photos.length})
          <ArrowRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
