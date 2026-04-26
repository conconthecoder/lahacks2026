"use client";
import { motion } from "motion/react";

interface Member {
  initials: string;
  verified: boolean;
  progress: number;
}

export function RoomDots({ members, onAdd }: { members: Member[]; onAdd?: () => void }) {
  return (
    <div className="flex items-center gap-2">
      {members.map((m, i) => (
        <motion.div
          key={i}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: i * 0.15, type: "spring", stiffness: 200 }}
          className="relative"
        >
          <svg width="40" height="40" className="-rotate-90">
            <circle cx="20" cy="20" r="17" stroke="rgba(60,40,20,0.15)" strokeWidth="1" fill="none" />
            <motion.circle
              cx="20"
              cy="20"
              r="17"
              stroke={m.verified ? "#92400e" : "rgba(120,113,108,0.5)"}
              strokeWidth="1.25"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 17}
              initial={{ strokeDashoffset: 2 * Math.PI * 17 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 17 * (1 - m.progress) }}
              transition={{ duration: 1.2, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center font-serif italic text-stone-700 text-[11px]">
            {m.initials}
          </div>
        </motion.div>
      ))}
      <motion.button
        whileHover={{ scale: 1.1, rotate: 90 }}
        onClick={onAdd}
        className="size-10 rounded-full border border-dashed border-stone-400 text-stone-400 flex items-center justify-center text-lg cursor-pointer"
      >
        +
      </motion.button>
    </div>
  );
}
