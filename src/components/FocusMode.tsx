"use client";
import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";

interface Props {
  open: boolean;
  onClose: () => void;
  timeLabel: string;
  progress: number;
  task: string;
  aiLine: string;
}

export function FocusMode({ open, onClose, timeLabel, progress, task, aiLine }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const r = 110;
  const c = 2 * Math.PI * r;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden"
          style={{ color: "#fdf2dc" }}
        >
          {/* sunset photo backdrop */}
          <motion.div
            initial={{ scale: 1.12, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0"
          >
            <Image
              src="/images/sunset.png"
              alt=""
              fill
              className="object-cover"
              style={{ filter: "saturate(0.55) brightness(0.28) hue-rotate(-15deg) blur(2px)" }}
            />
          </motion.div>

          {/* dusk gradient */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(4,6,16,0.96) 0%, rgba(14,18,38,0.88) 38%, rgba(40,32,40,0.72) 64%, rgba(70,42,28,0.5) 80%, rgba(6,5,6,0.94) 100%)",
            }}
          />

          {/* breathing sun glow */}
          <motion.div
            animate={{ scale: [1, 1.08, 1], opacity: [0.5, 0.75, 0.5] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="absolute size-[700px] rounded-full pointer-events-none"
            style={{
              background: "radial-gradient(circle, rgba(220,140,70,0.18) 0%, rgba(160,80,40,0.08) 40%, transparent 70%)",
              top: "30%",
              transform: "translateY(-50%)",
            }}
          />

          {/* film grain */}
          <div
            className="absolute inset-0 opacity-[0.07] pointer-events-none mix-blend-overlay"
            style={{
              backgroundImage: "radial-gradient(white 1px, transparent 1px)",
              backgroundSize: "3px 3px",
            }}
          />

          <button
            onClick={onClose}
            className="absolute top-8 right-8 text-[10px] uppercase tracking-[0.4em] text-stone-200/70 hover:text-stone-50 z-10 cursor-pointer"
          >
            esc
          </button>

          <div className="absolute top-8 left-8 text-[10px] uppercase tracking-[0.4em] text-stone-200/70 z-10">
            dusk . locked in
          </div>

          <div className="relative flex flex-col items-center gap-10 z-10">
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 1 }}
              className="font-serif italic text-stone-100/90 text-2xl drop-shadow-[0_2px_20px_rgba(0,0,0,0.4)]"
            >
              {task}
            </motion.p>

            {/* sun timer */}
            <div className="relative flex items-center justify-center" style={{ width: 420, height: 420 }}>
              <motion.div
                animate={{ scale: [1, 1.06, 1], opacity: [0.45, 0.7, 0.45] }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-full"
                style={{
                  background: "radial-gradient(circle, rgba(255,180,110,0.45) 0%, rgba(220,100,80,0.18) 40%, transparent 70%)",
                }}
              />
              <motion.div
                animate={{ scale: [1, 1.015, 1] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute rounded-full"
                style={{
                  width: 260,
                  height: 260,
                  background: "radial-gradient(circle at 35% 30%, #ffe2a8 0%, #ffb472 35%, #e07a4a 70%, #b04a3a 100%)",
                  boxShadow: "0 0 60px rgba(255,170,100,0.45), inset 0 -20px 40px rgba(140,40,30,0.4)",
                }}
              />
              <svg className="absolute -rotate-90" width={420} height={420} viewBox="0 0 280 280">
                <circle cx="140" cy="140" r={r} stroke="rgba(255,220,180,0.18)" strokeWidth="1" fill="none" />
                <motion.circle
                  cx="140"
                  cy="140"
                  r={r}
                  stroke="#fde2b3"
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  initial={{ strokeDashoffset: c }}
                  animate={{ strokeDashoffset: c * (1 - progress) }}
                  transition={{ duration: 1.2, ease: "easeOut" }}
                  style={{ filter: "drop-shadow(0 0 6px rgba(255,200,140,0.6))" }}
                />
              </svg>
              <div
                className="relative font-serif tabular-nums tracking-tight text-stone-50 z-10"
                style={{ fontSize: 92, lineHeight: 1, textShadow: "0 2px 24px rgba(60,20,10,0.55)" }}
              >
                {timeLabel}
              </div>
            </div>

            <motion.p
              key={aiLine}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="font-serif italic text-stone-200/85 text-base max-w-md text-center drop-shadow-[0_2px_16px_rgba(0,0,0,0.4)]"
            >
              &ldquo;{aiLine}&rdquo;
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
