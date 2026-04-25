# TwinMind Live Suggestions

> Real-time AI meeting copilot — listens to your mic, transcribes in 30-second chunks, and continuously surfaces **3 context-aware suggestions** as you talk. Click any suggestion for a detailed streamed answer.

**Live Demo → [twinmind-cyan.vercel.app](https://twinmind-cyan.vercel.app)**

---

## Setup

```bash
git clone https://github.com/jassunalla/twinmind-live-suggestions
cd twinmind-live-suggestions
npm install
npm run dev
```

Open **http://localhost:3000**, click **⚙️ Settings**, paste your [Groq API key](https://console.groq.com), then hit **🎤 Start** and talk.

Your API key lives only in `localStorage` — it never touches any server except Groq's own API.

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 14 App Router | Assignment spec; clean `"use client"` boundary for browser-only audio APIs |
| Styling | Tailwind CSS | Fast iteration, no runtime cost, matches the 3-column prototype layout |
| State | Zustand | Minimal boilerplate for a flat session store; no context hell |
| Transcription | Groq Whisper (`whisper-large-v3`) | Mandatory per spec; ~500 tok/s throughput = sub-second transcripts |
| Suggestions + Chat | Groq GPT-OSS 120B (`openai/gpt-oss-120b`) | Mandatory per spec |
| Deployment | Vercel | Zero-config Next.js deploys |

No database. No auth. No unnecessary dependencies — this is a single-page app with direct API calls.

---

## Architecture

```
src/
  app/
    page.jsx              ← root: wires all hooks, owns recording lifecycle
    layout.jsx / globals.css
  components/
    Header.jsx            ← title bar, Settings + Export buttons
    TranscriptPanel.jsx   ← left col: mic control, scrollable chunk list
    SuggestionsPanel.jsx  ← center col: batches newest-first, skeleton states
    SuggestionCard.jsx    ← type badge + title + description, click → chat
    ChatPanel.jsx         ← right col: streamed messages, text input
    ChatMessage.jsx       ← lightweight markdown renderer (bold, bullets, headings)
    SettingsModal.jsx     ← API key, all 3 prompts (editable), tuning knobs
  hooks/
    useAudioRecorder.js   ← MediaRecorder 30s seamless cycle
    useTranscription.js   ← Whisper API call per blob
    useSuggestions.js     ← context builder + GPT-OSS 120B + JSON parse
    useChat.js            ← streaming chat for both suggestion clicks and direct input
  lib/
    groq.js               ← fetch wrappers: transcribeAudio, generateSuggestions, streamChat*
    prompts.js            ← ★ all prompts + buildSuggestionContext + fillPrompt
    utils.js              ← formatTime, relativeTime, uid, joinChunks
  store/
    sessionStore.js       ← Zustand: transcript chunks, suggestion batches, chat messages, settings
```

---

## Prompt Strategy

This is the core of the assignment. Read `src/lib/prompts.js` — all three prompts live there with inline rationale.

### Suggestion Prompt — the hard problem

**The goal:** surface what a sharp, experienced participant would notice — not what a keyword-matcher would parrot back.

**The failure mode we engineered against:** models default to pattern-matching the last sentence. _"They mentioned a deadline → suggest asking about the deadline."_ That's useless — the user already heard it.

**What we do instead:**

The prompt forces a silent chain-of-thought before producing output. The model is instructed to reason through four dimensions internally (not in the output):

1. **What is actually happening** — not words, but the real goal of the scene (negotiation? debugging? sales pitch? status update?)
2. **What's been said vs. what's been left out** — unchallenged assumptions, missing owners/deadlines/numbers, things someone almost said and pivoted away from
3. **Where this is heading** — what decision or mistake is ~60 seconds away?
4. **The high-leverage move** — of everything surfaceable, what would most change the trajectory if acted on right now?

The prompt also includes explicit BAD vs. GOOD examples:

> **BAD:** "The $4.5B market size was mentioned — fact-check it."
> **GOOD:** "The $4.5B TAM cited is from a 2022 Gartner report; 2024 estimates put it at $6.8B. Correcting this upward strengthens their case — mention it before the CFO pushes back on growth assumptions."

Each suggestion must pass a quality test: _"Would a seasoned operator reading this think 'oh, that's sharp' — or roll their eyes because it's restating what was just said?"_

**Suggestion types** (6, pick 3 different ones per batch):
- `QUESTION_TO_ASK` — exposes a hidden assumption, not "ask for more detail"
- `TALKING_POINT` — an insight or angle to introduce that shifts the conversation
- `ANSWER` — the actual answer to a question posed, not a meta-comment about it
- `FACT_CHECK` — corrects or contextualizes a claim with the updated data
- `CLARIFICATION` — only if misunderstanding a term is actively distorting the conversation
- `ACTION_ITEM` — a concrete next step with an owner, before the moment passes

**Enforced constraints:**
- Exactly 3 per batch, always 3 different types
- Each title (5–12 words) must be useful standalone — don't make the user click
- Each description must contain at least one specific name/number/term from the transcript, OR an inference not stated in the transcript, OR a concrete next action
- Hard ban on paraphrasing the last sentence as a suggestion ("the cardinal sin")
- JSON mode (`response_format: json_object`) for guaranteed parseable output

### Context Window Strategy

Recency drives relevance. Long transcripts don't all matter equally.

```
if total chunks ≤ N:
    send full transcript

else:
    EARLIER IN THE CONVERSATION (summary):
    [older chunks concatenated as a block]

    MOST RECENT (focus suggestions on this):
    [last N chunks, each labeled with timestamp]
```

Default N = 5 chunks (~2.5 min). The label `MOST RECENT (focus suggestions on this)` is load-bearing — it tells the model which part to anchor suggestions to while still having full-arc awareness.

N is user-editable in Settings.

### Detail Prompt (suggestion click)

Uses the **full transcript**, not just recent chunks — the user explicitly asked for depth, so we don't sacrifice context. The clicked suggestion's `detailed_prompt` field is a purpose-built task instruction written at suggestion-generation time, so the follow-up call is specific rather than generic. Output is structured (headings, bullets) and constrained to ~300 words — the user is in a live meeting.

### Chat Prompt (direct questions)

Full transcript + last 8 chat turns for continuity. Concise, bullet-oriented. Optimized for someone who needs an answer in 15 seconds while mid-conversation.

All three prompts are fully editable in the Settings modal — evaluators can tune them without touching code.

---

## Tradeoffs

**30s chunks vs. shorter**
Whisper needs phonetic and semantic continuity to produce coherent output. 10–15s chunks feel snappier but produce fragmented transcripts and waste API calls on partial sentences. 30s is the sweet spot. The 🔄 button lets you flush early if you want faster feedback.

**Context window: 5 recent chunks**
Big enough for topical continuity (~2.5 min), small enough to keep suggestions sharply focused on the current moment. Too many chunks → generic suggestions about the whole conversation. Too few → model loses the thread. Tunable in Settings.

**JSON mode for suggestions**
Trades a tiny amount of model creativity for guaranteed parse reliability. Worth it — malformed JSON breaks the main feature. Chat uses streaming instead (no JSON) because token-by-token rendering matters there.

**Streaming for chat, not suggestions**
Suggestions require a complete, valid JSON object before any card can render. Chat benefits from fast time-to-first-token (user sees the response start in <1s). Different output shapes → different delivery strategies.

**No persistence**
Transcript, suggestions, and chat are session-only (in-memory Zustand). The API key is the only thing persisted (localStorage). This matches the spec and keeps the app simple and privacy-preserving.

**Previous-chunk prompt injection into Whisper**
Each Whisper call passes the last transcript chunk as the `prompt` parameter. This dramatically improves continuity — Whisper uses it as stylistic/vocabulary context, reducing speaker-switch confusion and proper noun errors across chunk boundaries.

**Auto-refresh vs. manual**
Suggestions refresh automatically after every new transcript chunk. The 🔄 button flushes the current in-flight audio immediately (instead of waiting for the 30s boundary), useful for manual control mid-sentence.

---

## Running Locally

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # production build check
```

No environment variables needed — API key is entered at runtime in the UI.
