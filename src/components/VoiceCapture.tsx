"use client";
import { motion } from "motion/react";

interface Props {
  onStartListening: () => void;
  onStopAndSubmit: () => void;
  onWhy?: () => void;
  isListening: boolean;
  transcript: string;
}

export function VoiceCapture({ onStartListening, onStopAndSubmit, onWhy, isListening, transcript }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8 }}
      className="flex flex-col items-center gap-12"
    >
      <motion.h1
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.9 }}
        className="font-serif italic text-stone-900 text-[clamp(56px,9vw,120px)] leading-[0.9] tracking-tight"
      >
        lock&nbsp;in.
      </motion.h1>

      {/* mic button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={isListening ? onStopAndSubmit : onStartListening}
        className="relative size-32 rounded-full bg-stone-900 cursor-pointer"
      >
        <motion.span
          animate={{ scale: [1, 1.6, 1.6], opacity: [0.4, 0, 0] }}
          transition={{ duration: 2.6, repeat: Infinity }}
          className="absolute inset-0 rounded-full border border-stone-900"
        />
        <motion.span
          animate={{ scale: [1, 1.6, 1.6], opacity: [0.4, 0, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, delay: 0.8 }}
          className="absolute inset-0 rounded-full border border-stone-900"
        />
        <motion.span
          animate={isListening ? { scale: [0.9, 1.1, 0.9] } : { scale: [0.96, 1, 0.96] }}
          transition={{ duration: isListening ? 1.2 : 3, repeat: Infinity, ease: "easeInOut" }}
          className={`absolute inset-3 rounded-full ${isListening ? "bg-red-700" : "bg-amber-800"}`}
        />
      </motion.button>

      {/* live transcript */}
      {transcript && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md bg-stone-100 border border-stone-300 rounded-xl px-4 py-3"
        >
          <p className="font-serif italic text-stone-700 text-sm">{transcript}</p>
        </motion.div>
      )}

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="font-serif italic text-stone-500 text-sm"
      >
        {isListening ? "listening... tap again to go" : "speak."}
      </motion.p>

      {onWhy && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2 }}
          onClick={onWhy}
          whileHover={{ y: -2 }}
          className="font-serif italic text-stone-500 hover:text-amber-800 text-base underline-offset-[6px] hover:underline decoration-stone-400 cursor-pointer"
        >
          (what is this?)
        </motion.button>
      )}
    </motion.div>
  );
}
