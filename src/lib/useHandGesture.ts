"use client";
import { useEffect, useRef, useState, useCallback } from "react";

export type Gesture = "palm" | "shaka" | "thumbsup" | "both_palms" | "horns" | null;

type Landmark = { x: number; y: number; z: number };

function thumbExtended(lm: Landmark[]): boolean {
  const isRightHand = lm[17].x < lm[5].x;
  const xExtended = isRightHand ? lm[4].x < lm[3].x : lm[4].x > lm[3].x;
  return xExtended || lm[4].y < lm[3].y;
}

function fingerExtended(lm: Landmark[], tip: number, pip: number): boolean {
  return lm[tip].y < lm[pip].y;
}

function classifySingleHand(lm: Landmark[]): "palm" | "shaka" | "thumbsup" | "horns" | null {
  if (lm.length < 21) return null;

  const thumb = thumbExtended(lm);
  const index = fingerExtended(lm, 8, 6);
  const middle = fingerExtended(lm, 12, 10);
  const ring = fingerExtended(lm, 16, 14);
  const pinky = fingerExtended(lm, 20, 18);

  if (thumb && !index && !middle && !ring && !pinky) return "thumbsup";
  if (thumb && !index && !middle && !ring && pinky) return "shaka";
  if (index && !middle && !ring && pinky) return "horns";

  const count = [thumb, index, middle, ring, pinky].filter(Boolean).length;
  if (count >= 4) return "palm";

  return null;
}

export function useHandGesture(enabled: boolean) {
  const [gesture, setGesture] = useState<Gesture>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const handLandmarkerRef = useRef<any>(null);
  const rafRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const stableCountRef = useRef(0);
  const lastGestureRef = useRef<Gesture>(null);

  const cleanup = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (handLandmarkerRef.current) {
      handLandmarkerRef.current.close();
      handLandmarkerRef.current = null;
    }
    setCameraReady(false);
    setGesture(null);
  }, []);

  useEffect(() => {
    if (!enabled) {
      cleanup();
      return;
    }

    let cancelled = false;

    async function init() {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const { HandLandmarker, FilesetResolver } = vision;

        if (cancelled) return;

        const filesetResolver = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        if (cancelled) return;

        const handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 2,
        });

        if (cancelled) {
          handLandmarker.close();
          return;
        }

        handLandmarkerRef.current = handLandmarker;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: "user" },
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        const video = document.createElement("video");
        video.srcObject = stream;
        video.autoplay = true;
        video.playsInline = true;
        video.muted = true;
        await video.play();
        videoRef.current = video;

        setCameraReady(true);

        let lastTime = 0;
        function detect() {
          if (cancelled || !handLandmarkerRef.current || !videoRef.current) return;

          const now = performance.now();
          if (now - lastTime < 100) {
            rafRef.current = requestAnimationFrame(detect);
            return;
          }
          lastTime = now;

          try {
            const results = handLandmarkerRef.current.detectForVideo(videoRef.current, now);
            let g: Gesture = null;

            if (results.landmarks && results.landmarks.length >= 2) {
              // Two hands detected
              const h1 = classifySingleHand(results.landmarks[0]);
              const h2 = classifySingleHand(results.landmarks[1]);

              if (h1 === "palm" && h2 === "palm") {
                g = "both_palms";
              } else {
                // Use the first meaningful gesture from either hand
                g = h1 || h2;
              }
            } else if (results.landmarks && results.landmarks.length === 1) {
              g = classifySingleHand(results.landmarks[0]);
            }

            if (g === lastGestureRef.current) {
              stableCountRef.current++;
            } else {
              stableCountRef.current = 0;
              lastGestureRef.current = g;
            }

            // Require 4 stable frames (~400ms hold)
            if (stableCountRef.current >= 4) {
              setGesture(g);
            }

            if (!results.landmarks || results.landmarks.length === 0) {
              stableCountRef.current = 0;
              lastGestureRef.current = null;
              setGesture(null);
            }
          } catch {
            // ignore
          }

          rafRef.current = requestAnimationFrame(detect);
        }

        detect();
      } catch (err) {
        console.error("Hand gesture init failed:", err);
      }
    }

    init();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [enabled, cleanup]);

  return { gesture, cameraReady };
}
