# LA Hacks 2026 — Lock-In

## Project Overview

**Lock-In** is an AI focus companion that creates a digital twin of you — with your personality, your lingo, and your workstyle — to hold you accountable during work sessions. Your twin checks in on you, roasts you when you slack, hypes you up, and evolves over time as it learns how you work.

### Core Flow
1. **Create your twin** — Pick a personality archetype, teach it how you talk, set your work preferences, clone your voice, verify with World ID
2. **Lock in** — Describe your goal, your twin breaks it into timed tasks, then motivates you throughout the session with vocal stims, check-ins, and hand gesture interactions
3. **Your twin evolves** — After each session, the agent reflects and updates its memory of how to push you better

---

## Prize Tracks & Alignment

### 1. Auth0 — "AI Agents" Prize Track
**Status: INTEGRATED**
**Alignment: STRONG** — Zero submissions so far = guaranteed spotlight

How Lock-In uses Auth0:
- NextAuth v5 + Auth0 provider for user authentication
- Sign in/out flow in home page header
- Each user's AI twins are private and secured behind their Auth0 session
- Auth0 AI Agents: our twins ARE AI agents that act on behalf of authenticated users
- Agents have persistent memory, personality, and evolve over time — true AI agent behavior

**Talking points for judges:**
- "Our AI twins aren't just chatbots — they're persistent agents with memory, personality, and voice that evolve with every session"
- "Auth0 secures the identity layer so each user's agent is private and tied to a real account"

### 2. Google — Gemma 4 Model
**Status: INTEGRATED**
**Alignment: STRONG**

How Lock-In uses Gemma 4:
- `gemma-4-27b-it` analyzes user text messages/lingo to extract speaking patterns
- Outputs: slang dictionary, sentence starters, tone summary, emoji set, punctuation style
- This profile is used to make the AI twin speak like the user
- Unique use case: personality cloning, not just chatbot responses

**Talking points for judges:**
- "Gemma 4 does something no other model in our stack does — it reads how you actually talk and extracts your linguistic fingerprint"
- "We're not using Gemma for chat. We're using it for identity — turning raw text messages into a personality profile"

### 3. Arista Networks — "Connect the Dots"
**Status: STRONG FIT**
**Alignment: NATURAL** — "Build an application that successfully connects people to resources or routes useful data"

How Lock-In connects the dots:
- Connects users to personalized AI agents that understand their work patterns
- Auth0 connects users to their secure agent identities
- World ID connects agents to verified human identities (sybil-resistant)
- Multiplayer rooms connect users to each other for group focus sessions
- Session data routes back to agents for continuous improvement

**Talking points for judges:**
- "We connect 5 different identity + AI systems into one cohesive focus experience"
- "The data loop is: user → agent → session → reflection → better agent. Every session makes the connection stronger"

### 4. World ID / Worldcoin
**Status: INTEGRATED**
**Alignment: STRONG**

How Lock-In uses World ID:
- Agents can be verified as "backed by a real human" via World ID orb proof
- Verified badge displayed on agent profiles
- Foundation for trust in multiplayer rooms (verified-only rooms)
- Uses v4 API with RP signing, IDKit widget, nullifier hash storage

**Talking points for judges:**
- "In multiplayer, you need to know the person next to you is real. World ID gives us sybil resistance at the agent level"
- "We verify agents, not accounts — your digital twin has proof of humanity"

### 5. ElevenLabs — Voice AI
**Status: INTEGRATED**
**Alignment: STRONG**

How Lock-In uses ElevenLabs:
- Text-to-speech for agent check-ins and vocal stims during sessions
- Instant voice cloning — users record audio, agent speaks in their voice
- Per-agent voice IDs stored in database
- Fallback to browser SpeechSynthesis when unavailable

**Talking points for judges:**
- "Your twin doesn't just text you — it talks to you. In your own voice."
- "Voice cloning makes accountability personal. Hearing yourself say 'lock in' hits different"

### 6. Anthropic — Claude
**Status: CORE DEPENDENCY**

How Lock-In uses Claude:
- Goal clarification (is the goal specific enough?)
- Task splitting (break goal into timed sub-tasks with breaks)
- Personality-aware check-ins (toxic/hype/chill/drill archetypes)
- Vocal stims (short 3-8 word hype phrases)
- Post-session agent reflection (memory updates)

**Talking points for judges:**
- "Claude is the brain. It plans your session, checks in on you, hypes you up, and after the session it reflects on what worked so the agent improves"

---

## Tech Stack

| Tech | Role |
|------|------|
| Next.js 16 | App framework |
| MongoDB Atlas | Database |
| Claude Sonnet 4.6 | Task planning, check-ins, stims, reflection |
| Gemma 4 27B | Voice/lingo analysis |
| ElevenLabs | TTS + voice cloning |
| World ID v4 | Human verification |
| Auth0 + NextAuth v5 | User authentication |
| MediaPipe | Hand gesture recognition |
| Framer Motion | Animations |
| Tailwind CSS | Styling |

---

## Features Implemented

- [x] AI twin creation (personality, lingo, workstyle)
- [x] Voice cloning (ElevenLabs)
- [x] World ID verification per agent
- [x] Goal -> task splitting with Claude
- [x] Timed focus sessions with progress tracking
- [x] Personality-aware AI check-ins
- [x] Vocal stims ("hype me" button + horns gesture)
- [x] Hand gesture controls (palm, shaka, horns, thumbsup, both_palms)
- [x] Agent editing (rename, photo, delete, set default)
- [x] Gemma 4 lingo analysis
- [x] Picture-in-Picture focus mode
- [x] Post-session agent reflection + memory
- [x] Auth0 user authentication
- [x] Multiplayer rooms (create/join/leave)

---

## Competitive Advantages

### Why Lock-In stands out

1. **It's not another chatbot.** Every other hackathon project wraps an LLM in a chat UI. Lock-In creates a persistent AI agent with personality, voice, memory, and work awareness. It's a digital twin, not a text box.

2. **Multi-modal interaction.** Voice (ElevenLabs TTS + cloning), gestures (MediaPipe hand tracking), text, and visual feedback (breathing orb, stick figures, PiP). Most projects are text-in, text-out. Lock-In is full-sensory.

3. **6 sponsor integrations, all genuine.** Auth0 (identity), Gemma 4 (lingo analysis), ElevenLabs (voice), World ID (verification), Claude (AI brain), MediaPipe (gestures). None are bolt-ons — each serves a unique role.

4. **The personality loop is novel.** Gemma extracts how you talk -> Claude uses that profile to speak like you -> ElevenLabs says it in your voice -> after the session, Claude reflects and the agent evolves. No one else is doing this.

5. **Multiplayer accountability.** Create rooms, lock in together. Other focus apps are solo. Lock-In makes focus social without making it distracting.

6. **Gesture-driven UX.** Hold up horns for a hype phrase. Palm to pause. Shaka to skip. No other hackathon project has hand gesture controls.

7. **Beautiful, opinionated design.** Warm paper aesthetic, stick figure avatars, breathing orb, serif italic typography. It looks like nothing else at the hackathon.

### One-liner pitches by track

- **Auth0**: "AI agents that authenticate, remember, and evolve — secured by Auth0"
- **Gemma**: "We use Gemma 4 to clone your personality from your text messages"
- **Arista**: "Connecting 5 AI/identity systems into one focus experience"
- **World ID**: "Your AI twin has proof of humanity"
- **ElevenLabs**: "Your twin talks to you in your own cloned voice"
- **General**: "What if a locked-in version of you existed?"

---

## Demo Script (2 min)

1. **Landing** — "what if a locked-in version of you existed?" -> 3 steps
2. **Onboarding** — Create twin: pick toxic motivator, paste some texts, set work style, snap a photo
3. **Voice clone** — Record 30s of talking, clone voice
4. **World ID** — Verify agent (show badge)
5. **Session** — Type goal "finish my hackathon submission", twin splits into tasks, hit lock in
6. **During session** — Show check-in, hit "hype me" for vocal stim, do horns gesture
7. **Multiplayer** — Create a room, share code, show room members
8. **Home** — Show stick figure agents, play voice intro, sign in/out
