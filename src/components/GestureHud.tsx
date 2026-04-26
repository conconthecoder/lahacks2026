"use client";
import { motion, AnimatePresence } from "motion/react";
import { Gesture } from "@/lib/useHandGesture";

const gestureMap: { gesture: Gesture; glyph: string; label: string }[] = [
  { gesture: "palm", glyph: "✋", label: "pause / resume" },
  { gesture: "shaka", glyph: "🤙", label: "skip task" },
  { gesture: "both_palms", glyph: "🙌", label: "finish task" },
  { gesture: "horns", glyph: "🤘", label: "hype me" },
  { gesture: "thumbsup", glyph: "👍", label: "confirm" },
];

interface Props {
  detected: Gesture;
  pendingAction: string | null;
  cameraReady: boolean;
  enabled: boolean;
  onToggle: () => void;
}

export function GestureHud({ detected, pendingAction, cameraReady, enabled, onToggle }: Props) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-4 justify-center flex-wrap">
        {gestureMap.map((g) => {
          const isDetected = detected === g.gesture;
          return (
            <motion.div
              key={g.label}
              animate={isDetected ? { y: -2, opacity: 1 } : { y: 0, opacity: 0.45 }}
              className="flex items-center gap-1.5"
            >
              <span className="text-sm">{g.glyph}</span>
              <span
                className={`text-[9px] uppercase tracking-[0.2em] ${
                  isDetected ? "text-amber-800 font-medium" : "text-stone-500"
                }`}
              >
                {g.label}
              </span>
            </motion.div>
          );
        })}
      </div>

      <AnimatePresence>
        {pendingAction && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.95 }}
            className="flex items-center gap-2 px-4 py-1.5 bg-amber-100 border border-amber-300 rounded-full"
          >
            <span className="text-[10px] text-amber-900 font-medium uppercase tracking-[0.2em]">
              {pendingAction}
            </span>
            <span className="text-[9px] text-amber-700">— 👍 to confirm</span>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={onToggle}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
          enabled
            ? "border-amber-700 bg-amber-50 text-amber-800"
            : "border-stone-300 bg-stone-50 text-stone-400 hover:border-stone-400"
        }`}
      >
        <div className={`size-2 rounded-full transition-colors ${enabled ? (cameraReady ? "bg-green-500" : "bg-amber-500 animate-pulse") : "bg-stone-300"}`} />
        <span className="text-[9px] uppercase tracking-[0.3em]">
          {enabled ? (cameraReady ? "gestures on" : "loading...") : "gestures off"}
        </span>
      </button>
    </div>
  );
}
