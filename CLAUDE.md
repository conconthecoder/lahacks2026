@AGENTS.md

# Lock-In: AI Focus Companion

## Architecture

Next.js 16 app with App Router + Turbopack. MongoDB for persistence. No ORM abstraction — Mongoose models directly.

## Key Files

### Pages
- `src/app/page.tsx` — Landing (new users) + Dashboard (returning). Stick figure agent display, "wassup" greeting, lock in button
- `src/app/session/page.tsx` — Core session flow: setup → clarify → splitting → review → session → complete. Timer, check-ins, vocal stims, gesture controls
- `src/app/onboarding/page.tsx` — 7-step twin creation: name → personality → lingo → workstyle → confirm → voice clone → World ID verify
- `src/app/about/page.tsx` — About page with 3-step explainer + tech stack

### API Routes
- `/api/agents` — CRUD for AI twin agents (GET/POST/PATCH/DELETE)
- `/api/agents/reflect` — Post-session agent reflection via Claude
- `/api/agents/image` — Agent profile image generation
- `/api/goals` — Claude splits user goal into timed tasks
- `/api/goals/clarify` — Claude clarifies vague goals
- `/api/checkin` — Periodic AI check-in messages during sessions (personality-aware)
- `/api/stim` — Short vocal stim phrases (3-8 words) for quick hype
- `/api/tts` — ElevenLabs text-to-speech (supports per-agent voice_id)
- `/api/voice-clone` — ElevenLabs instant voice cloning from audio upload
- `/api/voice-profile` — Gemma 4 analyzes user lingo/speaking patterns
- `/api/profile` — User profile CRUD
- `/api/sessions` — Session persistence (PATCH for task status updates)
- `/api/rooms` — Multiplayer room management
- `/api/verify` — World ID proof verification, marks agent as verified
- `/api/rp-signature` — Generates RP signature for World ID widget

### Lib
- `src/lib/ai.ts` — All AI logic: Claude (clarify, split, checkin, stim, reflect), Gemma 4 (voice analysis)
- `src/lib/models.ts` — Mongoose schemas: User, Agent, Session, VoiceProfile, Room
- `src/lib/mongodb.ts` — MongoDB connection singleton (`connectDB()`)
- `src/lib/useHandGesture.ts` — MediaPipe hand landmark detection. Gestures: palm, shaka, thumbsup, horns, both_palms
- `src/lib/useVoiceCapture.ts` — Browser SpeechRecognition for voice goal input
- `src/lib/usePiP.ts` — Picture-in-Picture mode for focus
- `src/lib/user.ts` — localStorage user ID + name helpers

### Components
- `WorldIDVerify.tsx` — World ID verification widget (compact + full modes)
- `GestureHud.tsx` — Gesture legend + toggle pill with status dot
- `Whisper.tsx` — Animated AI message display
- `SprintDots.tsx` — Task progress visualization
- `BreathingOrb.tsx` — Animated breathing orb
- `FocusMode.tsx` — PiP focus overlay
- `PhotoCapture.tsx` — Camera/upload for agent photos

## Data Models

### Agent (the "twin")
- `user_id`, `name`, `image`, `voice_id`, `verified`, `nullifier_hash`
- `personality`: archetype (toxic/hype/chill/drill), humor, motivation_style, failure_response, energy
- `lingo`: tone_summary, slang_dictionary, sentence_starters, positive/negative phrases, sample_texts
- `work_style`: sprint_preference, checkin_frequency, distraction_response, break_style
- `memory`: user_patterns[], session_history[], relationship_notes[]

### Session
- `user_id`, `agent_id`, `goal_text`, `goal_category`
- `sub_tasks[]`: text, est_min, weight_pct, status (pending/active/done/skipped)
- `total_min`, `completion_rate`, `voice_inputs[]`

## AI Models Used
- **Claude Sonnet 4.6** — Goal clarification, task splitting, check-ins, stims, agent reflection
- **Gemma 4 27B** — Voice/lingo analysis (slang extraction, tone summary)
- **ElevenLabs turbo v2.5** — TTS for agent voice, voice cloning

## External Services
- **MongoDB Atlas** — Database
- **Anthropic API** — Claude for AI logic
- **Google AI API** — Gemma for lingo analysis
- **ElevenLabs** — TTS + voice cloning
- **World ID (Worldcoin)** — Human verification for agents
- **MediaPipe** — Hand gesture detection (client-side)

## Auth
- NextAuth v5 with Auth0 provider (`src/lib/auth.ts`)
- `AuthProvider` wraps app in `SessionProvider`
- Sign in/out buttons in home page header
- Agent data keyed to localStorage user ID (not auth session ID) for backwards compat
- Auth0 callback: `/api/auth/callback/auth0`

## Multiplayer
- Room create/join/leave via `/api/rooms` (POST/GET/PATCH)
- Room code generated server-side, 6-char alphanumeric
- Session setup page has create room / join by code UI
- Room members shown during active session via `RoomDots` component

## Env Vars Required
```
MONGODB_URI=
ANTHROPIC_API_KEY=
GOOGLE_AI_API_KEY=
ELEVENLABS_API_KEY=
ELEVENLABS_VOICE_ID=          # optional, fallback voice
NEXT_PUBLIC_WORLD_APP_ID=
NEXT_PUBLIC_WLD_ACTION=
NEXT_PUBLIC_WLD_RP_ID=
WLD_RP_SIGNING_KEY=
AUTH0_CLIENT_ID=
AUTH0_CLIENT_SECRET=
AUTH0_ISSUER=                  # https://dev-xxx.us.auth0.com
AUTH_SECRET=                   # 64-char random hex for session cookie
```

## Style
- Warm paper aesthetic: `#f3eee5` background, stone/amber palette
- Font: Inter + system serif italic for headings
- Animations: Framer Motion throughout
- Stick figure agent avatars with big round heads
