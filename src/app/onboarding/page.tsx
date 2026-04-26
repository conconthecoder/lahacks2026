"use client";
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useRouter } from "next/navigation";
import { getUserId, setUserName } from "@/lib/user";
import { PhotoCapture } from "@/components/PhotoCapture";
import { WorldIDVerify } from "@/components/WorldIDVerify";

type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const archetypes = [
  { id: "toxic", label: "Toxic Motivator", desc: "roasts you into productivity", sample: "bro this is why she said lets just be friends. lock in." },
  { id: "hype", label: "Hype Man", desc: "your biggest fan, always gassed", sample: "LETS GOOOO you actually finished that?? you're actually insane fr" },
  { id: "chill", label: "Chill Friend", desc: "calm, no pressure, gentle nudges", sample: "no rush. you're making progress. take a breath if you need." },
  { id: "drill", label: "Drill Sergeant", desc: "no excuses, pure discipline", sample: "timer's running. no breaks until this is done. move." },
];

const workStyles = [
  { id: "sprinter", label: "Sprinter", desc: "short 15-min bursts, frequent breaks", icon: "15m" },
  { id: "balanced", label: "Balanced", desc: "25-min pomodoros, standard breaks", icon: "25m" },
  { id: "deep", label: "Deep Focus", desc: "45-min deep sessions, fewer breaks", icon: "45m" },
];

const checkinStyles = [
  { id: "aggressive", label: "In My Face", desc: "check in every 5 min, call me out" },
  { id: "normal", label: "Normal", desc: "check in at sprint boundaries" },
  { id: "minimal", label: "Leave Me Alone", desc: "only talk when I ask" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [name, setName] = useState("");
  const [archetype, setArchetype] = useState("");
  const [lingoTexts, setLingoTexts] = useState("");
  const [positiveTexts, setPositiveTexts] = useState("");
  const [negativeTexts, setNegativeTexts] = useState("");
  const [workStyle, setWorkStyle] = useState("balanced");
  const [checkinStyle, setCheckinStyle] = useState("normal");
  const [agentImage, setAgentImage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [createdAgentId, setCreatedAgentId] = useState("");
  const [agentVerified, setAgentVerified] = useState(false);

  // Voice cloning state
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [cloningVoice, setCloningVoice] = useState(false);
  const [voiceCloned, setVoiceCloned] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const next = () => setStep((s) => Math.min(s + 1, 6) as Step);
  const prev = () => setStep((s) => Math.max(s - 1, 0) as Step);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecording(true);
    } catch (e) {
      console.error("Mic access denied:", e);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setAudioBlob(file);
    e.target.value = "";
  };

  const cloneVoice = async () => {
    if (!audioBlob || !createdAgentId) return;
    setCloningVoice(true);
    try {
      const formData = new FormData();
      formData.append("name", `${name}-voice`);
      formData.append("audio", audioBlob, "voice.webm");

      const res = await fetch("/api/voice-clone", { method: "POST", body: formData });
      const data = await res.json();
      if (data.voice_id) {
        // Save voice_id to agent
        await fetch("/api/agents", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agent_id: createdAgentId, voice_id: data.voice_id }),
        });
        setVoiceCloned(true);
      }
    } catch (e) {
      console.error("Voice clone failed:", e);
    }
    setCloningVoice(false);
  };

  // Create the agent and advance to verification step
  const handleCreateAgent = async () => {
    setSaving(true);
    const uid = getUserId();
    setUserName(name || "anon");
    try {
      // Create user profile
      await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: uid,
          display_name: name || "anon",
          lingo_texts: [
            ...lingoTexts.split("\n").filter((l) => l.trim()),
            ...positiveTexts.split("\n").filter((l) => l.trim()),
            ...negativeTexts.split("\n").filter((l) => l.trim()),
          ],
        }),
      });

      // Create the agent
      const agentRes = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: uid,
          name: name || "anon",
          image: agentImage || undefined,
          is_default: true,
          personality: {
            archetype,
            humor: archetype === "toxic" ? "roast" : archetype === "hype" ? "goofy" : archetype === "drill" ? "deadpan" : "dry",
            motivation_style: archetype === "toxic" ? "tough_love" : archetype === "hype" ? "encouragement" : archetype === "drill" ? "discipline" : "gentle",
            failure_response: archetype === "toxic" ? "roast" : archetype === "hype" ? "hype_anyway" : archetype === "drill" ? "push_harder" : "reassure",
            energy: archetype === "toxic" ? "chaotic" : archetype === "hype" ? "high" : archetype === "drill" ? "intense" : "calm",
          },
          lingo: {
            positive_phrases: positiveTexts.split("\n").filter((l) => l.trim()),
            negative_phrases: negativeTexts.split("\n").filter((l) => l.trim()),
            sample_texts: lingoTexts.split("\n").filter((l) => l.trim()),
          },
          work_style: {
            sprint_preference: workStyle,
            checkin_frequency: checkinStyle,
            distraction_response: archetype === "chill" ? "gentle" : "aggressive",
            break_style: workStyle === "deep" ? "optional" : "enforced",
          },
        }),
      });

      const agentData = await agentRes.json();
      if (agentData.agent?._id) {
        setCreatedAgentId(agentData.agent._id);
      }
      next(); // go to verify step
    } catch (e) {
      console.error(e);
    }
    setSaving(false);
  };

  const sceneVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.7 } },
    exit: { opacity: 0, y: -20, transition: { duration: 0.4 } },
  };

  return (
    <div
      className="min-h-screen relative overflow-hidden flex flex-col"
      style={{ fontFamily: "Inter, system-ui, sans-serif", backgroundColor: "#f3eee5", color: "#1c1917" }}
    >
      {/* parallax orb */}
      <motion.div
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-40 -right-40 size-[700px] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(217,180,140,0.55) 0%, transparent 65%)" }}
      />

      {/* paper grain */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.35] mix-blend-multiply"
        style={{
          backgroundImage: "radial-gradient(rgba(120,90,60,0.1) 1px, transparent 1px)",
          backgroundSize: "4px 4px",
        }}
      />

      {/* step counter */}
      <div className="relative px-10 pt-8 flex items-center justify-between">
        <div className="font-serif italic text-stone-700 text-base">lockin.</div>
        <div className="text-[10px] uppercase tracking-[0.4em] text-stone-500 tabular-nums">
          {String(step + 1).padStart(2, "0")} / 07
        </div>
      </div>

      <main className="relative flex-1 flex items-center justify-center px-10">
        <AnimatePresence mode="wait">
          {/* STEP 0: Name */}
          {step === 0 && (
            <motion.div key="s0" {...sceneVariants} className="flex flex-col items-center gap-10 max-w-lg w-full">
              <h1 className="font-serif italic text-stone-900 text-[clamp(40px,6vw,72px)] leading-none text-center">
                who are <em className="text-amber-800">you?</em>
              </h1>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="your name"
                className="w-full max-w-sm bg-transparent border-b border-stone-400 px-2 py-3 text-center font-serif italic text-stone-800 text-2xl placeholder-stone-400 focus:outline-none focus:border-amber-700"
                autoFocus
              />
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={next}
                disabled={!name.trim()}
                className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors disabled:opacity-30 cursor-pointer"
              >
                next
              </motion.button>
            </motion.div>
          )}

          {/* STEP 1: Personality */}
          {step === 1 && (
            <motion.div key="s1" {...sceneVariants} className="flex flex-col items-center gap-8 max-w-2xl w-full">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-2">i. personality</p>
                <h2 className="font-serif italic text-stone-900 text-[clamp(36px,5vw,56px)] leading-none">
                  your twin&apos;s <em className="text-amber-800">vibe</em>
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {archetypes.map((a) => (
                  <motion.button
                    key={a.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setArchetype(a.id)}
                    className={`text-left p-4 border transition-all cursor-pointer ${
                      archetype === a.id
                        ? "border-amber-700 bg-amber-50"
                        : "border-stone-300 bg-stone-50 hover:border-stone-400"
                    }`}
                  >
                    <div className="font-serif italic text-stone-900 text-lg">{a.label}</div>
                    <p className="text-stone-500 text-xs mt-1">{a.desc}</p>
                    <p className="font-serif italic text-stone-600 text-xs mt-2">&ldquo;{a.sample}&rdquo;</p>
                  </motion.button>
                ))}
              </div>
              <div className="flex gap-4">
                <button onClick={prev} className="text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer">back</button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={next}
                  disabled={!archetype}
                  className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors disabled:opacity-30 cursor-pointer"
                >
                  next
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Lingo */}
          {step === 2 && (
            <motion.div key="s2" {...sceneVariants} className="flex flex-col items-center gap-6 max-w-lg w-full">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-2">ii. lingo</p>
                <h2 className="font-serif italic text-stone-900 text-[clamp(36px,5vw,56px)] leading-none">
                  how do you <em className="text-amber-800">talk?</em>
                </h2>
              </div>
              <p className="font-serif italic text-stone-500 text-sm text-center">
                teach your twin how you speak. paste texts, messages, whatever feels like you.
              </p>

              {/* general lingo */}
              <div className="w-full">
                <p className="text-[9px] uppercase tracking-[0.3em] text-stone-500 mb-1.5">general vibe</p>
                <textarea
                  value={lingoTexts}
                  onChange={(e) => setLingoTexts(e.target.value)}
                  placeholder={"yo im so cooked rn\nbro lock in we gotta finish this\nngl that was lowkey fire"}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-3 font-serif italic text-stone-700 placeholder-stone-400 focus:outline-none focus:border-amber-700 resize-none h-24 text-sm"
                />
              </div>

              {/* positive phrases */}
              <div className="w-full">
                <p className="text-[9px] uppercase tracking-[0.3em] text-stone-500 mb-1.5">
                  hype phrases <span className="text-stone-400">(how you gas people up)</span>
                </p>
                <textarea
                  value={positiveTexts}
                  onChange={(e) => setPositiveTexts(e.target.value)}
                  placeholder={"LETS GOOOO\nyoure actually insane for that\nno way you cooked that fast"}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-3 font-serif italic text-stone-700 placeholder-stone-400 focus:outline-none focus:border-amber-700 resize-none h-20 text-sm"
                />
              </div>

              {/* negative phrases */}
              <div className="w-full">
                <p className="text-[9px] uppercase tracking-[0.3em] text-stone-500 mb-1.5">
                  tough love phrases <span className="text-stone-400">(how you call people out)</span>
                </p>
                <textarea
                  value={negativeTexts}
                  onChange={(e) => setNegativeTexts(e.target.value)}
                  placeholder={"bro get off your phone\nthis is why youre behind\nyou said youd be done by now"}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-4 py-3 font-serif italic text-stone-700 placeholder-stone-400 focus:outline-none focus:border-amber-700 resize-none h-20 text-sm"
                />
              </div>

              <div className="flex gap-4">
                <button onClick={prev} className="text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer">back</button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={next}
                  className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
                >
                  {(lingoTexts.trim() || positiveTexts.trim() || negativeTexts.trim()) ? "next" : "skip"}
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Work Style */}
          {step === 3 && (
            <motion.div key="s3" {...sceneVariants} className="flex flex-col items-center gap-8 max-w-lg w-full">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-2">iii. work style</p>
                <h2 className="font-serif italic text-stone-900 text-[clamp(36px,5vw,56px)] leading-none">
                  how do you <em className="text-amber-800">grind?</em>
                </h2>
              </div>

              <div className="w-full space-y-4">
                <p className="font-serif italic text-stone-600 text-sm">sprint length</p>
                <div className="flex gap-3">
                  {workStyles.map((w) => (
                    <motion.button
                      key={w.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setWorkStyle(w.id)}
                      className={`flex-1 p-3 border text-center transition-all cursor-pointer ${
                        workStyle === w.id ? "border-amber-700 bg-amber-50" : "border-stone-300 bg-stone-50"
                      }`}
                    >
                      <div className="font-serif italic text-stone-900 text-lg">{w.icon}</div>
                      <p className="text-stone-500 text-[10px] mt-1">{w.label}</p>
                    </motion.button>
                  ))}
                </div>

                <p className="font-serif italic text-stone-600 text-sm pt-4">check-in frequency</p>
                <div className="flex gap-3">
                  {checkinStyles.map((c) => (
                    <motion.button
                      key={c.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setCheckinStyle(c.id)}
                      className={`flex-1 p-3 border text-center transition-all cursor-pointer ${
                        checkinStyle === c.id ? "border-amber-700 bg-amber-50" : "border-stone-300 bg-stone-50"
                      }`}
                    >
                      <div className="font-serif italic text-stone-800 text-sm">{c.label}</div>
                      <p className="text-stone-500 text-[10px] mt-1">{c.desc}</p>
                    </motion.button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4">
                <button onClick={prev} className="text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer">back</button>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={next}
                  className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
                >
                  next
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* STEP 4: Confirm */}
          {step === 4 && (
            <motion.div key="s4" {...sceneVariants} className="flex flex-col items-center gap-8 max-w-lg w-full">
              {/* agent photo */}
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2, duration: 0.8 }}
              >
                <PhotoCapture image={agentImage} onImageChange={setAgentImage} />
              </motion.div>

              <motion.div
                initial={{ scale: 1.4, filter: "blur(24px)" }}
                animate={{ scale: 1, filter: "blur(0px)" }}
                transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                className="font-serif italic text-amber-800 text-[clamp(60px,12vw,140px)] leading-none"
              >
                {name}<span className="text-stone-900">.</span>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="font-serif italic text-stone-500 text-lg text-center"
              >
                {archetype === "toxic" && "your twin will roast you into greatness."}
                {archetype === "hype" && "your twin will gas you up no matter what."}
                {archetype === "chill" && "your twin will be your calm study buddy."}
                {archetype === "drill" && "your twin will accept zero excuses."}
                {!archetype && "your twin is ready."}
              </motion.p>

              <div className="flex gap-4">
                <button onClick={prev} className="text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer">back</button>
                <motion.button
                  whileHover={{ scale: 1.04, letterSpacing: "0.4em" }}
                  whileTap={{ scale: 0.96 }}
                  onClick={handleCreateAgent}
                  disabled={saving}
                  className="px-8 py-3.5 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "building twin..." : "create twin"}
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* STEP 5: Voice Clone (optional) */}
          {step === 5 && (
            <motion.div key="s5voice" {...sceneVariants} className="flex flex-col items-center gap-8 max-w-lg w-full">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-2">v. optional</p>
                <h2 className="font-serif italic text-stone-900 text-[clamp(36px,5vw,56px)] leading-none">
                  give <em className="text-amber-800">{name}</em> a voice
                </h2>
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="font-serif italic text-stone-500 text-sm text-center max-w-sm"
              >
                record yourself talking for 30+ seconds or upload an audio clip. your twin will speak in this voice during sessions. you can always do this later.
              </motion.p>

              {/* hidden file input */}
              <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={handleAudioFileUpload} />

              {voiceCloned ? (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center gap-3"
                >
                  <div className="size-16 rounded-full bg-green-100 flex items-center justify-center">
                    <span className="text-green-700 text-2xl">✓</span>
                  </div>
                  <p className="font-serif italic text-green-800 text-sm">voice cloned</p>
                </motion.div>
              ) : (
                <div className="flex flex-col items-center gap-4">
                  {/* record button */}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`size-20 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isRecording ? "bg-red-500 animate-pulse" : "bg-stone-900 hover:bg-amber-900"
                    }`}
                  >
                    {isRecording ? (
                      <div className="size-6 rounded-sm bg-white" />
                    ) : (
                      <svg className="size-8 text-stone-50" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                        <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
                      </svg>
                    )}
                  </motion.button>

                  <p className="text-[10px] uppercase tracking-[0.2em] text-stone-400">
                    {isRecording ? "recording... tap to stop" : audioBlob ? "audio ready" : "tap to record"}
                  </p>

                  {/* or upload */}
                  {!isRecording && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[10px] uppercase tracking-[0.2em] text-stone-400 hover:text-amber-800 transition-colors cursor-pointer"
                    >
                      or upload an audio file
                    </button>
                  )}

                  {/* clone button */}
                  {audioBlob && !isRecording && (
                    <motion.button
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: 1.04 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={cloneVoice}
                      disabled={cloningVoice}
                      className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      {cloningVoice ? "cloning voice..." : "clone voice"}
                    </motion.button>
                  )}
                </div>
              )}

              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                whileTap={{ scale: 0.96 }}
                onClick={next}
                className={voiceCloned
                  ? "px-10 py-3.5 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
                  : "text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer transition-colors"
                }
              >
                {voiceCloned ? "next" : "skip — i'll do it later"}
              </motion.button>
            </motion.div>
          )}

          {/* STEP 6: World ID Verification (optional) */}
          {step === 6 && (
            <motion.div key="s6" {...sceneVariants} className="flex flex-col items-center gap-8 max-w-lg w-full">
              <div className="text-center">
                <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-2">vi. optional</p>
                <h2 className="font-serif italic text-stone-900 text-[clamp(36px,5vw,56px)] leading-none">
                  verify <em className="text-amber-800">{name}</em>
                </h2>
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="font-serif italic text-stone-500 text-sm text-center max-w-sm"
              >
                optionally verify with World ID to prove {name} is backed by a real human. this gives your twin a verified badge and lets them join verified rooms. you can always do this later.
              </motion.p>

              {createdAgentId ? (
                <WorldIDVerify
                  agentId={createdAgentId}
                  onVerified={() => setAgentVerified(true)}
                />
              ) : (
                <p className="text-stone-400 text-sm font-serif italic">creating your twin...</p>
              )}

              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => router.push("/session")}
                className={agentVerified
                  ? "px-10 py-3.5 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
                  : "text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer transition-colors"
                }
              >
                {agentVerified ? "lock in" : "skip — i'll do it later"}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* progress dots */}
      <footer className="relative px-10 pb-8 flex justify-center">
        <div className="flex gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <motion.div
              key={i}
              animate={{ width: step === i ? 24 : 6 }}
              className={`h-1.5 rounded-full transition-colors ${
                step === i ? "bg-amber-800" : i < step ? "bg-amber-800/40" : "bg-stone-400/40"
              }`}
            />
          ))}
        </div>
      </footer>
    </div>
  );
}
