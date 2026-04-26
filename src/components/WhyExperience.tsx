"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";
import Image from "next/image";

const todoList = [
  "finish assignment 1 today",
  "prep for midterm thursday",
  "lunch w/ jamie",
  "work at 5pm",
  "club meeting at 6",
  "find a gf",
  "reply to mom",
  "gym — push day",
  "ship the tiktok",
  "rent due friday",
  "study orgo",
  "groceries",
  "book flight home",
  "tax forms",
  "side biz emails",
  "sleep??",
];

function AcceleratingList({ start, onDone }: { start: boolean; onDone: () => void }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (count >= todoList.length) {
      onDone();
      return;
    }
    const interval = Math.max(40, 240 - count * 16);
    const t = setTimeout(() => setCount((c) => c + 1), interval);
    return () => clearTimeout(t);
  }, [count, start, onDone]);

  return (
    <div className="flex flex-col gap-1.5 items-start font-serif italic text-stone-700">
      {todoList.slice(0, count).map((t, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-baseline gap-3 leading-tight whitespace-nowrap"
          style={{
            fontSize: `${Math.max(13, 22 - i * 0.55)}px`,
            opacity: Math.max(0.5, 1 - i * 0.025),
          }}
        >
          <span className="text-stone-400 text-[10px] not-italic font-sans tabular-nums">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span>&#9744; {t}</span>
        </motion.div>
      ))}
    </div>
  );
}

function ListeningRipple({ color = "#fbbf24" }: { color?: string }) {
  return (
    <div className="flex items-end gap-1.5 h-8">
      {[0, 1, 2, 3, 4].map((i) => (
        <motion.span
          key={i}
          animate={{ height: ["20%", "100%", "20%"] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
          className="w-px"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  );
}

function TaskSplitAnimation({ trigger }: { trigger: boolean }) {
  return (
    <div className="relative w-full max-w-md mx-auto h-32">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={trigger ? { opacity: [0, 1, 1, 0], scale: [0.9, 1, 1, 0.9], y: [0, 0, 0, -10] } : {}}
        transition={{ duration: 1.5, times: [0, 0.2, 0.55, 1] }}
        className="absolute inset-x-0 top-0 mx-auto w-fit px-4 py-2 border border-stone-400 font-serif italic text-stone-800 text-base bg-stone-50"
      >
        &#9744; ship the tiktok
      </motion.div>
      <div className="absolute inset-x-0 top-14 grid grid-cols-3 gap-2">
        {["draft hook", "film 3 takes", "edit & post"].map((s, i) => (
          <motion.div
            key={s}
            initial={{ opacity: 0, y: -20, scale: 0.8 }}
            animate={trigger ? { opacity: 1, y: 0, scale: 1 } : {}}
            transition={{ delay: 0.95 + i * 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="px-2 py-1.5 border border-amber-700/50 bg-amber-50 font-serif italic text-stone-800 text-xs text-center"
          >
            {s}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

type TwinStage = 0 | 1 | 2 | 3 | 4;

export function WhyExperience({
  open,
  onClose,
  onLockIn,
}: {
  open: boolean;
  onClose: () => void;
  onLockIn: () => void;
}) {
  const TOTAL = 7;
  const [scene, setScene] = useState(0);
  const [listStarted, setListStarted] = useState(false);
  const [listDone, setListDone] = useState(false);
  const [twinStage, setTwinStage] = useState<TwinStage>(0);

  const next = () => setScene((s) => Math.min(s + 1, TOTAL - 1));
  const prev = () => setScene((s) => Math.max(s - 1, 0));

  useEffect(() => {
    if (!open) {
      setScene(0);
      setListStarted(false);
      setListDone(false);
      setTwinStage(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        if (scene === 5 && twinStage < 3) {
          setTwinStage((s) => (s + 1) as TwinStage);
        } else if (scene === 5 && twinStage === 3) {
          setTwinStage(4);
        } else {
          next();
        }
      }
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, scene, twinStage, onClose]);

  useEffect(() => {
    if (scene !== 5) return;
    const timings = [3400, 2600, 2900];
    if (twinStage >= 3) return;
    const t = setTimeout(() => setTwinStage((s) => (s + 1) as TwinStage), timings[twinStage]);
    return () => clearTimeout(t);
  }, [twinStage, scene]);

  useEffect(() => {
    if (scene === 0) {
      const t = setTimeout(() => setListStarted(true), 800);
      return () => clearTimeout(t);
    }
  }, [scene]);

  const AdvanceWord = ({
    word,
    delay = 0,
    onClick,
    dark = false,
  }: {
    word: string;
    delay?: number;
    onClick: () => void;
    dark?: boolean;
  }) => (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.7 }}
      whileHover={{ scale: 1.05, letterSpacing: "0.02em" }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={`relative font-serif italic text-2xl underline underline-offset-[8px] transition-colors cursor-pointer ${
        dark
          ? "text-stone-300 decoration-stone-600 hover:text-amber-300 hover:decoration-amber-300"
          : "text-stone-700 decoration-stone-400 hover:text-amber-800 hover:decoration-amber-800"
      }`}
    >
      {word}
      <motion.span
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        className={`absolute -right-3 top-2 size-1.5 rounded-full ${dark ? "bg-amber-300" : "bg-amber-800"}`}
      />
    </motion.button>
  );

  const sceneVariants = {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0.8 } },
    exit: { opacity: 0, transition: { duration: 0.5 } },
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="fixed inset-0 z-40 overflow-hidden"
          style={{
            backgroundColor: scene === 5 && twinStage === 4 ? "#0a0807" : "#f3eee5",
            color: scene === 5 && twinStage === 4 ? "#f5e9d6" : "#1c1917",
            transition: "background-color 1s ease",
          }}
        >
          <button
            onClick={onClose}
            className="fixed top-6 right-6 z-50 size-9 rounded-full bg-stone-900/90 text-stone-50 flex items-center justify-center hover:bg-stone-800 cursor-pointer"
          >
            <X className="size-4" />
          </button>

          <div className="fixed top-7 left-6 z-50 text-[10px] uppercase tracking-[0.4em] text-stone-500 font-sans tabular-nums">
            {String(scene + 1).padStart(2, "0")} / {String(TOTAL).padStart(2, "0")}
          </div>

          <div className="size-full relative">
            <AnimatePresence mode="wait">
              {/* SCENE 0 — overwhelming todo list */}
              {scene === 0 && (
                <motion.div key="s0" {...sceneVariants} className="absolute inset-0 flex flex-col items-center justify-center px-6 py-20 gap-10">
                  <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }} className="font-serif italic text-stone-900 text-[clamp(34px,5vw,64px)] leading-[1.05] text-center">
                    what do i have to do today<span className="text-amber-800">?</span>
                  </motion.h1>
                  <div className="relative w-full flex justify-center items-center min-h-[420px]">
                    <motion.div animate={{ filter: listDone ? "blur(8px)" : "blur(0px)", opacity: listDone ? 0.35 : 1 }} transition={{ duration: 0.9 }}>
                      <AcceleratingList start={listStarted} onDone={() => setListDone(true)} />
                    </motion.div>
                    <AnimatePresence>
                      {listDone && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="relative font-serif italic text-stone-900 text-center leading-[0.92]">
                            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="text-[clamp(36px,5.5vw,72px)]">life gets</motion.div>
                            <motion.div initial={{ opacity: 0, scale: 1.25, filter: "blur(20px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} transition={{ delay: 0.9, duration: 1.0 }} className="text-amber-800 text-[clamp(80px,13vw,200px)]"><em>overwhelming.</em></motion.div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  {listDone && <div className="absolute bottom-12 left-1/2 -translate-x-1/2"><AdvanceWord word="and..." delay={2.2} onClick={next} /></div>}
                </motion.div>
              )}

              {/* SCENE 1 — attention span */}
              {scene === 1 && (
                <motion.div key="s1" {...sceneVariants} className="absolute inset-0 flex items-center justify-center px-6 overflow-hidden">
                  <motion.div initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 2 }} className="absolute inset-0">
                    <Image src="/images/surfers.png" alt="" fill className="object-cover" style={{ filter: "grayscale(0.15) brightness(0.78) contrast(1.02)" }} />
                    <div className="absolute inset-0" style={{ backgroundColor: "rgba(20,18,16,0.28)" }} />
                  </motion.div>
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2 }} className="relative max-w-3xl text-center">
                    <p className="text-[10px] uppercase tracking-[0.4em] text-stone-300/80 mb-6">i.</p>
                    <h2 className="font-serif italic text-stone-50 text-[clamp(40px,6.5vw,84px)] leading-[1.05] drop-shadow-[0_2px_30px_rgba(0,0,0,0.4)]">so much to do,<br />so little <em className="text-amber-300">attention span.</em></h2>
                  </motion.div>
                  <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-10"><AdvanceWord word="so..." delay={2.2} onClick={next} dark /></div>
                </motion.div>
              )}

              {/* SCENE 2 — doom scroll */}
              {scene === 2 && (
                <motion.div key="s2" {...sceneVariants} className="absolute inset-0 flex flex-col items-center justify-center px-6 overflow-hidden">
                  <div className="relative max-w-3xl">
                    <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="font-serif italic text-stone-900 text-[clamp(36px,6vw,80px)] leading-[1.0]">
                      how do i <em className="text-amber-800">start</em><br />when i can just<br />
                      <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }} className="not-italic font-sans text-stone-500" style={{ fontFamily: "Inter, sans-serif" }}>doom-scroll on tiktok?</motion.span>
                    </motion.h2>
                  </div>
                  <div className="absolute bottom-12 left-1/2 -translate-x-1/2"><AdvanceWord word="exactly..." delay={1.8} onClick={next} /></div>
                </motion.div>
              )}

              {/* SCENE 3 — who helps */}
              {scene === 3 && (
                <motion.div key="s3" {...sceneVariants} className="absolute inset-0 flex flex-col items-center justify-center px-6 gap-10">
                  <motion.h2 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="font-serif italic text-stone-900 text-[clamp(38px,6vw,84px)] leading-[1.0] text-center">
                    who&apos;s gonna help <em className="text-amber-800">you?</em>
                  </motion.h2>
                  <AdvanceWord word="guess." delay={0.7} onClick={next} />
                </motion.div>
              )}

              {/* SCENE 4 — you. */}
              {scene === 4 && (
                <motion.div key="s4" {...sceneVariants} className="absolute inset-0 flex flex-col items-center justify-center px-6 gap-8">
                  <motion.div initial={{ opacity: 0, scale: 1.4, filter: "blur(24px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} transition={{ duration: 1.1 }} className="font-serif italic text-amber-800 text-[clamp(140px,24vw,360px)] leading-[0.85]">
                    you<span className="text-stone-900">.</span>
                  </motion.div>
                  <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.0 }} className="font-serif italic text-stone-500 text-lg">( your <em className="text-amber-800">twin</em>, technically )</motion.p>
                  <AdvanceWord word="huh?" delay={1.6} onClick={next} />
                </motion.div>
              )}

              {/* SCENE 5 — twin reveals (personality / lingo / work style) */}
              {scene === 5 && (
                <motion.div key="s5" {...sceneVariants} className="absolute inset-0 flex flex-col items-center justify-center px-6 py-16 overflow-hidden">
                  <motion.div initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6 }} className="absolute inset-0 pointer-events-none">
                    <Image src="/images/sunset.png" alt="" fill className="object-cover" style={{ filter: `blur(${twinStage === 4 ? 26 : 18}px) saturate(${twinStage === 4 ? 0.85 : 1.05}) brightness(${twinStage === 4 ? 0.32 : 0.78})`, transition: "filter 1.4s ease" }} />
                  </motion.div>
                  <motion.div className="absolute inset-0 pointer-events-none" animate={{ backgroundColor: twinStage === 4 ? "rgba(8,6,10,0.7)" : "rgba(243,238,229,0.55)" }} transition={{ duration: 1.4 }} />

                  <div onClick={() => { if (twinStage < 3) setTwinStage((s) => (s + 1) as TwinStage); }} className={`relative w-full max-w-3xl flex flex-col items-center justify-center min-h-[480px] ${twinStage < 3 ? "cursor-pointer" : ""}`}>
                    <AnimatePresence mode="wait">
                      {twinStage === 0 && (
                        <motion.div key="p" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                          <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500">i.</p>
                          <h3 className="font-serif italic text-stone-900 text-[clamp(40px,6vw,72px)] leading-none">your <em className="text-amber-800">personality</em></h3>
                          <motion.span initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0, rotate: -6 }} transition={{ delay: 0.25 }} className="absolute left-2 md:left-0 top-[28%] font-serif italic text-stone-600 text-base bg-stone-50 border border-stone-300 px-3 py-1.5 shadow-sm">&quot;bro r we srs rn&quot;</motion.span>
                          <motion.span initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0, rotate: 5 }} transition={{ delay: 0.55 }} className="absolute right-2 md:right-0 top-[55%] font-serif italic text-stone-600 text-base bg-stone-50 border border-stone-300 px-3 py-1.5 shadow-sm">&quot;ngl this is chopped&quot;</motion.span>
                        </motion.div>
                      )}
                      {twinStage === 1 && (
                        <motion.div key="l" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="absolute inset-0 flex flex-col items-center justify-center gap-6">
                          <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500">ii.</p>
                          <h3 className="font-serif italic text-stone-900 text-[clamp(40px,6vw,72px)] leading-none">your <em className="text-amber-800">lingo</em></h3>
                          <div className="flex gap-3 mt-2 flex-wrap justify-center max-w-xl">
                            {["bruv", "lebron", "lock in", "fr", "chopped", "lowkey", "we cooked"].map((w, i) => (
                              <motion.span key={w} initial={{ opacity: 0, scale: 0.5, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.09, type: "spring", stiffness: 260 }} className="font-serif italic text-stone-700 text-2xl px-3 py-1 border border-stone-300 bg-stone-50">&quot;{w}&quot;</motion.span>
                            ))}
                          </div>
                        </motion.div>
                      )}
                      {twinStage === 2 && (
                        <motion.div key="w" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="absolute inset-0 flex flex-col items-center justify-center gap-5">
                          <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500">iii.</p>
                          <h3 className="font-serif italic text-stone-900 text-[clamp(40px,6vw,72px)] leading-none">your <em className="text-amber-800">work style</em></h3>
                          <p className="font-serif italic text-stone-500 text-lg">pomodoro . big things, broken small.</p>
                          <TaskSplitAnimation trigger={twinStage === 2} />
                        </motion.div>
                      )}
                      {twinStage === 3 && (
                        <motion.div key="b" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-6">
                          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="font-serif italic text-stone-500 text-2xl">you&apos;ve got the pieces.</motion.p>
                          <motion.button initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => setTwinStage(4)} className="relative font-serif italic text-stone-900 text-[clamp(80px,16vw,240px)] leading-none cursor-pointer">
                            but<span className="text-amber-800">.</span>
                            <motion.span animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.4, repeat: Infinity }} className="absolute -right-6 top-6 size-2.5 rounded-full bg-amber-800" />
                          </motion.button>
                        </motion.div>
                      )}
                      {twinStage === 4 && (
                        <motion.div key="locked" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 flex flex-col items-center justify-center gap-7">
                          <motion.h2 initial={{ opacity: 0, scale: 1.25, filter: "blur(24px)" }} animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }} transition={{ delay: 0.5, duration: 1.4 }} className="font-serif italic text-stone-50 text-[clamp(72px,13vw,200px)] leading-[0.85] text-center"><em className="text-amber-300">locked&nbsp;in.</em></motion.h2>
                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}><ListeningRipple color="#fbbf24" /></motion.div>
                          <div className="mt-2"><AdvanceWord word="let's go." delay={2.4} onClick={next} dark /></div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {/* SCENE 6 — final CTA */}
              {scene === 6 && (
                <motion.div key="s6" {...sceneVariants} className="absolute inset-0 flex items-center justify-center px-6 overflow-hidden">
                  <motion.div initial={{ scale: 1.15, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.6 }} className="absolute inset-0">
                    <Image src="/images/running.png" alt="" fill className="object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-stone-950/60" />
                  </motion.div>
                  <div className="relative text-center space-y-8 pb-20">
                    <motion.h2 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 1.1 }} className="font-serif italic text-stone-50 text-[clamp(56px,9vw,140px)] leading-[0.9] drop-shadow-[0_2px_20px_rgba(0,0,0,0.3)]">let&apos;s lock in.</motion.h2>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1, letterSpacing: "0.4em" }} transition={{ delay: 1.2 }} className="font-serif italic text-stone-100 text-2xl">( twin. )</motion.p>
                    <motion.button initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }} whileHover={{ scale: 1.04, letterSpacing: "0.4em" }} whileTap={{ scale: 0.96 }} onClick={onLockIn} className="px-8 py-3.5 bg-stone-50 text-stone-900 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-100 transition-colors cursor-pointer">
                      begin
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
