import * as React from "react";
import {
  AlertCircle,
  Camera,
  Check,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { CategorySilhouette } from "@/components/wardrobe/CategorySilhouette";
import {
  ADD_ITEM_CATEGORIES,
  type WardrobeGarmentCategory,
} from "@/data/wardrobeItems";

export interface CapturedDraftPhoto {
  id: string;
  blob: Blob;
  previewUrl: string;
  category: WardrobeGarmentCategory;
  subcategory?: string;
}

interface CameraCaptureViewProps {
  initialCategory: WardrobeGarmentCategory;
  initialPhotos: CapturedDraftPhoto[];
  onFinish: (photos: CapturedDraftPhoto[]) => void;
  onCancel: () => void;
}

export function CameraCaptureView({
  initialCategory,
  initialPhotos,
  onFinish,
  onCancel,
}: CameraCaptureViewProps) {
  const [category, setCategory] =
    React.useState<WardrobeGarmentCategory>(initialCategory);
  const [photos, setPhotos] =
    React.useState<CapturedDraftPhoto[]>(initialPhotos);
  const [facingMode, setFacingMode] = React.useState<"environment" | "user">(
    "environment",
  );
  const [hasMultipleCameras, setHasMultipleCameras] = React.useState(false);
  const [cameraReady, setCameraReady] = React.useState(false);
  const [cameraError, setCameraError] = React.useState<string | null>(null);
  const [retakeTargetId, setRetakeTargetId] = React.useState<string | null>(
    null,
  );
  const [flashActive, setFlashActive] = React.useState(false);

  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);

  const stopStream = React.useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = React.useCallback(
    async (mode: "environment" | "user") => {
      stopStream();
      setCameraReady(false);
      setCameraError(null);

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError(
          "Camera access is not supported in this browser. Please use Upload Photos instead.",
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter((d) => d.kind === "videoinput");
        setHasMultipleCameras(videoInputs.length > 1);
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError(
            "Camera permission was denied. Please allow camera access in your browser settings or use Upload Photos.",
          );
        } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
          setCameraError(
            "No camera was found on this device. Please use Upload Photos instead.",
          );
        } else {
          setCameraError(
            "Unable to start the camera right now. Please check permissions or use Upload Photos.",
          );
        }
      }
    },
    [stopStream],
  );

  React.useEffect(() => {
    void startCamera(facingMode);
    return () => {
      stopStream();
    };
  }, [facingMode, startCamera, stopStream]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || !cameraReady || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    // Capture directly from the underlying video stream (never includes SVG silhouette)
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    setFlashActive(true);
    window.setTimeout(() => setFlashActive(false), 150);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const previewUrl = URL.createObjectURL(blob);

        if (retakeTargetId) {
          setPhotos((prev) =>
            prev.map((p) => {
              if (p.id !== retakeTargetId) return p;
              URL.revokeObjectURL(p.previewUrl);
              return {
                ...p,
                blob,
                previewUrl,
                category,
              };
            }),
          );
          setRetakeTargetId(null);
        } else {
          const id =
            typeof crypto !== "undefined" && crypto.randomUUID
              ? crypto.randomUUID()
              : `cap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

          setPhotos((prev) => [
            ...prev,
            {
              id,
              blob,
              previewUrl,
              category,
            },
          ]);
        }
      },
      "image/jpeg",
      0.92,
    );
  };

  const handleDeletePhoto = (id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
    if (retakeTargetId === id) {
      setRetakeTargetId(null);
    }
  };

  const handleSwitchCamera = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  const handleFinish = () => {
    stopStream();
    onFinish(photos);
  };

  const handleCancel = () => {
    stopStream();
    onCancel();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top Category Selector Strip */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#5E5449]">
            Garment Silhouette Guide
          </span>
          {retakeTargetId && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#535B3D]/14 px-3 py-0.5 text-[11px] font-medium text-[#3E452D]">
              Retaking selected photo
              <button
                type="button"
                onClick={() => setRetakeTargetId(null)}
                className="underline hover:no-underline"
              >
                Cancel
              </button>
            </span>
          )}
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {ADD_ITEM_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-all ${
                  active
                    ? "border-[#535B3D] bg-[#535B3D] text-[#FBF7F0] shadow-sm"
                    : "border-[#1E1A16]/12 bg-white/75 text-[#4A4239] hover:bg-white"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Camera Viewport with Transparent Silhouette Overlay */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[22px] border border-[#1E1A16]/15 bg-[#1B1815] sm:aspect-[16/10]">
        {cameraError ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center text-[#FBF7F0]">
            <AlertCircle className="size-8 text-[#E8A598]" />
            <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-[#EFE7DB]">
              {cameraError}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void startCamera(facingMode)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/25"
              >
                <RotateCcw className="size-3.5" />
                Retry Camera
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#535B3D] px-4 py-2 text-xs font-medium text-[#FBF7F0] hover:bg-[#464D33]"
              >
                Back to Options
              </button>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
            <CategorySilhouette category={category} />
            {flashActive && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-white/75"
              />
            )}

            {/* Top-right camera switch & close controls */}
            <div className="absolute right-3 top-3 flex items-center gap-2">
              {hasMultipleCameras && (
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  aria-label="Switch camera"
                  title="Switch camera"
                  className="inline-flex size-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
                >
                  <RefreshCw className="size-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleCancel}
                aria-label="Close camera"
                className="inline-flex size-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Capture count badge */}
            <div className="absolute left-3 top-3 rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
              {photos.length} {photos.length === 1 ? "photo" : "photos"} captured
            </div>
          </>
        )}
      </div>

      {/* Capture Queue Thumbnail Strip */}
      {photos.length > 0 && (
        <div className="flex items-center gap-2.5 overflow-x-auto rounded-2xl border border-[#1E1A16]/10 bg-white/55 p-2.5">
          {photos.map((photo, idx) => {
            const isRetaking = retakeTargetId === photo.id;
            return (
              <div
                key={photo.id}
                className={`group relative size-16 shrink-0 overflow-hidden rounded-xl border bg-[#EFE7DB] ${
                  isRetaking
                    ? "border-[#535B3D] ring-2 ring-[#535B3D]/40"
                    : "border-white/80"
                }`}
              >
                <img
                  src={photo.previewUrl}
                  alt={`Captured garment ${idx + 1}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center gap-1 bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => {
                      setCategory(photo.category);
                      setRetakeTargetId(photo.id);
                    }}
                    aria-label={`Retake photo ${idx + 1}`}
                    title="Retake"
                    className="inline-flex size-6 items-center justify-center rounded-full bg-white/90 text-[#1E1A16] hover:bg-white"
                  >
                    <RotateCcw className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(photo.id)}
                    aria-label={`Delete photo ${idx + 1}`}
                    title="Delete"
                    className="inline-flex size-6 items-center justify-center rounded-full bg-white/90 text-[#7A2E2A] hover:bg-white"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={handleCancel}
          className="rounded-full border border-[#1E1A16]/15 bg-white/75 px-5 py-2.5 text-xs font-medium text-[#1E1A16] transition-colors hover:bg-white"
        >
          Cancel
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!cameraReady || Boolean(cameraError)}
            onClick={handleCapture}
            className="inline-flex items-center gap-2 rounded-full border border-[#535B3D] bg-white px-5 py-2.5 text-xs font-medium text-[#1E1A16] shadow-sm transition-colors hover:bg-[#F5EFE6] disabled:pointer-events-none disabled:opacity-45"
          >
            <Camera className="size-4 text-[#535B3D]" />
            {retakeTargetId ? "Capture Replacement" : "Capture Photo"}
          </button>

          <button
            type="button"
            disabled={photos.length === 0}
            onClick={handleFinish}
            className="inline-flex items-center gap-2 rounded-full bg-[#535B3D] px-6 py-2.5 text-xs font-medium text-[#FBF7F0] shadow-sm transition-colors hover:bg-[#464D33] disabled:pointer-events-none disabled:opacity-45"
          >
            <Check className="size-4" />
            Finish &amp; Review ({photos.length})
          </button>
        </div>
      </div>
    </div>
  );
}
