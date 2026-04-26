"use client";
import { motion, AnimatePresence } from "motion/react";

export function Whisper({ text, speaking }: { text: string; speaking: boolean }) {
  return (
    <div className="flex items-center gap-3 min-h-[28px]">
      <motion.div
        animate={
          speaking
            ? { scale: [1, 1.4, 1], opacity: [1, 0.5, 1] }
            : { scale: 1, opacity: 0.5 }
        }
        transition={{ duration: 1.2, repeat: speaking ? Infinity : 0 }}
        className="size-1.5 rounded-full bg-amber-700 shrink-0"
      />
      <AnimatePresence mode="wait">
        <motion.p
          key={text}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.5 }}
          className="font-serif italic text-stone-700 text-base"
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
