"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  role: "ai" | "user";
  text: string;
  timestamp: Date;
}

interface CompanionChatProps {
  messages: Message[];
  onSendMessage?: (text: string) => void;
  companionName: string;
}

export default function CompanionChat({ messages, onSendMessage, companionName }: CompanionChatProps) {
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim() || !onSendMessage) return;
    onSendMessage(input.trim());
    setInput("");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800">
        <motion.div
          className="w-2.5 h-2.5 rounded-full bg-green-400"
          animate={{ opacity: [1, 0.5, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        />
        <span className="text-sm font-medium text-zinc-300">{companionName}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <AnimatePresence>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm ${
                  msg.role === "user"
                    ? "bg-violet-500/20 text-violet-200 rounded-br-md"
                    : "bg-zinc-800 text-zinc-200 rounded-bl-md"
                }`}
              >
                {msg.text}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="p-3 border-t border-zinc-800">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="talk to your companion..."
            className="flex-1 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500/50"
          />
          <button
            onClick={handleSend}
            className="px-3 py-2 bg-violet-500/20 text-violet-300 rounded-xl text-sm hover:bg-violet-500/30 transition"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
