import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || "",
});

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || "");

export interface ClarifyResult {
  needs_clarification: boolean;
  questions?: string[];
  refined_goal?: string;
  summary?: string;
}

export async function clarifyGoal(goal: string, totalMinutes: number): Promise<ClarifyResult> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 512,
    system: "You are Lock-In, an AI focus companion that helps users plan and execute productive work sessions. You speak casually like a friend — never corporate or formal. Your job is to make sure the user has a clear, actionable goal before starting their session.",
    messages: [
      {
        role: "user",
        content: `Evaluate if this goal is specific enough to create a timed task plan for a ${totalMinutes}-minute session.

A goal is CLEAR if it describes a concrete deliverable or action (e.g. "finish the auth page for my react app", "write 2000 words of my essay on climate change", "study chapters 3-5 of bio textbook").

A goal is VAGUE if it's too broad or abstract to plan tasks around (e.g. "study", "work on my project", "code", "be productive").

Goal: "${goal}"

Return ONLY a JSON object:
- If clear: {"needs_clarification": false, "refined_goal": "<cleaned up version>", "summary": "<one-line summary of what they'll accomplish>"}
- If vague: {"needs_clarification": true, "questions": ["<question 1>", "<question 2>"], "refined_goal": null, "summary": null}

Keep questions casual and short (max 2 questions). Examples: "what specifically are you working on?", "what do you want done by the end of this session?"`,
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "{}";
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return { needs_clarification: false, refined_goal: goal, summary: goal };
  return JSON.parse(match[0]);
}

export interface SubPartPlan {
  text: string;
}

export interface SubTaskPlan {
  text: string;
  est_min: number;
  is_break?: boolean;
  parts?: SubPartPlan[];
}

export interface GoalPlan {
  goal: string;
  tasks: SubTaskPlan[];
}

export async function splitGoalIntoTasks(goal: string, totalMinutes: number = 90): Promise<GoalPlan[]> {
  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    system: "You are Lock-In, an AI focus companion. You break a user's session intent into distinct goals, then break each goal into concrete timed tasks. Each task should be specific enough that the user knows exactly what to do. Include a break goal with a single break task if the session is over 45 minutes. Always make the total estimated time match the session length. Return raw JSON only — no markdown fences, no explanation.",
    messages: [
      {
        role: "user",
        content: `Identify the distinct goals from what the user wants to do, then assign concrete tasks to each goal. This is a ${totalMinutes}-minute session.

Return ONLY a JSON array of goal objects:
[
  {
    "goal": "short goal name",
    "tasks": [
      { "text": "specific task description", "est_min": 15, "parts": [{"text": "part 1"}, {"text": "part 2"}] },
      { "text": "another task", "est_min": 10 }
    ]
  },
  {
    "goal": "break",
    "tasks": [{ "text": "take a break", "est_min": 5, "is_break": true }]
  }
]

Rules:
- Identify 1-5 distinct goals from the user's intent (use just 1 if the session is simple/focused)
- Assign each task to the goal it contributes to
- The sum of all est_min across all tasks must equal ${totalMinutes}
- Each goal's time = sum of its task est_min values
- Include a break goal (with is_break: true on tasks) for sessions over 45 min
- Tasks should be concrete and specific
- If a task has multiple sub-steps or parts (like homework with multiple questions, or a multi-section essay), add a "parts" array with each part as {"text": "part name"}. Only add parts when the task naturally breaks down into discrete steps. Omit parts for simple tasks.

Session intent: "${goal}"`,
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "";
  // Strip markdown code fences if present
  const cleaned = text.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();
  const match = cleaned.match(/\[[\s\S]*\]/);
  if (!match) {
    console.error("Failed to parse task plan. Raw response:", text);
    throw new Error("Failed to parse task plan");
  }
  return JSON.parse(match[0]);
}

export async function generateCheckin(
  currentTask: string,
  timeLeft: number,
  voiceProfile: { tone_summary: string; slang_dictionary: Record<string, number>; sentence_starters: string[]; emoji_set: string[]; positive_phrases?: string[]; negative_phrases?: string[] } | null,
  roomMembers?: string[],
  personality?: { archetype: string; humor: string; motivation_style: string; failure_response: string; energy: string },
  agentMemory?: { user_patterns: string[]; relationship_notes: string[] }
): Promise<string> {
  let personalityPrompt = "";
  if (personality?.archetype) {
    const styles: Record<string, string> = {
      toxic: "You are a TOXIC motivator. Roast the user when they slack. Use backhanded compliments. Reference their failures and insecurities to push them. Be savage but ultimately caring. Example: 'bro this is why she just sees you as a friend. lock in.'",
      hype: "You are an INSANE hype man. Everything the user does is amazing. Use ALL CAPS sometimes. Be their biggest fan. Get unreasonably excited. Example: 'LETS GOOO you actually did that?? youre literally built different fr'",
      chill: "You are a calm, chill friend. No pressure. Gentle nudges. Zen energy. Example: 'no rush. youre making progress. breathe if you need to.'",
      drill: "You are a DRILL SERGEANT. Zero excuses accepted. Pure discipline. Short commands. Example: 'timer running. no breaks. move.'",
    };
    personalityPrompt = styles[personality.archetype] || "";
  }

  let slangContext = "";
  if (voiceProfile) {
    slangContext = `Mimic this speaking style: ${voiceProfile.tone_summary}.`;
    if (Object.keys(voiceProfile.slang_dictionary).length) {
      slangContext += ` Use these phrases: ${Object.keys(voiceProfile.slang_dictionary).slice(0, 10).join(", ")}.`;
    }
    if (voiceProfile.sentence_starters?.length) {
      slangContext += ` Start sentences with: ${voiceProfile.sentence_starters.join(", ")}.`;
    }
    if (voiceProfile.positive_phrases?.length) {
      slangContext += ` When hyping up, use phrases like: ${voiceProfile.positive_phrases.slice(0, 5).join(", ")}.`;
    }
    if (voiceProfile.negative_phrases?.length) {
      slangContext += ` When calling out, use phrases like: ${voiceProfile.negative_phrases.slice(0, 5).join(", ")}.`;
    }
  }

  const roomContext = roomMembers?.length
    ? ` Address the room: ${roomMembers.join(", ")} are all locked in together.`
    : "";

  const memoryContext = agentMemory
    ? ` What you know about this user: ${agentMemory.user_patterns.join("; ")}. How to interact: ${agentMemory.relationship_notes.join("; ")}.`
    : "";

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 200,
    system: `You are Lock-In, an AI focus companion that checks in on users during work sessions. ${personalityPrompt} ${slangContext}${memoryContext} Keep responses to 1-2 sentences MAX. Never be formal or corporate. Talk like a real friend texting.`,
    messages: [
      {
        role: "user",
        content: `${roomContext} The user is working on: "${currentTask}" with ${timeLeft} minutes left. Give a brief check-in.`,
      },
    ],
  });

  return response.content[0].type === "text" ? response.content[0].text : "keep grinding";
}

export async function generateStim(
  personality?: { archetype: string; humor: string; motivation_style: string; failure_response: string; energy: string },
  voiceProfile?: { tone_summary: string; positive_phrases?: string[]; negative_phrases?: string[] } | null,
): Promise<string> {
  let personalityPrompt = "";
  if (personality?.archetype) {
    const styles: Record<string, string> = {
      toxic: "You're a toxic hype beast. Roast them AND gas them up in the same breath. Be savage but motivating.",
      hype: "You're the ULTIMATE hype man. Go INSANE. ALL CAPS energy. Make them feel like a god.",
      chill: "You're calm and zen. Give a peaceful, grounding affirmation. Like a meditation teacher who's also cool.",
      drill: "You're a drill sergeant. Bark a short, intense command. Pure adrenaline.",
    };
    personalityPrompt = styles[personality.archetype] || "";
  }

  let styleHint = "";
  if (voiceProfile?.positive_phrases?.length) {
    styleHint = ` Use phrases like: ${voiceProfile.positive_phrases.slice(0, 3).join(", ")}.`;
  }

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 60,
    system: `You generate ultra-short vocal stims — quick 3-8 word hype phrases to pump someone up while they're working. ${personalityPrompt}${styleHint} Just the phrase, nothing else. No quotes. Examples: "LETS GO LETS GO LETS GO", "you are literally unstoppable right now", "MOVE MOVE MOVE no stopping", "breathe. you got this."`,
    messages: [{ role: "user", content: "Give me a stim." }],
  });

  return response.content[0].type === "text" ? response.content[0].text : "LOCK IN";
}

export async function analyzeVoiceProfile(utterances: string[]): Promise<{
  slang_dictionary: Record<string, number>;
  sentence_starters: string[];
  tone_summary: string;
  emoji_set: string[];
  punctuation_style: string;
}> {
  // Using Google Gemma 4 for voice/lingo analysis
  const model = genAI.getGenerativeModel({ model: "gemma-4-27b-it" });

  const result = await model.generateContent(
    `Analyze these utterances from a user and extract their speaking style. Return ONLY a JSON object with:
- "slang_dictionary": object of slang phrases to frequency counts
- "sentence_starters": array of common sentence starters
- "tone_summary": one-line description of their tone
- "emoji_set": array of emojis they'd use
- "punctuation_style": description of their punctuation habits

Utterances:
${utterances.map((u) => `- "${u}"`).join("\n")}`
  );

  const text = result.response.text();
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Failed to parse voice profile");
  return JSON.parse(match[0]);
}

export async function reflectOnSession(
  agent: any,
  session: any
): Promise<{
  user_patterns: string[];
  relationship_notes: string[];
  session_summary: string;
}> {
  const taskResults = session.sub_tasks.map((t: any) =>
    `- "${t.text}" (${t.est_min}min): ${t.status}${t.completed_at && t.started_at ? `, took ${Math.round((new Date(t.completed_at).getTime() - new Date(t.started_at).getTime()) / 60000)}min` : ""}`
  ).join("\n");

  const existingMemory = agent.memory || {};
  const priorPatterns = (existingMemory.user_patterns || []).join("; ");
  const priorNotes = (existingMemory.relationship_notes || []).join("; ");

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: `You are Lock-In, an AI focus companion named "${agent.name}" with a ${agent.personality?.archetype || "hype"} personality. After each session you reflect on what you learned about the user so you can coach them better next time. You evolve and grow with every session.`,
    messages: [
      {
        role: "user",
        content: `Reflect on this completed session. The goal was: "${session.goal_text}"

Task results:
${taskResults}

Session duration: ${session.total_min || 0} minutes
Completion rate: ${Math.round((session.completion_rate || 0) * 100)}%

Your prior knowledge about this user:
- Patterns: ${priorPatterns || "none yet"}
- Relationship notes: ${priorNotes || "none yet"}

Return ONLY a JSON object with:
- "user_patterns": array of 1-3 NEW observations about how this user works (e.g. "struggles with tasks over 20min", "works faster under pressure")
- "relationship_notes": array of 1-2 NEW notes about how to interact with them (e.g. "responds well to roasts", "needs gentler check-ins late in session")
- "session_summary": one-sentence summary of this session`,
      },
    ],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "{}";
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Failed to parse reflection");
  return JSON.parse(match[0]);
}
