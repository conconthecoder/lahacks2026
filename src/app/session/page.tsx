"use client";
import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { SprintDots, SubTask } from "@/components/SprintDots";
import { BreathingOrb } from "@/components/BreathingOrb";
import { Whisper } from "@/components/Whisper";
import { RoomDots } from "@/components/RoomDots";
import { FocusMode } from "@/components/FocusMode";
import { GestureHud } from "@/components/GestureHud";
import { useVoiceCapture } from "@/lib/useVoiceCapture";
import { useHandGesture } from "@/lib/useHandGesture";
import { usePiP } from "@/lib/usePiP";
import { getUserId } from "@/lib/user";
import Link from "next/link";

type Stage = "setup" | "clarify" | "splitting" | "review" | "session" | "complete";

interface AgentOption {
  _id: string;
  name: string;
  image?: string;
  voice_id?: string;
  personality: { archetype: string };
  is_default: boolean;
}

interface PlanPart {
  text: string;
  done?: boolean;
}

interface PlanTask {
  text: string;
  est_min: number;
  is_break?: boolean;
  parts?: PlanPart[];
}

interface PlanGoal {
  goal: string;
  tasks: PlanTask[];
  is_break?: boolean;
}

// Compute goal minutes and percentage from tasks
function goalMin(g: PlanGoal): number {
  return g.tasks.reduce((s, t) => s + t.est_min, 0);
}
function goalPct(g: PlanGoal, allGoals: PlanGoal[]): number {
  const totalNonBreak = allGoals.filter((gg) => !gg.is_break).reduce((s, gg) => s + goalMin(gg), 0);
  if (totalNonBreak === 0) return 0;
  return Math.round((goalMin(g) / totalNonBreak) * 100);
}

// Flatten goals into ordered SubTasks, tagging each with its goal index
function flattenGoals(goals: PlanGoal[]): SubTask[] {
  const out: SubTask[] = [];
  for (let gi = 0; gi < goals.length; gi++) {
    const g = goals[gi];
    const pct = goalPct(g, goals);
    for (const t of g.tasks) {
      out.push({
        text: t.text,
        est_min: t.est_min,
        weight_pct: pct,
        is_break: t.is_break || g.is_break,
        parts: t.parts?.map((p) => ({ text: p.text, done: false })),
        status: "pending",
        goalIdx: gi,
      });
    }
  }
  // Mark first as active
  if (out.length > 0) out[0].status = "active";
  return out;
}

export default function SessionPage() {
  const [stage, setStage] = useState<Stage>("setup");
  const [goalText, setGoalText] = useState("");
  const [tasks, setTasks] = useState<SubTask[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [whisperText, setWhisperText] = useState("lock in fr.");
  const [focusOpen, setFocusOpen] = useState(false);
  const [totalMinutes, setTotalMinutes] = useState(90);
  const [aiLine, setAiLine] = useState("lock in. you got this.");

  // Agent selection
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [loadingAgents, setLoadingAgents] = useState(true);

  // Clarify stage
  const [clarifyQuestions, setClarifyQuestions] = useState<string[]>([]);
  const [clarifyAnswer, setClarifyAnswer] = useState("");

  // Review stage — goals with tasks
  const [planGoals, setPlanGoals] = useState<PlanGoal[]>([]);
  const [goalSummary, setGoalSummary] = useState("");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  // Timer speed
  const [timerSpeed, setTimerSpeed] = useState(1);

  // Hand gestures — pending action confirmed with thumbs up
  const [gesturesEnabled, setGesturesEnabled] = useState(false);
  const { gesture, cameraReady } = useHandGesture(gesturesEnabled && stage === "session");
  const [pendingGesture, setPendingGesture] = useState<string | null>(null);

  // Collapsible panels
  const [showOptions, setShowOptions] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Dopamine roast when paused
  const [pauseRoast, setPauseRoast] = useState<string | null>(null);

  // Multiplayer room
  const [roomCode, setRoomCode] = useState("");
  const [roomJoinCode, setRoomJoinCode] = useState("");
  const [activeRoom, setActiveRoom] = useState<{ code: string; members: { user_id: string; display_name: string }[] } | null>(null);
  const [roomError, setRoomError] = useState("");

  const createRoom = async () => {
    setRoomError("");
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host_id: getUserId(), display_name: selectedAgent?.name || "host" }),
      });
      const data = await res.json();
      if (data.room) setActiveRoom(data.room);
    } catch { setRoomError("failed to create room"); }
  };

  const joinRoom = async () => {
    setRoomError("");
    if (!roomJoinCode.trim()) return;
    try {
      const res = await fetch("/api/rooms", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: roomJoinCode.trim().toUpperCase(), user_id: getUserId(), display_name: selectedAgent?.name || "guest", action: "join" }),
      });
      const data = await res.json();
      if (data.error) { setRoomError(data.error); return; }
      if (data.room) setActiveRoom(data.room);
    } catch { setRoomError("failed to join room"); }
  };

  const leaveRoom = async () => {
    if (!activeRoom) return;
    await fetch("/api/rooms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: activeRoom.code, user_id: getUserId(), action: "leave" }),
    });
    setActiveRoom(null);
  };

  // Compute per-goal progress during session
  const goalProgress = useMemo(() => {
    const map: Record<number, { done: number; total: number }> = {};
    for (const t of tasks) {
      const gi = t.goalIdx ?? 0;
      if (!map[gi]) map[gi] = { done: 0, total: 0 };
      if (!t.is_break) {
        map[gi].total++;
        if (t.status === "done") map[gi].done++;
        else if (t.status === "active") {
          const taskTotal = t.est_min * 60;
          const elapsed = taskTotal - secondsLeft;
          map[gi].done += elapsed / Math.max(taskTotal, 1);
        }
      }
    }
    return map;
  }, [tasks, secondsLeft]);

  // Overall progress weighted by goal percentages
  const overallProgress = useMemo(() => {
    let total = 0;
    for (const g of planGoals) {
      const pctVal = goalPct(g, planGoals);
      if (pctVal <= 0) continue;
      const gp = goalProgress[planGoals.indexOf(g)];
      if (gp && gp.total > 0) {
        total += (pctVal / 100) * (gp.done / gp.total);
      }
    }
    return Math.min(total, 1);
  }, [planGoals, goalProgress]);

  // Current goal name
  const activeGoalName = useMemo(() => {
    const idx = tasks.findIndex((t) => t.status === "active");
    if (idx === -1) return "";
    const gi = tasks[idx].goalIdx ?? 0;
    return planGoals[gi]?.goal || "";
  }, [tasks, planGoals]);

  const { isListening, transcript, startListening, stopListening } = useVoiceCapture();

  // Load agents on mount
  useEffect(() => {
    const uid = getUserId();
    fetch(`/api/agents?user_id=${uid}`)
      .then((r) => r.json())
      .then((data) => {
        setAgents(data.agents || []);
        const def = data.agents?.find((a: AgentOption) => a.is_default);
        if (def) setSelectedAgentId(def._id);
        else if (data.agents?.length) setSelectedAgentId(data.agents[0]._id);
      })
      .catch(console.error)
      .finally(() => setLoadingAgents(false));
  }, []);

  // mouse parallax
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 50, damping: 20 });
  const sy = useSpring(my, { stiffness: 50, damping: 20 });
  const orb1X = useTransform(sx, [-1, 1], [-30, 30]);
  const orb1Y = useTransform(sy, [-1, 1], [-30, 30]);
  const orb2X = useTransform(sx, [-1, 1], [20, -20]);
  const orb2Y = useTransform(sy, [-1, 1], [20, -20]);

  const activeIdx = tasks.findIndex((t) => t.status === "active");
  const activeTask = tasks[activeIdx]?.text ?? "rest.";
  const isBreak = tasks[activeIdx]?.is_break ?? false;
  const currentDuration = tasks[activeIdx]?.est_min ?? 25;
  const total = currentDuration * 60;
  const taskProgress = useMemo(() => (total > 0 ? 1 - secondsLeft / total : 0), [secondsLeft, total]);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const timeLabel = `${mm}:${ss}`;

  const selectedAgent = agents.find((a) => a._id === selectedAgentId);

  // Show roast when user pauses during session
  useEffect(() => {
    if (stage !== "session") return;
    if (!running) {
      setPauseRoast("that's why she left you");
    } else {
      setPauseRoast(null);
    }
  }, [running, stage]);

  // Toggle pause callback for PiP and gestures
  const togglePause = useCallback(() => setRunning((r) => !r), []);
  const skipTask = useCallback(() => handleSkip(), []);

  // Picture-in-Picture — auto-opens when switching tabs
  const { pipActive, openPiP, closePiP } = usePiP(
    {
      task: activeTask,
      timeLabel,
      goalName: activeGoalName,
      progress: taskProgress,
      paused: !running,
    },
    togglePause,
    skipTask
  );

  // React to hand gestures — palm = toggle pause, shaka = skip, both palms = done, prayer = stim
  useEffect(() => {
    if (!gesture || stage !== "session") return;

    if (gesture === "horns") {
      triggerStim();
      return;
    } else if (gesture === "palm") {
      setPendingGesture(running ? "pause" : "resume");
    } else if (gesture === "shaka") {
      setPendingGesture("skip task");
    } else if (gesture === "both_palms") {
      setPendingGesture("finish task");
    } else if (gesture === "thumbsup" && pendingGesture) {
      if (pendingGesture === "pause") {
        setRunning(false);
        setWhisperText("paused.");
      } else if (pendingGesture === "resume") {
        setRunning(true);
        setWhisperText("let's go.");
      } else if (pendingGesture === "skip task") {
        handleSkip();
      } else if (pendingGesture === "finish task") {
        handleAdvance();
      }
      setPendingGesture(null);
    }
  }, [gesture, stage]);

  // Clear pending gesture after 5s if not confirmed
  useEffect(() => {
    if (!pendingGesture) return;
    const t = setTimeout(() => setPendingGesture(null), 5000);
    return () => clearTimeout(t);
  }, [pendingGesture]);

  // countdown — respects timerSpeed
  useEffect(() => {
    if (!running || stage !== "session") return;
    const interval = 1000 / timerSpeed;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          handleAdvance();
          return 0;
        }
        return s - 1;
      });
    }, interval);
    return () => clearInterval(t);
  }, [running, stage, timerSpeed]);

  // periodic AI check-ins
  useEffect(() => {
    if (stage !== "session" || !running) return;
    const interval = setInterval(async () => {
      try {
        setSpeaking(true);
        const res = await fetch("/api/checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            current_task: activeTask,
            time_left: Math.floor(secondsLeft / 60),
            agent_id: selectedAgentId,
          }),
        });
        const data = await res.json();
        if (data.message) {
          setWhisperText(data.message);
          setAiLine(data.message);
          speakMessage(data.message);
        }
        setTimeout(() => setSpeaking(false), 2000);
      } catch {
        setSpeaking(false);
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [stage, running, activeTask, secondsLeft]);

  const speakMessage = async (text: string) => {
    try {
      const voiceId = agents.find((a) => a._id === selectedAgentId)?.voice_id;
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice_id: voiceId }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const audio = new Audio(URL.createObjectURL(blob));
        audio.play();
        return;
      }
    } catch {}
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.1;
      speechSynthesis.speak(u);
    }
  };

  // Step 1: Submit goal → clarify check
  const handleSubmitGoal = async () => {
    stopListening();
    const parts = [goalText.trim(), transcript.trim()].filter(Boolean);
    const goal = parts.join(". ");
    if (!goal.trim()) return;
    setGoalText(goal);

    setStage("splitting");
    try {
      const res = await fetch("/api/goals/clarify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal_text: goal, total_minutes: totalMinutes }),
      });
      const data = await res.json();

      if (data.needs_clarification) {
        setClarifyQuestions(data.questions || ["what specifically do you want to get done?"]);
        setStage("clarify");
      } else {
        const refined = data.refined_goal || goal;
        setGoalText(refined);
        setGoalSummary(data.summary || refined);
        await splitAndReview(refined);
      }
    } catch (e) {
      console.error(e);
      await splitAndReview(goal);
    }
  };

  // Step 2: After clarification
  const handleClarifySubmit = async () => {
    const refined = `${goalText}. ${clarifyAnswer}`;
    setGoalText(refined);
    setStage("splitting");
    await splitAndReview(refined);
  };

  // Split goal into goals+tasks and show review
  const splitAndReview = async (goal: string) => {
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal_text: goal,
          total_minutes: totalMinutes,
          agent_id: selectedAgentId,
          user_id: getUserId(),
        }),
      });
      const data = await res.json();
      if (data.goals) {
        setSessionId(data.session?._id || null);
        const goals: PlanGoal[] = data.goals.map((g: any) => ({
          goal: g.goal,
          is_break: g.tasks?.every((t: any) => t.is_break) || false,
          tasks: (g.tasks || []).map((t: any) => ({
            text: t.text,
            est_min: t.est_min,
            is_break: t.is_break || false,
            parts: t.parts?.map((p: any) => ({ text: p.text, done: false })),
          })),
        }));
        setPlanGoals(goals);
        if (!goalSummary) setGoalSummary(goal);
        setStage("review");
      }
    } catch (e) {
      console.error(e);
      setStage("setup");
    }
  };

  // Step 3: Confirm plan and start session
  const handleLockIn = () => {
    const mapped = flattenGoals(planGoals);
    setTasks(mapped);
    if (mapped.length > 0) {
      setSecondsLeft(mapped[0].est_min * 60);
      setWhisperText(`first up: ${mapped[0].text}`);
      setAiLine(`first up: ${mapped[0].text}. lock in.`);
    }
    setRunning(true);
    setStage("session");
  };

  // Move to next task, marking current as the given status
  const advanceWith = (markAs: "done" | "skipped") => {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.status === "active");
      if (idx === -1) return prev;
      const next = [...prev];
      next[idx] = { ...next[idx], status: markAs };
      if (next[idx + 1]) {
        next[idx + 1] = { ...next[idx + 1], status: "active" };
        setSecondsLeft(next[idx + 1].est_min * 60);
        setWhisperText(`next: ${next[idx + 1].text}`);
        setAiLine(markAs === "done" ? `nice. next: ${next[idx + 1].text}` : `skipped. now: ${next[idx + 1].text}`);
      } else {
        setStage("complete");
        setRunning(false);
        setWhisperText("you finished everything. legend.");
        if (sessionId && selectedAgentId) {
          fetch("/api/agents/reflect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ agent_id: selectedAgentId, session_id: sessionId }),
          });
        }
      }

      if (sessionId) {
        fetch("/api/sessions", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ session_id: sessionId, sub_task_index: idx, status: markAs }),
        });
      }

      return next;
    });
  };

  const handleAdvance = () => advanceWith("done");
  const handleSkip = () => advanceWith("skipped");

  const triggerCheckin = async () => {
    setSpeaking(true);
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_task: activeTask,
          time_left: Math.floor(secondsLeft / 60),
          agent_id: selectedAgentId,
        }),
      });
      const data = await res.json();
      if (data.message) {
        setWhisperText(data.message);
        setAiLine(data.message);
        speakMessage(data.message);
      }
    } catch {}
    setTimeout(() => setSpeaking(false), 2000);
  };

  const stimCooldownRef = useRef(false);
  const triggerStim = async () => {
    if (stimCooldownRef.current) return;
    stimCooldownRef.current = true;
    setSpeaking(true);
    setWhisperText("...");
    try {
      const res = await fetch("/api/stim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agent_id: selectedAgentId }),
      });
      const data = await res.json();
      if (data.message) {
        setWhisperText(data.message);
        setAiLine(data.message);
        speakMessage(data.message);
      }
    } catch {}
    setTimeout(() => { setSpeaking(false); stimCooldownRef.current = false; }, 4000);
  };

  // Edit a task in review
  const startEdit = (goalIdx: number, taskIdx: number) => {
    setEditingKey(`${goalIdx}-${taskIdx}`);
    setEditText(planGoals[goalIdx].tasks[taskIdx].text);
  };
  const saveGoalName = (goalIdx: number) => {
    if (editText.trim()) {
      setPlanGoals((prev) => {
        const next = [...prev];
        next[goalIdx] = { ...next[goalIdx], goal: editText.trim() };
        return next;
      });
    }
    setEditingKey(null);
    setEditText("");
  };

  const saveEdit = (goalIdx: number, taskIdx: number) => {
    setPlanGoals((prev) => {
      const next = [...prev];
      const tasks = [...next[goalIdx].tasks];
      tasks[taskIdx] = { ...tasks[taskIdx], text: editText };
      next[goalIdx] = { ...next[goalIdx], tasks };
      return next;
    });
    setEditingKey(null);
    setEditText("");
  };
  const removeTask = (goalIdx: number, taskIdx: number) => {
    setPlanGoals((prev) => {
      const next = [...prev];
      const tasks = next[goalIdx].tasks.filter((_, i) => i !== taskIdx);
      if (tasks.length === 0) {
        return next.filter((_, i) => i !== goalIdx);
      }
      next[goalIdx] = { ...next[goalIdx], tasks };
      return next;
    });
  };

  const addPart = (goalIdx: number, taskIdx: number, text: string) => {
    setPlanGoals((prev) => {
      const next = [...prev];
      const tasks = [...next[goalIdx].tasks];
      const parts = [...(tasks[taskIdx].parts || []), { text, done: false }];
      tasks[taskIdx] = { ...tasks[taskIdx], parts };
      next[goalIdx] = { ...next[goalIdx], tasks };
      return next;
    });
  };

  const removePart = (goalIdx: number, taskIdx: number, partIdx: number) => {
    setPlanGoals((prev) => {
      const next = [...prev];
      const tasks = [...next[goalIdx].tasks];
      const parts = tasks[taskIdx].parts?.filter((_, i) => i !== partIdx);
      tasks[taskIdx] = { ...tasks[taskIdx], parts };
      next[goalIdx] = { ...next[goalIdx], tasks };
      return next;
    });
  };

  const updateTaskTime = (goalIdx: number, taskIdx: number, newMin: number) => {
    setPlanGoals((prev) => {
      const next = [...prev];
      const tasks = [...next[goalIdx].tasks];
      tasks[taskIdx] = { ...tasks[taskIdx], est_min: Math.max(1, newMin) };
      next[goalIdx] = { ...next[goalIdx], tasks };
      return next;
    });
  };

  const togglePart = (taskIdx: number, partIdx: number) => {
    setTasks((prev) => {
      const next = [...prev];
      const t = next[taskIdx];
      if (!t.parts) return prev;
      const parts = [...t.parts];
      parts[partIdx] = { ...parts[partIdx], done: !parts[partIdx].done };
      next[taskIdx] = { ...t, parts };
      return next;
    });
  };

  // Drag a goal's percentage → redistribute minutes across goals
  // newPct is the desired percentage of non-break time for this goal
  const adjustGoalTime = (idx: number, newPct: number) => {
    setPlanGoals((prev) => {
      const g = prev[idx];
      if (g.is_break) return prev;

      // Total non-break minutes
      const totalNB = prev.filter((gg) => !gg.is_break).reduce((s, gg) => s + goalMin(gg), 0);
      if (totalNB === 0) return prev;

      const currentPct = goalPct(g, prev);
      if (newPct === currentPct) return prev;

      // New minutes for this goal
      const newMin = Math.max(5, Math.round((newPct / 100) * totalNB));
      const currentMin = goalMin(g);
      const delta = newMin - currentMin;

      // Scale this goal's tasks proportionally
      const scaledGoal = scaleGoalTasks(g, newMin);

      // Distribute the delta across other non-break goals
      const otherNB = prev.filter((gg, i) => i !== idx && !gg.is_break);
      const otherMin = otherNB.reduce((s, gg) => s + goalMin(gg), 0);

      return prev.map((gg, i) => {
        if (i === idx) return scaledGoal;
        if (gg.is_break) return gg;
        // Proportionally shrink/grow other goals
        const share = otherMin > 0 ? goalMin(gg) / otherMin : 1 / otherNB.length;
        const newGoalMin = Math.max(5, Math.round(goalMin(gg) - delta * share));
        return scaleGoalTasks(gg, newGoalMin);
      });
    });
  };

  // Scale a goal's task est_min to fit a new total, preserving ratios
  function scaleGoalTasks(g: PlanGoal, newTotalMin: number): PlanGoal {
    const currentTotal = goalMin(g);
    if (currentTotal === 0 || currentTotal === newTotalMin) return g;
    const scale = newTotalMin / currentTotal;
    const scaled = g.tasks.map((t, i) => ({
      ...t,
      est_min: Math.max(1, Math.round(t.est_min * scale)),
    }));
    // Fix rounding error on last task
    const diff = newTotalMin - scaled.reduce((s, t) => s + t.est_min, 0);
    if (diff !== 0 && scaled.length > 0) {
      scaled[scaled.length - 1].est_min = Math.max(1, scaled[scaled.length - 1].est_min + diff);
    }
    return { ...g, tasks: scaled };
  }

  const totalPlanMin = planGoals.reduce((s, g) => s + g.tasks.reduce((ss, t) => ss + t.est_min, 0), 0);
  const totalPlanTasks = planGoals.reduce((s, g) => s + g.tasks.length, 0);

  return (
    <div
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
        my.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      className="size-full min-h-screen relative overflow-hidden"
      style={{ fontFamily: "Inter, system-ui, sans-serif", backgroundColor: "#f3eee5", color: "#1c1917" }}
    >
      {/* drifting parallax orbs */}
      <motion.div
        style={{ x: orb1X, y: orb1Y }}
        className="absolute -top-40 -right-40 size-[700px] rounded-full pointer-events-none"
      >
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="size-full rounded-full"
          style={{ background: "radial-gradient(circle, rgba(217,180,140,0.55) 0%, transparent 65%)" }}
        />
      </motion.div>
      <motion.div
        style={{ x: orb2X, y: orb2Y }}
        className="absolute -bottom-60 -left-40 size-[700px] rounded-full pointer-events-none"
      >
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="size-full rounded-full"
          style={{ background: "radial-gradient(circle, rgba(220,170,180,0.4) 0%, transparent 65%)" }}
        />
      </motion.div>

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
          <Link href="/" className="font-serif italic text-stone-700 text-base hover:text-amber-800 transition-colors">lockin.</Link>
          <div className="flex items-center gap-4">
            {(stage === "review" || stage === "splitting") && (
              <select
                value={totalMinutes}
                onChange={(e) => setTotalMinutes(Number(e.target.value))}
                className="bg-transparent border border-stone-300 rounded-lg px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-stone-600 focus:outline-none cursor-pointer"
              >
                <option value={25}>25 min</option>
                <option value={50}>50 min</option>
                <option value={90}>90 min</option>
                <option value={120}>2 hours</option>
              </select>
            )}
            <AnimatePresence>
              {stage === "session" && (
                <motion.button
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setFocusOpen(true)}
                                    className="text-[10px] uppercase tracking-[0.32em] text-stone-600 hover:text-amber-800 transition-colors cursor-pointer"
                >
                  enter focus
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </header>

        {/* overall progress bar — visible during session */}
        {stage === "session" && (
          <div className="px-10 pt-2">
            <div className="w-full h-1 bg-stone-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-amber-800 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(overallProgress * 100, 100)}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-[9px] uppercase tracking-[0.3em] text-stone-400">
                {tasks.filter((t) => t.status === "done").length}/{tasks.length} tasks
              </span>
              <div className="flex items-center gap-3">
                {timerSpeed > 1 && (
                  <span className="text-[9px] uppercase tracking-[0.3em] text-amber-700">{timerSpeed}x speed</span>
                )}
                <span className="text-[9px] uppercase tracking-[0.3em] text-stone-400">
                  {Math.round(overallProgress * 100)}%
                </span>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 flex items-center justify-center px-10">
          <AnimatePresence mode="wait">
            {/* SETUP */}
            {stage === "setup" && (
              <motion.div
                key="setup"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                className="flex flex-col items-center gap-8 max-w-lg w-full"
              >
                <motion.h1
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1, duration: 0.9 }}
                  className="font-serif italic text-stone-900 text-[clamp(36px,6vw,64px)] leading-[0.95] text-center"
                >
                  what are we<br />
                  <em className="text-amber-800">locking in</em> on?
                </motion.h1>

                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="w-full">
                  <textarea
                    value={goalText}
                    onChange={(e) => setGoalText(e.target.value)}
                    placeholder="describe what you want to accomplish..."
                    className="w-full bg-transparent border border-stone-300 rounded-xl px-4 py-3 text-stone-800 placeholder-stone-400 focus:outline-none focus:border-amber-700 resize-none h-20 text-sm font-serif italic"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmitGoal(); }
                    }}
                  />
                </motion.div>

                <div className="flex items-center gap-4">
                  <motion.button
                                                            onClick={isListening ? stopListening : startListening}
                    className={`size-12 rounded-full flex items-center justify-center cursor-pointer transition-colors ${isListening ? "bg-red-700" : "bg-stone-900 hover:bg-amber-900"}`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="23" />
                      <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                  </motion.button>
                  {isListening && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-serif italic text-stone-500 text-xs">listening...</motion.span>}
                  {transcript && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-serif italic text-stone-700 text-xs max-w-[200px] truncate">{transcript}</motion.span>}
                </div>

                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="w-full">
                  <p className="text-[10px] uppercase tracking-[0.3em] text-stone-500 mb-3">person</p>
                  <div className="flex gap-6 justify-center flex-wrap">
                    {loadingAgents ? (
                      <span className="font-serif italic text-stone-400 text-sm">loading...</span>
                    ) : agents.length === 0 ? (
                      <span className="font-serif italic text-stone-400 text-sm">no people yet — <a href="/onboarding" className="text-amber-800 underline">create one</a></span>
                    ) : (
                      agents.map((a) => (
                        <motion.button
                          key={a._id}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedAgentId(a._id)}
                          className={`flex flex-col items-center gap-0 cursor-pointer transition-all ${selectedAgentId === a._id ? "opacity-100" : "opacity-50 hover:opacity-80"}`}
                        >
                          {/* head */}
                          <div className={`relative ${selectedAgentId === a._id ? "ring-2 ring-amber-700 ring-offset-2 ring-offset-[#f3eee5]" : ""} rounded-full`}>
                            {a.image ? (
                              <img src={a.image} alt={a.name} className="size-16 rounded-full object-cover" />
                            ) : (
                              <div className="size-16 rounded-full bg-stone-200 flex items-center justify-center">
                                <span className="font-serif italic text-stone-400 text-lg">{a.name.slice(0, 2)}</span>
                              </div>
                            )}
                          </div>
                          {/* stick body */}
                          <svg width="16" height="32" viewBox="0 0 16 32" className="text-stone-300 mt-[-1px]">
                            <line x1="8" y1="0" x2="8" y2="18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            <line x1="8" y1="7" x2="2" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            <line x1="8" y1="7" x2="14" y2="14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            <line x1="8" y1="18" x2="3" y2="30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            <line x1="8" y1="18" x2="13" y2="30" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                          </svg>
                          {/* name */}
                          <span className="font-serif italic text-stone-700 text-xs mt-0.5">{a.name}</span>
                          <span className="text-[8px] uppercase tracking-wider text-stone-400">{a.personality?.archetype}</span>
                        </motion.button>
                      ))
                    )}
                    <Link href="/onboarding">
                      <motion.div
                        whileHover={{ y: -2 }}
                        className="flex flex-col items-center gap-1 cursor-pointer opacity-40 hover:opacity-70 transition-opacity"
                      >
                        <div className="size-16 rounded-full border-2 border-dashed border-stone-300 flex items-center justify-center">
                          <span className="text-stone-400 text-xl">+</span>
                        </div>
                        <span className="font-serif italic text-stone-400 text-xs mt-5">new</span>
                      </motion.div>
                    </Link>
                  </div>
                </motion.div>

                {/* multiplayer room */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="w-full">
                  {activeRoom ? (
                    <div className="border border-stone-200 rounded-lg px-4 py-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] uppercase tracking-[0.3em] text-stone-500">room</p>
                        <button onClick={leaveRoom} className="text-[9px] text-stone-400 hover:text-red-600 transition-colors cursor-pointer">leave</button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-amber-800 text-lg tracking-widest font-medium">{activeRoom.code}</span>
                        <span className="text-[9px] text-stone-400">{activeRoom.members.length} member{activeRoom.members.length !== 1 ? "s" : ""}</span>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        {activeRoom.members.map((m, i) => (
                          <span key={i} className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">{m.display_name}</span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[10px] uppercase tracking-[0.3em] text-stone-500">multiplayer</p>
                      <div className="flex gap-2">
                        <button onClick={createRoom} className="flex-1 border border-stone-200 rounded-lg px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-stone-500 hover:text-amber-800 hover:border-amber-700 transition-all cursor-pointer">
                          create room
                        </button>
                        <div className="flex-1 flex gap-1">
                          <input
                            value={roomJoinCode}
                            onChange={(e) => setRoomJoinCode(e.target.value.toUpperCase())}
                            placeholder="CODE"
                            className="flex-1 bg-transparent border border-stone-200 rounded-lg px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-stone-600 placeholder-stone-300 focus:outline-none focus:border-amber-700 font-mono min-w-0"
                            onKeyDown={(e) => e.key === "Enter" && joinRoom()}
                          />
                          <button onClick={joinRoom} className="border border-stone-200 rounded-lg px-3 py-2 text-[10px] uppercase tracking-[0.2em] text-stone-500 hover:text-amber-800 hover:border-amber-700 transition-all cursor-pointer">
                            join
                          </button>
                        </div>
                      </div>
                      {roomError && <p className="text-[10px] text-red-600 font-serif italic">{roomError}</p>}
                    </div>
                  )}
                </motion.div>

                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: goalText || transcript ? 1 : 0.3, y: 0 }}
                                                      onClick={handleSubmitGoal}
                  disabled={!goalText && !transcript}
                  className="px-10 py-3.5 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  lock in{selectedAgent ? ` (${selectedAgent.name})` : ""}
                </motion.button>
              </motion.div>
            )}

            {/* CLARIFY */}
            {stage === "clarify" && (
              <motion.div
                key="clarify"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                className="flex flex-col items-center gap-8 max-w-lg w-full"
              >
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-center">
                  <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-3">{selectedAgent?.name || "your person"} needs a bit more</p>
                  <h2 className="font-serif italic text-stone-900 text-[clamp(28px,4vw,44px)] leading-tight">hold on — <em className="text-amber-800">what exactly?</em></h2>
                </motion.div>

                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="w-full bg-stone-100 border border-stone-200 rounded-lg px-4 py-2">
                  <p className="text-[9px] uppercase tracking-[0.3em] text-stone-400 mb-1">you said</p>
                  <p className="font-serif italic text-stone-600 text-sm">{goalText}</p>
                </motion.div>

                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="w-full space-y-2">
                  {clarifyQuestions.map((q, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.2 }} className="font-serif italic text-stone-700 text-sm">
                      &ldquo;{q}&rdquo;
                    </motion.div>
                  ))}
                </motion.div>

                <textarea
                  value={clarifyAnswer}
                  onChange={(e) => setClarifyAnswer(e.target.value)}
                  placeholder="be more specific..."
                  autoFocus
                  className="w-full bg-transparent border border-stone-300 rounded-xl px-4 py-3 text-stone-800 placeholder-stone-400 focus:outline-none focus:border-amber-700 resize-none h-20 text-sm font-serif italic"
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleClarifySubmit(); } }}
                />

                <div className="flex gap-4">
                  <motion.button onClick={() => { setStage("splitting"); splitAndReview(goalText); }} className="text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer transition-colors">skip</motion.button>
                  <motion.button onClick={handleClarifySubmit} disabled={!clarifyAnswer.trim()} className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer disabled:opacity-30">go</motion.button>
                </div>
              </motion.div>
            )}

            {/* SPLITTING — agent face as loader */}
            {stage === "splitting" && (
              <motion.div key="split" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-8">
                <div className="relative">
                  {/* Agent face circle */}
                  <motion.div
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-[-8px] rounded-full"
                    style={{ background: "conic-gradient(from 0deg, transparent 0%, rgba(146,115,74,0.5) 30%, transparent 60%)" }}
                  />
                  <motion.div
                    animate={{ scale: [1, 1.03, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="size-48 rounded-full overflow-hidden border-2 border-amber-800/40 relative bg-stone-200"
                  >
                    {selectedAgent?.image ? (
                      <img src={selectedAgent.image} alt={selectedAgent.name} className="size-full object-cover" />
                    ) : (
                      <div className="size-full flex items-center justify-center bg-stone-100">
                        <span className="font-serif italic text-stone-400 text-4xl">{selectedAgent?.name?.slice(0, 2) || "AI"}</span>
                      </div>
                    )}
                    {/* scanning overlay */}
                    <motion.div
                      animate={{ y: ["-100%", "100%"] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-x-0 h-8 bg-gradient-to-b from-transparent via-amber-700/20 to-transparent pointer-events-none"
                    />
                  </motion.div>
                  {/* pulsing ring */}
                  <motion.div
                    animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0, 0.4] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute inset-0 rounded-full border border-amber-800/30"
                  />
                </div>
                <p className="font-serif italic text-stone-500 text-sm">{selectedAgent?.name || "your person"} is planning your session...</p>
                <motion.div className="flex gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <motion.span key={i} initial={{ scaleY: 0.3, opacity: 0.3 }} animate={{ scaleY: [0.3, 1, 0.3], opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }} className="w-px h-8 bg-amber-800 origin-center" />
                  ))}
                </motion.div>
              </motion.div>
            )}

            {/* REVIEW — goals with weight sliders + nested tasks */}
            {stage === "review" && (
              <motion.div
                key="review"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                className="flex flex-col items-center gap-6 max-w-xl w-full"
              >
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
                  <p className="text-[10px] uppercase tracking-[0.4em] text-stone-500 mb-2">your plan</p>
                  <h2 className="font-serif italic text-stone-900 text-[clamp(24px,4vw,40px)] leading-tight">{goalSummary}</h2>
                </motion.div>

                {/* weight bar — one segment per goal */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="w-full">
                  <div className="flex justify-between text-[9px] uppercase tracking-[0.3em] text-stone-400 mb-1">
                    <span>{planGoals.filter((g) => !g.is_break).length} goals · {totalPlanTasks} tasks</span>
                    <span>{totalPlanMin} min total</span>
                  </div>
                  <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden flex">
                    {planGoals.map((g, i) => (
                      <motion.div
                        key={i}
                        initial={{ width: 0 }}
                        animate={{ width: `${(goalMin(g) / Math.max(totalPlanMin, 1)) * 100}%` }}
                        transition={{ delay: 0.3 + i * 0.1, duration: 0.5 }}
                        className="h-full"
                        style={{ backgroundColor: g.is_break ? "rgb(168,162,158)" : `hsl(${28 + i * 30}, ${65 - i * 5}%, ${42 + i * 5}%)` }}
                      />
                    ))}
                  </div>
                </motion.div>

                {/* goal list with nested tasks */}
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="w-full space-y-4">
                  {planGoals.map((g, gi) => (
                    <motion.div
                      key={gi}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + gi * 0.1 }}
                      className="border border-stone-200 bg-stone-50/50 rounded-lg px-4 py-3"
                    >
                      {/* goal header — click to edit name */}
                      <div className="flex items-center gap-3">
                        <div
                          className="size-3 rounded-full shrink-0"
                          style={{ backgroundColor: g.is_break ? "rgb(168,162,158)" : `hsl(${28 + gi * 30}, ${65 - gi * 5}%, ${42 + gi * 5}%)` }}
                        />
                        {editingKey === `goal-${gi}` ? (
                          <input
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            onBlur={() => { saveGoalName(gi); }}
                            onKeyDown={(e) => e.key === "Enter" && saveGoalName(gi)}
                            autoFocus
                            className="flex-1 bg-transparent border-b border-amber-700 text-stone-800 text-sm py-0.5 focus:outline-none font-serif italic"
                          />
                        ) : (
                          <span
                            onClick={() => { if (!g.is_break) { setEditingKey(`goal-${gi}`); setEditText(g.goal); } }}
                            className={`font-serif italic text-sm flex-1 ${g.is_break ? "text-stone-400" : "text-stone-800 cursor-pointer hover:text-amber-800"} transition-colors`}
                          >
                            {g.is_break ? `☕ ${g.goal}` : g.goal}
                          </span>
                        )}
                        <span className="text-[10px] text-stone-400 tabular-nums shrink-0">
                          {goalMin(g)}m
                        </span>
                        {!g.is_break && (
                          <span className="text-[10px] font-mono text-amber-800 tabular-nums shrink-0 w-8 text-right">
                            {goalPct(g, planGoals)}%
                          </span>
                        )}
                      </div>

                      {/* weight slider for this goal */}
                      {!g.is_break && (
                        <div className="flex items-center gap-2 mt-2 ml-6">
                          <input
                            type="range"
                            min="5"
                            max="90"
                            value={goalPct(g, planGoals)}
                            onChange={(e) => adjustGoalTime(gi, parseInt(e.target.value))}
                            className="flex-1 accent-amber-700 h-1 cursor-pointer"
                          />
                        </div>
                      )}

                      {/* nested tasks */}
                      <div className="mt-2 ml-6 space-y-2">
                        {g.tasks.map((t, ti) => (
                          <div key={ti}>
                            <div className="flex items-center gap-2 group">
                              <span className="text-[9px] text-stone-300">·</span>
                              {editingKey === `${gi}-${ti}` ? (
                                <input
                                  value={editText}
                                  onChange={(e) => setEditText(e.target.value)}
                                  onBlur={() => saveEdit(gi, ti)}
                                  onKeyDown={(e) => e.key === "Enter" && saveEdit(gi, ti)}
                                  autoFocus
                                  className="flex-1 bg-transparent border-b border-amber-700 text-stone-700 text-xs py-0.5 focus:outline-none"
                                />
                              ) : (
                                <span
                                  onClick={() => startEdit(gi, ti)}
                                  className="flex-1 text-stone-600 text-xs cursor-pointer hover:text-amber-800 transition-colors"
                                >
                                  {t.text}
                                </span>
                              )}
                              <input
                                type="number"
                                min="1"
                                value={t.est_min}
                                onChange={(e) => updateTaskTime(gi, ti, parseInt(e.target.value) || 1)}
                                className="w-10 text-[9px] text-stone-400 tabular-nums bg-transparent border-b border-transparent hover:border-stone-300 focus:border-amber-700 focus:outline-none text-right cursor-pointer"
                              />
                              <span className="text-[9px] text-stone-400">m</span>
                              <button
                                onClick={() => removeTask(gi, ti)}
                                className="text-stone-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all text-[10px] cursor-pointer"
                              >
                                x
                              </button>
                            </div>
                            {/* sub-parts */}
                            {t.parts && t.parts.length > 0 && (
                              <div className="ml-5 mt-1 space-y-0.5">
                                {t.parts.map((p, pi) => (
                                  <div key={pi} className="flex items-center gap-2 group/part">
                                    <span className="text-[8px] text-stone-300">–</span>
                                    <span className="text-[10px] text-stone-500 flex-1">{p.text}</span>
                                    <button
                                      onClick={() => removePart(gi, ti, pi)}
                                      className="text-stone-300 hover:text-red-600 opacity-0 group-hover/part:opacity-100 transition-all text-[9px] cursor-pointer"
                                    >
                                      x
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                            {/* add part button */}
                            <button
                              onClick={() => {
                                const partText = prompt("Add a sub-part:");
                                if (partText?.trim()) addPart(gi, ti, partText.trim());
                              }}
                              className="ml-5 mt-0.5 text-[9px] text-stone-400 hover:text-amber-800 cursor-pointer transition-colors"
                            >
                              + add part
                            </button>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </motion.div>

                {/* actions */}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="flex gap-4 pt-4">
                  <motion.button
                                                            onClick={() => { setStage("setup"); setPlanGoals([]); setGoalSummary(""); }}
                    className="text-[10px] uppercase tracking-[0.32em] text-stone-400 hover:text-stone-700 cursor-pointer"
                  >
                    start over
                  </motion.button>
                  <motion.button
                                                            onClick={handleLockIn}
                    className="px-10 py-3.5 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
                  >
                    lock in
                  </motion.button>
                </motion.div>
              </motion.div>
            )}

            {/* SESSION */}
            {stage === "session" && (
              <motion.div
                key="ses"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="w-full max-w-5xl flex gap-10"
              >
                {/* LEFT SIDEBAR — just NOW card + expandable goal overview */}
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="hidden md:flex flex-col gap-4 w-56 shrink-0 pt-4"
                >
                  {/* current task highlight */}
                  {!isBreak && activeIdx >= 0 && (
                    <div className="border border-amber-700/40 bg-amber-50/30 rounded-lg px-3 py-2.5">
                      <p className="text-[9px] uppercase tracking-[0.3em] text-amber-800 mb-1">now</p>
                      <p className="font-serif italic text-stone-800 text-sm leading-snug">{activeTask}</p>
                      <p className="text-[9px] text-stone-400 mt-1 tabular-nums">{timeLabel} left · {currentDuration}m total</p>
                    </div>
                  )}

                  {/* room members */}
                  {activeRoom && (
                    <div className="border border-stone-200 rounded-lg px-3 py-2">
                      <p className="text-[9px] uppercase tracking-[0.3em] text-stone-400 mb-1.5">room · {activeRoom.code}</p>
                      <RoomDots
                        members={activeRoom.members.map((m) => ({
                          initials: m.display_name.slice(0, 2).toUpperCase(),
                          verified: false,
                          progress: overallProgress,
                        }))}
                      />
                    </div>
                  )}

                  {/* expandable overall goal view */}
                  <button
                    onClick={() => setShowOptions((o) => !o)}
                    className="text-[9px] uppercase tracking-[0.3em] text-stone-400 hover:text-amber-800 transition-colors cursor-pointer text-left"
                  >
                    {showOptions ? "hide overview ▴" : "see overall goal ▾"}
                  </button>

                  <AnimatePresence>
                    {showOptions && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden space-y-3"
                      >
                        {/* progress */}
                        <div>
                          <div className="flex items-baseline justify-between mb-1">
                            <span className="text-[9px] uppercase tracking-[0.3em] text-stone-400">progress</span>
                            <span className="font-mono text-amber-800 text-sm font-medium">{Math.round(overallProgress * 100)}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                            <motion.div className="h-full bg-amber-800 rounded-full" animate={{ width: `${Math.min(overallProgress * 100, 100)}%` }} transition={{ duration: 0.5 }} />
                          </div>
                        </div>

                        {/* per-goal sections */}
                        {planGoals.map((g, gi) => {
                          if (g.is_break) return null;
                          const gp = goalProgress[gi];
                          const pct = gp && gp.total > 0 ? Math.round((gp.done / gp.total) * 100) : 0;
                          const isActiveGoal = activeGoalName === g.goal;
                          const goalColor = `hsl(${28 + gi * 30}, ${65 - gi * 5}%, ${42 + gi * 5}%)`;
                          const goalTasks = tasks.filter((t) => t.goalIdx === gi);
                          const doneTasks = goalTasks.filter((t) => t.status === "done").length;
                          return (
                            <div key={gi}>
                              <div className="flex items-center gap-2 mb-1">
                                <div className="size-2 rounded-full shrink-0" style={{ backgroundColor: goalColor }} />
                                <span className={`font-serif italic text-xs flex-1 ${isActiveGoal ? "text-amber-800" : "text-stone-600"}`}>{g.goal}</span>
                                <span className="text-[9px] text-stone-400 tabular-nums">{doneTasks}/{goalTasks.length}</span>
                              </div>
                              <div className="ml-4 w-full h-1 bg-stone-200 rounded-full overflow-hidden">
                                <motion.div className="h-full rounded-full" style={{ backgroundColor: goalColor }} animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
                              </div>
                            </div>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>

                {/* MAIN CENTER */}
                <div className="flex-1 flex flex-col items-center gap-8">
                  <AnimatePresence mode="wait">
                    {isBreak ? (
                      <motion.div key="break" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="flex flex-col items-center gap-8">
                        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[10px] uppercase tracking-[0.5em] text-stone-400">break time</motion.p>
                        <motion.div animate={{ scale: [1, 1.02, 1] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }} className="font-serif italic text-stone-400 text-[clamp(80px,18vw,200px)] leading-none tabular-nums">
                          {timeLabel}
                        </motion.div>
                        <motion.p animate={{ opacity: [0.4, 0.8, 0.4] }} transition={{ duration: 3, repeat: Infinity }} className="font-serif italic text-stone-400 text-lg">breathe. stretch. hydrate.</motion.p>
                        <motion.button onClick={handleSkip} className="px-8 py-3 border border-stone-300 text-[10px] uppercase tracking-[0.32em] text-stone-500 hover:border-amber-700 hover:text-amber-800 transition-colors cursor-pointer">
                          skip break
                        </motion.button>
                      </motion.div>
                    ) : (
                      <motion.div key="work" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-6 w-full relative">
                        {/* one-line task summary */}
                        <AnimatePresence mode="wait">
                          <motion.p
                            key={activeTask}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.5 }}
                            className="font-serif italic text-stone-900 text-[clamp(18px,3vw,28px)] leading-snug text-center max-w-md"
                          >
                            {activeTask}
                          </motion.p>
                        </AnimatePresence>

                        {/* orb + agent stick figure */}
                        <div className="flex items-center gap-6">
                          {/* agent stick figure */}
                          <div className="hidden sm:flex flex-col items-center">
                            <div className="relative">
                              {selectedAgent?.image ? (
                                <img src={selectedAgent.image} alt={selectedAgent.name} className="size-14 rounded-full object-cover border border-stone-200" />
                              ) : (
                                <div className="size-14 rounded-full bg-stone-200 flex items-center justify-center">
                                  <span className="font-serif italic text-stone-400 text-sm">{selectedAgent?.name?.slice(0, 2) || "AI"}</span>
                                </div>
                              )}
                            </div>
                            <svg width="14" height="28" viewBox="0 0 14 28" className="text-stone-300 mt-[-1px]">
                              <line x1="7" y1="0" x2="7" y2="16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                              <line x1="7" y1="6" x2="1" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                              <line x1="7" y1="6" x2="13" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                              <line x1="7" y1="16" x2="2" y2="26" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                              <line x1="7" y1="16" x2="12" y2="26" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                            <span className="font-serif italic text-stone-400 text-[9px] mt-0.5">{selectedAgent?.name}</span>
                          </div>

                          {/* orb */}
                          <motion.button whileTap={{ scale: 0.97 }} onClick={() => setRunning((r) => !r)} className="cursor-pointer">
                            <BreathingOrb progress={taskProgress} label={timeLabel} size={300} />
                          </motion.button>
                        </div>

                        {/* view more — task details */}
                        {activeGoalName && (() => {
                          const gi = tasks[activeIdx]?.goalIdx ?? 0;
                          const gTasks = tasks.filter((t) => t.goalIdx === gi);
                          const dTasks = gTasks.filter((t) => t.status === "done").length;
                          return (
                            <div className="flex items-center gap-2 text-[9px] text-stone-400">
                              <span className="uppercase tracking-[0.3em]">{activeGoalName}</span>
                              <span>·</span>
                              <span className="tabular-nums">{dTasks}/{gTasks.length} done</span>
                              <span>·</span>
                              <span className="tabular-nums">{timeLabel} left</span>
                            </div>
                          );
                        })()}

                        {/* FULL PAUSE TAKEOVER */}
                        <AnimatePresence>
                          {!running && pauseRoast && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.3 }}
                              className="fixed inset-0 z-50 flex flex-col items-center justify-center"
                              style={{ backgroundColor: "#1c1917" }}
                            >
                              <motion.p
                                initial={{ scale: 0.5, opacity: 0 }}
                                animate={{ scale: 1, opacity: 0.5 }}
                                transition={{ type: "spring", damping: 12, delay: 0.1 }}
                                className="text-[10px] uppercase tracking-[0.5em] text-red-600 select-none"
                              >
                                paused
                              </motion.p>

                              <motion.h1
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 }}
                                className="font-serif italic text-stone-300 text-[clamp(48px,10vw,120px)] leading-none text-center mt-4"
                              >
                                {pauseRoast}
                              </motion.h1>

                              <motion.button
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.8 }}
                                                                whileTap={{ scale: 0.94 }}
                                onClick={() => setRunning(true)}
                                className="mt-12 px-10 py-4 bg-amber-700 text-stone-50 text-[11px] uppercase tracking-[0.4em] cursor-pointer hover:bg-amber-600 transition-colors"
                              >
                                fine. resuming.
                              </motion.button>

                              <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: [0, 0.4, 0] }}
                                transition={{ delay: 1.5, duration: 3, repeat: Infinity }}
                                className="absolute bottom-10 text-[10px] uppercase tracking-[0.4em] text-stone-600"
                              >
                                {timeLabel} remaining
                              </motion.p>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* whisper text */}
                        <Whisper text={whisperText} speaking={speaking} />

                        {/* stim button */}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={triggerStim}
                          disabled={speaking}
                          className="px-5 py-2 rounded-full bg-amber-800/90 text-stone-50 text-[10px] uppercase tracking-[0.3em] hover:bg-amber-700 transition-colors cursor-pointer disabled:opacity-40 mb-2"
                        >
                          {speaking ? "..." : "hype me"}
                        </motion.button>

                        {/* 3 minimal buttons + advanced toggle */}
                        <div className="flex items-center gap-4">
                          <button onClick={() => setRunning((r) => !r)} className="text-[10px] uppercase tracking-[0.3em] text-stone-400 hover:text-amber-800 transition cursor-pointer">{running ? "pause" : "resume"}</button>
                          <button onClick={handleSkip} className="text-[10px] uppercase tracking-[0.3em] text-stone-400 hover:text-amber-800 transition cursor-pointer">skip</button>
                          <button onClick={handleAdvance} className="text-[10px] uppercase tracking-[0.3em] text-stone-400 hover:text-amber-800 transition cursor-pointer">done</button>
                          <span className="text-stone-300">|</span>
                          <button
                            onClick={() => setShowAdvanced((a) => !a)}
                            className="text-[9px] uppercase tracking-[0.3em] text-stone-400 hover:text-amber-800 transition-colors cursor-pointer"
                          >
                            {showAdvanced ? "hide ▴" : "advanced ▾"}
                          </button>
                        </div>

                        <AnimatePresence>
                          {showAdvanced && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="w-full max-w-lg overflow-hidden flex flex-col items-center gap-4"
                            >
                              {/* speed */}
                              <div className="flex items-center gap-3">
                                <span className="text-[9px] uppercase tracking-[0.3em] text-stone-400">speed</span>
                                {[1, 1.5, 2, 5].map((s) => (
                                  <button
                                    key={s}
                                    onClick={() => setTimerSpeed(s)}
                                    className={`text-[9px] tabular-nums px-2 py-1 rounded transition-colors cursor-pointer ${timerSpeed === s ? "bg-amber-800 text-stone-50" : "text-stone-400 hover:text-amber-800"}`}
                                  >
                                    {s}x
                                  </button>
                                ))}
                              </div>

                              {/* gestures */}
                              <GestureHud
                                detected={gesture}
                                pendingAction={pendingGesture}
                                cameraReady={cameraReady}
                                enabled={gesturesEnabled}
                                onToggle={() => setGesturesEnabled((e) => !e)}
                              />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}

            {/* COMPLETE */}
            {stage === "complete" && (
              <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-8">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }} className="font-serif italic text-amber-800 text-[clamp(80px,16vw,200px)] leading-none">done.</motion.div>
                <div className="w-full max-w-xs">
                  <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden">
                    <motion.div className="h-full bg-amber-800 rounded-full" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 1, delay: 0.5 }} />
                  </div>
                </div>
                <p className="font-serif italic text-stone-500 text-lg">{tasks.filter((t) => t.status === "done").length}/{tasks.length} tasks completed</p>
                <div className="flex gap-4">
                  <motion.button
                                                            onClick={() => {
                      setStage("setup"); setTasks([]); setPlanGoals([]); setGoalText(""); setGoalSummary("");
                      setWhisperText("lock in fr."); setRunning(false); setClarifyAnswer(""); setClarifyQuestions([]); setTimerSpeed(1);
                    }}
                    className="px-8 py-3 bg-stone-900 text-stone-50 text-[11px] uppercase tracking-[0.32em] hover:bg-amber-900 transition-colors cursor-pointer"
                  >
                    new session
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="px-10 pb-6" />
      </div>

      <FocusMode
        open={focusOpen}
        onClose={() => setFocusOpen(false)}
        timeLabel={timeLabel}
        progress={taskProgress}
        task={activeTask}
        aiLine={aiLine}
      />
    </div>
  );
}
