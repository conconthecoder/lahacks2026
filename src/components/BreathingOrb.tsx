"use client";
import { motion } from "motion/react";

export function BreathingOrb({
  progress,
  label,
  size = 320,
}: {
  progress: number;
  label: string;
  size?: number;
}) {
  const r = 96;
  const c = 2 * Math.PI * r;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      {/* outermost breath halo */}
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-0 rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(146,64,14,0.18) 0%, transparent 65%)",
        }}
      />
      {/* mid pulse */}
      <motion.div
        animate={{ scale: [1, 1.04, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute rounded-full border border-stone-400/30"
        style={{ width: size * 0.78, height: size * 0.78 }}
      />
      <motion.div
        animate={{ scale: [1, 1.02, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
        className="absolute rounded-full border border-stone-400/20"
        style={{ width: size * 0.62, height: size * 0.62 }}
      />

      {/* progress arc */}
      <svg className="absolute -rotate-90" width={size} height={size} viewBox="0 0 240 240">
        <circle cx="120" cy="120" r={r} stroke="rgba(60,40,20,0.08)" strokeWidth="1" fill="none" />
        <motion.circle
          cx="120"
          cy="120"
          r={r}
          stroke="#92400e"
          strokeWidth="1.25"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - progress) }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>

      {/* center number */}
      <motion.div
        animate={{ scale: [1, 1.015, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        className="font-serif tabular-nums tracking-tight text-stone-900"
        style={{ fontSize: size * 0.22, lineHeight: 1 }}
      >
        {label}
      </motion.div>
    </div>
  );
}
