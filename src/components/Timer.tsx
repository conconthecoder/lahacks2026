"use client";
import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";

interface TimerProps {
  durationMin: number;
  onComplete: () => void;
  onTick?: (secondsLeft: number) => void;
  isRunning: boolean;
}

export default function Timer({ durationMin, onComplete, onTick, isRunning }: TimerProps) {
  const [secondsLeft, setSecondsLeft] = useState(durationMin * 60);

  useEffect(() => {
    setSecondsLeft(durationMin * 60);
  }, [durationMin]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onComplete();
          return 0;
        }
        const next = prev - 1;
        onTick?.(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, onComplete, onTick]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const progress = 1 - secondsLeft / (durationMin * 60);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-48 h-48">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="#1e1e2e" strokeWidth="6" />
          <motion.circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="#a78bfa"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={283}
            initial={{ strokeDashoffset: 283 }}
            animate={{ strokeDashoffset: 283 * (1 - progress) }}
            transition={{ duration: 0.5 }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-4xl font-mono font-bold text-white">
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </span>
        </div>
      </div>
    </div>
  );
}
