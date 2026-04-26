"use client";
import { useEffect, useRef, useCallback, useState } from "react";

interface PiPState {
  task: string;
  timeLabel: string;
  goalName: string;
  progress: number;
  paused: boolean;
}

export function usePiP(state: PiPState, onTogglePause: () => void, onSkip: () => void) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rafRef = useRef<number>(0);
  const [pipActive, setPipActive] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Update tab title with timer when session is active
  useEffect(() => {
    if (state.timeLabel) {
      document.title = `${state.paused ? "⏸ " : ""}${state.timeLabel} — ${state.task} | lockin`;
    }
    return () => { document.title = "lockin"; };
  }, [state.timeLabel, state.task, state.paused]);

  // Paint current state onto canvas
  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = stateRef.current;
    const w = canvas.width;
    const h = canvas.height;

    // Background
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(0, 0, w, h);

    // Goal name
    ctx.fillStyle = "#a8a29e";
    ctx.font = "11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(s.goalName.toUpperCase(), w / 2, 24);

    // Time
    ctx.fillStyle = s.paused ? "#dc2626" : "#d97706";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText(s.timeLabel, w / 2, 85);

    // Task name
    ctx.fillStyle = "#e7e5e4";
    ctx.font = "italic 15px Georgia, serif";
    const taskText = s.task.length > 35 ? s.task.slice(0, 35) + "…" : s.task;
    ctx.fillText(taskText, w / 2, 115);

    // Progress bar
    const barY = 135;
    const barW = w - 40;
    const barH = 6;
    ctx.fillStyle = "#44403c";
    ctx.beginPath();
    ctx.roundRect(20, barY, barW, barH, 3);
    ctx.fill();
    ctx.fillStyle = "#b45309";
    ctx.beginPath();
    ctx.roundRect(20, barY, barW * Math.min(s.progress, 1), barH, 3);
    ctx.fill();

    // Paused label
    if (s.paused) {
      ctx.fillStyle = "#dc2626";
      ctx.font = "bold 13px Inter, system-ui, sans-serif";
      ctx.fillText("PAUSED", w / 2, 165);
    }
  }, []);

  const openPiP = useCallback(async () => {
    try {
      // Create canvas if needed
      if (!canvasRef.current) {
        const canvas = document.createElement("canvas");
        canvas.width = 340;
        canvas.height = 180;
        canvasRef.current = canvas;
      }

      // Create video from canvas stream
      if (!videoRef.current) {
        const stream = canvasRef.current.captureStream(15);
        const video = document.createElement("video");
        video.srcObject = stream;
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;
        // Must be in DOM for PiP to work in some browsers
        video.style.position = "fixed";
        video.style.bottom = "0";
        video.style.right = "0";
        video.style.width = "1px";
        video.style.height = "1px";
        video.style.opacity = "0.01";
        video.style.pointerEvents = "none";
        document.body.appendChild(video);
        await video.play();
        videoRef.current = video;
      }

      // Request PiP
      await videoRef.current.requestPictureInPicture();
      setPipActive(true);

      // Start render loop
      function renderLoop() {
        paint();
        rafRef.current = requestAnimationFrame(renderLoop);
      }
      renderLoop();

      // Listen for PiP close
      videoRef.current.addEventListener("leavepictureinpicture", () => {
        setPipActive(false);
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      }, { once: true });

    } catch (err) {
      console.error("PiP failed:", err);
    }
  }, [paint]);

  const closePiP = useCallback(() => {
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setPipActive(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (document.pictureInPictureElement) {
        document.exitPictureInPicture().catch(() => {});
      }
      if (videoRef.current) {
        videoRef.current.remove();
        videoRef.current = null;
      }
    };
  }, []);

  return { pipActive, openPiP, closePiP };
}
