"use client";
import { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { useSession, signIn, signOut } from "next-auth/react";
import { getUserId, getUserName } from "@/lib/user";
import { WhyExperience } from "@/components/WhyExperience";
import { WorldIDVerify } from "@/components/WorldIDVerify";

interface AgentSummary {
  _id: string;
  name: string;
  image?: string;
  voice_id?: string;
  personality: { archetype: string };
  is_default: boolean;
  verified?: boolean;
  memory: { session_history: { summary: string; date: string }[] };
}

export default function Home() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("anon");
  const [whyOpen, setWhyOpen] = useState(false);
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editNameText, setEditNameText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAgentId, setUploadingAgentId] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    const uid = session?.user?.id || getUserId();
    setUserName(session?.user?.name || getUserName());
    fetch(`/api/agents?user_id=${uid}`)
      .then((r) => r.json())
      .then((data) => setAgents(data.agents || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [status, session]);

  const hasOnboarded = agents.length > 0;

  const updateAgent = async (agentId: string, updates: Record<string, any>) => {
    const res = await fetch("/api/agents", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ agent_id: agentId, user_id: getUserId(), ...updates }),
    });
    const data = await res.json();
    if (data.agent) {
      setAgents((prev) => prev.map((a) => a._id === agentId ? { ...a, ...data.agent } : a));
    }
  };

  const deleteAgent = async (agentId: string) => {
    await fetch(`/api/agents?agent_id=${agentId}`, { method: "DELETE" });
    setAgents((prev) => prev.filter((a) => a._id !== agentId));
    setExpandedAgent(null);
  };

  const handlePhotoUpload = (agentId: string) => {
    setUploadingAgentId(agentId);
    fileInputRef.current?.click();
  };

  const onFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadingAgentId) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      updateAgent(uploadingAgentId, { image: dataUrl });
      setUploadingAgentId(null);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const saveName = (agentId: string) => {
    if (editNameText.trim()) {
      updateAgent(agentId, { name: editNameText.trim() });
    }
    setEditingName(null);
  };

  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const playIntro = useCallback(async (agent: AgentSummary) => {
    if (playingVoice) return;
    setPlayingVoice(agent._id);
    try {
      const text = `hi, my name is ${agent.name}. let's lock in.`;
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice_id: agent.voice_id }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const audio = new Audio(URL.createObjectURL(blob));
        audio.onended = () => setPlayingVoice(null);
        audio.play();
        return;
      }
    } catch {}
    setPlayingVoice(null);
  }, [playingVoice]);

  return (
    <div
      className="size-full min-h-screen relative overflow-hidden"
      style={{ fontFamily: "Inter, system-ui, sans-serif", backgroundColor: "#f3eee5", color: "#1c1917" }}
    >
      {/* parallax orb */}
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-40 -right-40 size-[700px] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(217,180,140,0.55) 0%, transparent 65%)" }}
      />
      <motion.div
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute -bottom-60 -left-40 size-[700px] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(220,170,180,0.4) 0%, transparent 65%)" }}
      />

      {/* paper grain */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.35] mix-blend-multiply"
        style={{
          backgroundImage: "radial-gradient(rgba(120,90,60,0.1) 1px, transparent 1px)",
          backgroundSize: "4px 4px",
        }}
      />

      <div className="relative size-full min-h-screen flex flex-col">
        {/* header */}
        <header className="px-10 pt-8 flex items-center justify-between">
          <div className="font-serif italic text-stone-700 text-base">lockin.</div>
          <div className="flex items-center gap-5">
            <a href="/about" className="text-[10px] uppercase tracking-[0.32em] text-stone-500 hover:text-amber-800 transition-colors">
              about
            </a>
            {status === "authenticated" ? (
              <button
                onClick={() => signOut()}
                className="text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-amber-800 transition-colors cursor-pointer"
              >
                sign out
              </button>
            ) : status === "unauthenticated" ? (
              <button
                onClick={() => signIn("auth0")}
                className="text-[10px] uppercase tracking-[0.32em] text-stone-500 hover:text-amber-800 transition-colors cursor-pointer"
              >
                sign in
              </button>
            ) : null}
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-10">
          {loading ? (
            <motion.div
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="font-serif italic text-stone-500 text-lg"
            >
              loading...
            </motion.div>
          ) : !hasOnboarded ? (
            /* First time — show landing */
            <div className="flex flex-col items-center gap-10 max-w-lg w-full">
              <motion.h1
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 1 }}
                className="font-serif italic text-stone-900 text-[clamp(72px,14vw,180px)] leading-[0.85]"
              >
                lock in.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="font-serif italic text-stone-500 text-lg text-center max-w-md"
              >
                what if a locked-in version of you existed?
              </motion.p>

              {/* 3 steps */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="w-full space-y-4"
              >
                {[
                  { num: "01", title: "create your twin", desc: "your personality, your lingo, your workstyle" },
                  { num: "02", title: "you lock in", desc: "your twin knows best on how to motivate you" },
                  { num: "03", title: "your twin evolves", desc: "it learns how you work and gets better over time" },
                ].map((step, i) => (
                  <motion.div
                    key={step.num}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.9 + i * 0.15 }}
                    className="flex items-start gap-4"
                  >
                    <span className="text-[10px] tabular-nums text-amber-800 font-medium mt-1">{step.num}</span>
                    <div>
                      <p className="font-serif italic text-stone-800 text-base">{step.title}</p>
                      <p className="text-[11px] text-stone-400 mt-0.5">{step.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>

              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.4 }}
                whileHover={{ scale: 1.05, letterSpacing: "0.4em" }}
                whileTap={{ scale: 0.96 }}
                onClick={() => router.push("/onboarding")}
                className="px-10 py-4 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
              >
                get started
              </motion.button>
            </div>
          ) : (
            /* Returning user — show dashboard */
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center gap-10 max-w-2xl w-full"
            >
              {/* hidden file input for photo upload */}
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileSelected} />

              <div className="text-center">
                <motion.h1
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="font-serif italic text-stone-900 text-[clamp(40px,7vw,80px)] leading-[0.9]"
                >
                  wassup.
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="font-serif italic text-stone-500 text-base mt-3"
                >
                  ready to lock in?
                </motion.p>
              </div>

              {/* agent cards */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="w-full"
              >
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] uppercase tracking-[0.3em] text-stone-500">your people</p>
                  <button
                    onClick={() => router.push("/onboarding")}
                    className="text-[10px] uppercase tracking-[0.2em] text-stone-400 hover:text-amber-800 transition-colors cursor-pointer"
                  >
                    + new
                  </button>
                </div>

                <div className="flex gap-8 justify-center flex-wrap">
                  {agents.map((a, i) => {
                    const isExpanded = expandedAgent === a._id;
                    const sessions = a.memory?.session_history?.length || 0;
                    const isPlaying = playingVoice === a._id;
                    return (
                      <motion.div
                        key={a._id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 + i * 0.1 }}
                        className="flex flex-col items-center w-40"
                      >
                        {/* big head + stick figure */}
                        <div className="flex flex-col items-center">
                          {/* head */}
                          <div className="relative">
                            {a.image ? (
                              <img src={a.image} alt={a.name} className="size-28 rounded-full object-cover border-2 border-stone-200" />
                            ) : (
                              <div className="size-28 rounded-full bg-stone-200 border-2 border-stone-300 flex items-center justify-center">
                                <span className="font-serif italic text-stone-400 text-3xl">{a.name.slice(0, 2)}</span>
                              </div>
                            )}
                            {a.verified && (
                              <div className="absolute -bottom-1 -right-1 size-6 rounded-full bg-green-600 flex items-center justify-center border-2 border-[#f3eee5]">
                                <span className="text-white text-[9px]">✓</span>
                              </div>
                            )}
                            {a.is_default && (
                              <div className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-amber-700 border-2 border-[#f3eee5]">
                                <span className="text-white text-[6px] uppercase tracking-wider">default</span>
                              </div>
                            )}
                          </div>

                          {/* stick figure body */}
                          <svg width="24" height="48" viewBox="0 0 24 48" className="text-stone-300 mt-[-2px]">
                            {/* neck + body */}
                            <line x1="12" y1="0" x2="12" y2="28" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            {/* arms */}
                            <line x1="12" y1="10" x2="2" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            <line x1="12" y1="10" x2="22" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            {/* legs */}
                            <line x1="12" y1="28" x2="4" y2="46" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            <line x1="12" y1="28" x2="20" y2="46" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        </div>

                        {/* name */}
                        <p className="font-serif italic text-stone-800 text-base mt-1 text-center truncate w-full">{a.name}</p>
                        <p className="text-[9px] uppercase tracking-wider text-stone-400">{a.personality?.archetype}</p>

                        {/* view more arrow */}
                        <button
                          onClick={() => setExpandedAgent(isExpanded ? null : a._id)}
                          className="group/more flex items-center gap-1 mt-2 cursor-pointer"
                        >
                          <span className="text-[9px] uppercase tracking-[0.2em] text-stone-400 group-hover/more:text-amber-800 transition-colors">
                            {isExpanded ? "less" : "view more"}
                          </span>
                          <motion.span
                            animate={{ rotate: isExpanded ? 180 : 0 }}
                            className="text-stone-400 group-hover/more:text-amber-800 text-xs transition-colors"
                          >
                            ▾
                          </motion.span>
                        </button>

                        {/* expanded details */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden w-full"
                            >
                              <div className="mt-3 pt-3 border-t border-stone-200 space-y-3">
                                {/* stats */}
                                <p className="text-[9px] text-stone-400 text-center">{sessions} session{sessions !== 1 ? "s" : ""}{a.voice_id ? " · voice cloned" : ""}</p>

                                {/* play voice */}
                                <div className="flex justify-center">
                                  <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => playIntro(a)}
                                    disabled={!!playingVoice}
                                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-200 text-[9px] uppercase tracking-[0.2em] text-stone-500 hover:text-amber-800 hover:border-amber-700 transition-all cursor-pointer disabled:opacity-40"
                                  >
                                    {isPlaying ? (
                                      <motion.span animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1, repeat: Infinity }}>◉</motion.span>
                                    ) : (
                                      <span>▶</span>
                                    )}
                                    play voice
                                  </motion.button>
                                </div>

                                {/* edit name */}
                                <div>
                                  {editingName === a._id ? (
                                    <div className="flex gap-1.5">
                                      <input
                                        value={editNameText}
                                        onChange={(e) => setEditNameText(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && saveName(a._id)}
                                        autoFocus
                                        className="flex-1 bg-transparent border-b border-amber-700 text-stone-800 text-xs py-0.5 focus:outline-none font-serif italic min-w-0"
                                      />
                                      <button onClick={() => saveName(a._id)} className="text-[8px] text-amber-800 cursor-pointer">save</button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => { setEditingName(a._id); setEditNameText(a.name); }}
                                      className="text-[10px] text-stone-500 hover:text-amber-800 transition-colors cursor-pointer w-full text-center"
                                    >
                                      rename
                                    </button>
                                  )}
                                </div>

                                {/* photo + actions */}
                                <div className="flex flex-col items-center gap-2">
                                  <button
                                    onClick={() => handlePhotoUpload(a._id)}
                                    className="text-[10px] text-stone-500 hover:text-amber-800 transition-colors cursor-pointer"
                                  >
                                    {a.image ? "change photo" : "add photo"}
                                  </button>

                                  {!a.is_default && (
                                    <button
                                      onClick={() => updateAgent(a._id, { is_default: true })}
                                      className="text-[10px] text-stone-500 hover:text-amber-800 transition-colors cursor-pointer"
                                    >
                                      set default
                                    </button>
                                  )}

                                  {!a.verified && (
                                    <WorldIDVerify
                                      agentId={a._id}
                                      onVerified={() => setAgents((prev) => prev.map((ag) => ag._id === a._id ? { ...ag, verified: true } : ag))}
                                      compact
                                    />
                                  )}

                                  <button
                                    onClick={() => { if (confirm(`Delete ${a.name}?`)) deleteAgent(a._id); }}
                                    className="text-[10px] text-stone-300 hover:text-red-600 transition-colors cursor-pointer"
                                  >
                                    delete
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>

              {/* main CTA */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
              >
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => router.push("/session")}
                  className="px-14 py-4 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
                >
                  lock in{agents.find((a) => a.is_default) ? ` (${agents.find((a) => a.is_default)!.name})` : ""}
                </motion.button>
              </motion.div>
            </motion.div>
          )}
        </main>
      </div>

      <WhyExperience
        open={whyOpen}
        onClose={() => setWhyOpen(false)}
        onLockIn={() => {
          setWhyOpen(false);
          router.push(hasOnboarded ? "/session" : "/onboarding");
        }}
      />
    </div>
  );
}
