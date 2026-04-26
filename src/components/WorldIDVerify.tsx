"use client";
import { useState, useCallback } from "react";
import { IDKitRequestWidget, orbLegacy } from "@worldcoin/idkit";
import type { RpContext } from "@worldcoin/idkit";
import { motion, AnimatePresence } from "motion/react";

interface Props {
  agentId: string;
  onVerified: () => void;
  compact?: boolean;
}

export function WorldIDVerify({ agentId, onVerified, compact }: Props) {
  const [open, setOpen] = useState(false);
  const [rpContext, setRpContext] = useState<RpContext | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const appId = process.env.NEXT_PUBLIC_WORLD_APP_ID as `app_${string}`;
  const action = process.env.NEXT_PUBLIC_WLD_ACTION || "verify-human";

  const handleOpen = useCallback(async () => {
    setStatus("loading");
    try {
      const res = await fetch("/api/rp-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setRpContext({
        rp_id: process.env.NEXT_PUBLIC_WLD_RP_ID || "",
        nonce: data.nonce,
        created_at: data.createdAt,
        expires_at: data.expiresAt,
        signature: data.sig,
      });
      setOpen(true);
      setStatus("idle");
    } catch (e: any) {
      console.error("Failed to get RP context:", e);
      setErrorMsg(e.message || "Failed to start verification");
      setStatus("error");
    }
  }, [action]);

  const handleVerify = useCallback(
    async (proof: any) => {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proof, agent_id: agentId }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        throw new Error(data.error || "Verification failed");
      }
    },
    [agentId]
  );

  const handleSuccess = useCallback(() => {
    setStatus("success");
    onVerified();
  }, [onVerified]);

  if (compact) {
    return (
      <button
        onClick={handleOpen}
        disabled={status === "loading"}
        className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-stone-400 hover:text-amber-800 transition-colors cursor-pointer disabled:opacity-40"
      >
        <span className="size-4 rounded-full border border-stone-300 flex items-center justify-center text-[8px]">
          {status === "success" ? "✓" : "◯"}
        </span>
        {status === "loading" ? "connecting..." : status === "success" ? "verified" : "verify with world id"}
        {appId && rpContext && (
          <IDKitRequestWidget
            app_id={appId}
            action={action}
            rp_context={rpContext}
            open={open}
            onOpenChange={setOpen}
            allow_legacy_proofs
            preset={orbLegacy({})}
            handleVerify={handleVerify}
            onSuccess={handleSuccess}
          />
        )}
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <AnimatePresence mode="wait">
        {status === "success" ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-2"
          >
            <div className="size-16 rounded-full bg-green-100 flex items-center justify-center">
              <span className="text-green-700 text-2xl">✓</span>
            </div>
            <p className="font-serif italic text-stone-700 text-sm">verified human</p>
          </motion.div>
        ) : (
          <motion.div
            key="verify"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-4"
          >
            <div className="size-20 rounded-full bg-stone-100 border-2 border-stone-200 flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-stone-400">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="4" />
                <line x1="12" y1="2" x2="12" y2="6" />
                <line x1="12" y1="18" x2="12" y2="22" />
                <line x1="2" y1="12" x2="6" y2="12" />
                <line x1="18" y1="12" x2="22" y2="12" />
              </svg>
            </div>
            <div className="text-center">
              <p className="font-serif italic text-stone-800 text-lg">prove you&apos;re human</p>
              <p className="text-[10px] text-stone-400 mt-1">verify with World ID to join rooms</p>
            </div>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={handleOpen}
              disabled={status === "loading"}
              className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer disabled:opacity-40"
            >
              {status === "loading" ? "connecting..." : "verify with world id"}
            </motion.button>
            {status === "error" && (
              <p className="text-[10px] text-red-600">{errorMsg}</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {appId && rpContext && (
        <IDKitRequestWidget
          app_id={appId}
          action={action}
          rp_context={rpContext}
          open={open}
          onOpenChange={setOpen}
          allow_legacy_proofs
          preset={orbLegacy({})}
          handleVerify={handleVerify}
          onSuccess={handleSuccess}
        />
      )}
    </div>
  );
}
