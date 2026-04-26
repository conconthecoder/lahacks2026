"use client";
import { motion } from "framer-motion";

export interface SubTask {
  text: string;
  est_min: number;
  status: "pending" | "active" | "done" | "skipped";
}

interface SubTaskListProps {
  tasks: SubTask[];
  currentIndex: number;
  onMarkDone: (index: number) => void;
  onSkip: (index: number) => void;
}

export default function SubTaskList({ tasks, currentIndex, onMarkDone, onSkip }: SubTaskListProps) {
  return (
    <div className="flex flex-col gap-2 w-full max-w-md">
      {tasks.map((task, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.05 }}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
            i === currentIndex
              ? "bg-violet-500/20 border border-violet-500/50 shadow-lg shadow-violet-500/10"
              : task.status === "done"
              ? "bg-green-500/10 border border-green-500/20"
              : task.status === "skipped"
              ? "bg-zinc-800/50 border border-zinc-700/30 opacity-50"
              : "bg-zinc-900/50 border border-zinc-800/30"
          }`}
        >
          <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
            {task.status === "done" ? (
              <span className="text-green-400 text-sm">&#10003;</span>
            ) : i === currentIndex ? (
              <motion.div
                className="w-2.5 h-2.5 rounded-full bg-violet-400"
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              />
            ) : (
              <span className="text-zinc-600 text-xs">{i + 1}</span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-sm truncate ${i === currentIndex ? "text-white font-medium" : task.status === "done" ? "text-green-300/70 line-through" : "text-zinc-400"}`}>
              {task.text}
            </p>
          </div>
          <span className="text-xs text-zinc-500 flex-shrink-0">{task.est_min}m</span>
          {i === currentIndex && (
            <div className="flex gap-1">
              <button onClick={() => onMarkDone(i)} className="text-xs px-2 py-1 rounded-lg bg-green-500/20 text-green-300 hover:bg-green-500/30 transition">
                Done
              </button>
              <button onClick={() => onSkip(i)} className="text-xs px-2 py-1 rounded-lg bg-zinc-700/50 text-zinc-400 hover:bg-zinc-700 transition">
                Skip
              </button>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
