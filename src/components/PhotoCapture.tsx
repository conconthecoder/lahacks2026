"use client";
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";

interface Props {
  image: string | null;
  onImageChange: (dataUrl: string | null) => void;
}

function cropToSquare(
  source: HTMLVideoElement | HTMLImageElement,
  size: number,
  scale: number,
  offsetX: number,
  offsetY: number
): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth || source.width;
  const sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight || source.height;
  // The visible region in source coordinates
  const visibleSize = Math.min(sw, sh) / scale;
  const cx = sw / 2 + offsetX * (sw / size);
  const cy = sh / 2 + offsetY * (sh / size);
  const sx = cx - visibleSize / 2;
  const sy = cy - visibleSize / 2;
  ctx.drawImage(source, sx, sy, visibleSize, visibleSize, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.85);
}

function simpleSquareCrop(source: HTMLVideoElement | HTMLImageElement, size: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const sw = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth || source.width;
  const sh = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight || source.height;
  const crop = Math.min(sw, sh);
  const sx = (sw - crop) / 2;
  const sy = (sh - crop) / 2;
  ctx.drawImage(source, sx, sy, crop, crop, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.85);
}

type Mode = "idle" | "camera" | "preview";

export function PhotoCapture({ image, onImageChange }: Props) {
  const [mode, setMode] = useState<Mode>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewSource, setPreviewSource] = useState<"file" | "camera">("file");
  const [zoom, setZoom] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // For camera snap, store the raw data url
  const rawSnapRef = useRef<string | null>(null);

  // Use callback ref so the stream attaches as soon as the video element mounts
  const videoCallbackRef = useCallback(
    (node: HTMLVideoElement | null) => {
      (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = node;
      if (node && streamRef.current) {
        node.srcObject = streamRef.current;
        node.play().catch(() => {});
      }
    },
    []
  );

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
      });
      streamRef.current = stream;
      setMode("camera");
    } catch (err) {
      console.error("Camera access denied:", err);
    }
  }, []);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const takePhoto = useCallback(() => {
    if (!videoRef.current) return;
    // Capture raw full-res snap
    const raw = simpleSquareCrop(videoRef.current, 400);
    rawSnapRef.current = raw;
    stopCamera();
    setPreviewUrl(raw);
    setPreviewSource("camera");
    setZoom(1);
    setMode("preview");
  }, [stopCamera]);

  const cancelCamera = useCallback(() => {
    stopCamera();
    setMode("idle");
  }, [stopCamera]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const buffer = await file.arrayBuffer();
    const blob = new Blob([buffer], { type: file.type });
    e.target.value = "";
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    setPreviewSource("file");
    setZoom(1);
    setMode("preview");
  };

  const confirmPhoto = useCallback(() => {
    if (!previewUrl) return;
    // Load the preview image and crop with current zoom
    const img = document.createElement("img");
    img.onload = () => {
      const result = cropToSquare(img, 200, zoom, 0, 0);
      onImageChange(result);
      if (previewSource === "file") URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setMode("idle");
    };
    img.onerror = () => {
      console.error("Failed to process image");
      if (previewSource === "file") URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setMode("idle");
    };
    img.src = previewUrl;
  }, [previewUrl, previewSource, zoom, onImageChange]);

  const cancelPreview = useCallback(() => {
    if (previewUrl && previewSource === "file") URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setMode("idle");
  }, [previewUrl, previewSource]);

  return (
    <div className="flex flex-col items-center gap-3">
      <AnimatePresence mode="wait">
        {/* CAMERA MODE */}
        {mode === "camera" && (
          <motion.div
            key="camera"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex flex-col items-center"
          >
            <div className="size-40 rounded-full overflow-hidden border-2 border-amber-700 bg-black">
              <video
                ref={videoCallbackRef}
                autoPlay
                playsInline
                muted
                className="size-full object-cover"
              />
            </div>
            <div className="flex gap-2 mt-3">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={takePhoto}
                className="px-5 py-1.5 bg-stone-900 text-stone-50 text-[10px] uppercase tracking-[0.2em] cursor-pointer"
              >
                snap
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={cancelCamera}
                className="px-4 py-1.5 border border-stone-300 text-stone-500 text-[10px] uppercase tracking-[0.2em] cursor-pointer"
              >
                cancel
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* PREVIEW / CROP MODE */}
        {mode === "preview" && previewUrl && (
          <motion.div
            key="preview-crop"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="flex flex-col items-center gap-3"
          >
            <div className="size-40 rounded-full overflow-hidden border-2 border-amber-700 bg-black">
              <img
                src={previewUrl}
                alt="preview"
                className="size-full object-cover"
                style={{ transform: `scale(${zoom})` }}
                draggable={false}
              />
            </div>

            {/* zoom slider */}
            <div className="flex items-center gap-2 w-48">
              <span className="text-[9px] text-stone-400">-</span>
              <input
                type="range"
                min="1"
                max="3"
                step="0.1"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 accent-amber-700 h-1"
              />
              <span className="text-[9px] text-stone-400">+</span>
            </div>

            <div className="flex gap-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={confirmPhoto}
                className="px-5 py-1.5 bg-stone-900 text-stone-50 text-[10px] uppercase tracking-[0.2em] cursor-pointer"
              >
                use photo
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={cancelPreview}
                className="px-4 py-1.5 border border-stone-300 text-stone-500 text-[10px] uppercase tracking-[0.2em] cursor-pointer"
              >
                retake
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* IDLE MODE */}
        {mode === "idle" && (
          <motion.div
            key="idle"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-3"
          >
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="size-32 rounded-full overflow-hidden border-2 border-dashed border-stone-300 flex items-center justify-center cursor-pointer bg-stone-100 hover:border-amber-700 transition-colors"
              onClick={() => fileRef.current?.click()}
            >
              {image ? (
                <img src={image} alt="agent" className="size-full object-cover" />
              ) : (
                <div className="text-center">
                  <svg className="mx-auto mb-1" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" className="text-stone-400" />
                    <circle cx="12" cy="13" r="4" className="text-stone-400" />
                  </svg>
                  <span className="text-[9px] uppercase tracking-wider text-stone-400">add photo</span>
                </div>
              )}
            </motion.div>

            <div className="flex gap-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={startCamera}
                className="text-[9px] uppercase tracking-[0.2em] text-stone-500 hover:text-amber-800 cursor-pointer"
              >
                take photo
              </motion.button>
              <span className="text-stone-300">|</span>
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => fileRef.current?.click()}
                className="text-[9px] uppercase tracking-[0.2em] text-stone-500 hover:text-amber-800 cursor-pointer"
              >
                upload
              </motion.button>
              {image && (
                <>
                  <span className="text-stone-300">|</span>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => onImageChange(null)}
                    className="text-[9px] uppercase tracking-[0.2em] text-stone-400 hover:text-red-600 cursor-pointer"
                  >
                    remove
                  </motion.button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        className="hidden"
      />
    </div>
  );
}
