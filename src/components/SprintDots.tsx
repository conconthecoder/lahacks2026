"use client";
import { motion } from "motion/react";

export interface SubTaskPart {
  text: string;
  done?: boolean;
}

export interface SubTask {
  text: string;
  est_min: number;
  weight_pct: number;
  is_break?: boolean;
  goalIdx?: number;
  parts?: SubTaskPart[];
  status: "pending" | "active" | "done" | "skipped";
}

export function SprintDots({ tasks }: { tasks: SubTask[] }) {
  return (
    <div className="flex items-center gap-3">
      {tasks.map((t, i) => (
        <motion.div
          key={i}
          layout
          className="relative flex items-center"
          style={{ flex: t.status === "active" ? 4 : 1 }}
        >
          <motion.div
            animate={
              t.status === "active"
                ? { opacity: [0.6, 1, 0.6] }
                : { opacity: t.status === "done" ? 0.4 : 0.6 }
            }
            transition={{ duration: 2.4, repeat: Infinity }}
            className={`h-px w-full ${
              t.status === "done"
                ? "bg-amber-800"
                : t.status === "active"
                  ? "bg-amber-700"
                  : "bg-stone-400"
            }`}
          />
          <motion.span
            layout
            className={`absolute -top-1 left-0 size-2 rounded-full ${
              t.status === "done"
                ? "bg-amber-800"
                : t.status === "active"
                  ? "bg-amber-700"
                  : "bg-stone-400"
            }`}
          />
        </motion.div>
      ))}
    </div>
  );
}
