"use client";
import { useState } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WhyExperience } from "@/components/WhyExperience";

const techStack = [
  { name: "Next.js", role: "app framework" },
  { name: "MongoDB", role: "database" },
  { name: "Claude (Anthropic)", role: "task splitting, check-ins, agent reflection" },
  { name: "ElevenLabs", role: "voice cloning & text-to-speech" },
  { name: "World ID", role: "human verification" },
  { name: "MediaPipe", role: "hand gesture recognition" },
  { name: "Framer Motion", role: "animations" },
  { name: "Tailwind CSS", role: "styling" },
];

export default function AboutPage() {
  const router = useRouter();
  const [whyOpen, setWhyOpen] = useState(false);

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
          <Link href="/" className="font-serif italic text-stone-700 text-base hover:text-amber-800 transition-colors">
            lockin.
          </Link>
          <Link
            href="/"
            className="text-[10px] uppercase tracking-[0.32em] text-stone-500 hover:text-amber-800 transition-colors"
          >
            home
          </Link>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center px-10 py-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl w-full text-center space-y-10"
          >
            <div>
              <h1 className="font-serif italic text-stone-900 text-[clamp(56px,10vw,120px)] leading-[0.85] mb-4">
                lock in.
              </h1>
              <p className="font-serif italic text-stone-600 text-xl leading-relaxed max-w-lg mx-auto">
                what if a locked-in version of you existed? create a twin that talks like you, knows how to push you, and evolves with every session.
              </p>
            </div>

            {/* the experience button */}
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              onClick={() => setWhyOpen(true)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              className="px-10 py-4 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
            >
              see the experience
            </motion.button>

            {/* how it works */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-left pt-6"
            >
              {[
                { num: "01", title: "create your twin", desc: "your personality, your lingo, your workstyle. clone your voice. verify with World ID." },
                { num: "02", title: "you lock in", desc: "your twin knows best on how to motivate you. vocal stims, check-ins, hand gestures." },
                { num: "03", title: "your twin evolves", desc: "it learns how you work, what pushes you, and gets better over time." },
              ].map((s) => (
                <div key={s.num}>
                  <span className="text-[10px] text-stone-400 tabular-nums">{s.num}</span>
                  <h3 className="font-serif italic text-stone-900 text-lg mt-1">{s.title}</h3>
                  <p className="text-stone-500 text-sm mt-1 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </motion.div>

            {/* tech stack */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
              className="pt-6"
            >
              <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-4">built with</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {techStack.map((t) => (
                  <span key={t.name} className="px-3 py-1.5 bg-stone-50 border border-stone-200 text-xs">
                    <span className="font-serif italic text-stone-800">{t.name}</span>
                    <span className="text-stone-400 ml-1.5">{t.role}</span>
                  </span>
                ))}
              </div>
            </motion.div>

            {/* credit */}
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.1 }}
              className="font-serif italic text-stone-500 text-sm pt-4"
            >
              built by connor — la hacks 2026, flicker to flow
            </motion.p>
          </motion.div>
        </main>
      </div>

      <WhyExperience
        open={whyOpen}
        onClose={() => setWhyOpen(false)}
        onLockIn={() => {
          setWhyOpen(false);
          router.push("/session");
        }}
      />
    </div>
  );
}
