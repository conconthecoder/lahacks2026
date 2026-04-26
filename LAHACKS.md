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
**Status: IMPLEMENTING**
**Alignment: STRONG** — Zero submissions so far = guaranteed spotlight

How Lock-In uses Auth0:
- User authentication (login/signup) to tie agents to real accounts
- Each user's AI twins are private and secured behind their Auth0 session
- Auth0 AI Agents: our twins ARE AI agents that act on behalf of authenticated users

### 2. Google — Gemma 4 Model
**Status: INTEGRATED**
**Alignment: STRONG**

How Lock-In uses Gemma 4:
- `gemma-4-27b-it` analyzes user text messages/lingo to extract speaking patterns
- Outputs: slang dictionary, sentence starters, tone summary, emoji set, punctuation style
- This profile is used to make the AI twin speak like the user
- Unique use case: personality cloning, not just chatbot responses

### 3. Arista Networks — "Connect the Dots"
**Status: STRONG FIT**
**Alignment: NATURAL** — "Build an application that successfully connects people to resources or routes useful data"

How Lock-In connects the dots:
- Connects users to personalized AI agents that understand their work patterns
- Auth0 connects users to their secure agent identities
- World ID connects agents to verified human identities (sybil-resistant)
- Multiplayer rooms connect users to each other for group focus sessions
- Session data routes back to agents for continuous improvement

### 4. World ID / Worldcoin
**Status: INTEGRATED**
**Alignment: STRONG**

How Lock-In uses World ID:
- Agents can be verified as "backed by a real human" via World ID orb proof
- Verified badge displayed on agent profiles
- Foundation for trust in multiplayer rooms (verified-only rooms)
- Uses v4 API with RP signing, IDKit widget, nullifier hash storage

### 5. ElevenLabs — Voice AI
**Status: INTEGRATED**
**Alignment: STRONG**

How Lock-In uses ElevenLabs:
- Text-to-speech for agent check-ins and vocal stims during sessions
- Instant voice cloning — users record audio, agent speaks in their voice
- Per-agent voice IDs stored in database
- Fallback to browser SpeechSynthesis when unavailable

### 6. Anthropic — Claude
**Status: CORE DEPENDENCY**

How Lock-In uses Claude:
- Goal clarification (is the goal specific enough?)
- Task splitting (break goal into timed sub-tasks with breaks)
- Personality-aware check-ins (toxic/hype/chill/drill archetypes)
- Vocal stims (short 3-8 word hype phrases)
- Post-session agent reflection (memory updates)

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
| Auth0 | User authentication (implementing) |
| MediaPipe | Hand gesture recognition |
| Framer Motion | Animations |
| Tailwind CSS | Styling |

---

## Features Implemented

- [x] AI twin creation (personality, lingo, workstyle)
- [x] Voice cloning (ElevenLabs)
- [x] World ID verification per agent
- [x] Goal → task splitting with Claude
- [x] Timed focus sessions with progress tracking
- [x] Personality-aware AI check-ins
- [x] Vocal stims ("hype me" button + horns gesture)
- [x] Hand gesture controls (palm, shaka, horns, thumbsup, both_palms)
- [x] Agent editing (rename, photo, delete, set default)
- [x] Gemma 4 lingo analysis
- [x] Picture-in-Picture focus mode
- [x] Post-session agent reflection + memory
- [ ] Auth0 user authentication
- [ ] Multiplayer rooms UI
- [ ] Session history view

---

## Demo Script (2 min)

1. **Landing** — "what if a locked-in version of you existed?" → 3 steps
2. **Onboarding** — Create twin: pick toxic motivator, paste some texts, set work style, snap a photo
3. **Voice clone** — Record 30s of talking, clone voice
4. **World ID** — Verify agent (optional, show badge)
5. **Session** — Type goal "finish my hackathon submission", twin splits into tasks, hit lock in
6. **During session** — Show check-in, hit "hype me" for vocal stim, do horns gesture 🤘
7. **Home** — Show stick figure agents, play voice intro
