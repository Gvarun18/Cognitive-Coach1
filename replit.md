# Synaptica — AI Voice Study Companion

## Overview

Synaptica is a full-stack AI-powered voice study companion with 10 integrated features for students. Features Replit Auth (OIDC login), real-time interruptible voice conversation (Hume-like), OpenAI-powered Socratic/direct chat, cursor trail particle animations, and an immersive dark UI.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Frontend**: React + Vite + Tailwind CSS
- **UI**: shadcn/ui + framer-motion + recharts
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Features

1. **Vocal Emotion Engine** — Detects stress/confidence/confusion/frustration, adapts voice tone
2. **Socratic Study Mode** — Guides through questions, never gives direct answers
3. **Voice Task Manager** — Full task CRUD, daily summaries, overwhelm detection
4. **Intelligent Voice Reminders** — Conversational, urgency-adaptive, auto-chaining
5. **Voice Pomodoro Coach** — Focus sessions with countdown, check-ins, session reports
6. **Daily Voice Briefing** — Morning & evening spoken summaries
7. **Group Study Coordinator** — Team check-ins, workload balancing, briefings
8. **Productivity Scoring** — Daily/weekly charts, streak tracking, insights
9. **Burnout Wellness Guard** — Stress monitoring, intervention messages, recovery suggestions
10. **Multi-Subject Knowledge Hub** — Per-subject confidence scores, weak areas, study strategies

## Structure

```text
artifacts/
├── api-server/          # Express API server (all backend routes)
│   └── src/routes/      # tasks, reminders, pomodoro, subjects, chat, productivity, wellness, team, briefings
├── synaptica/           # React + Vite frontend
│   └── src/
│       ├── pages/       # Dashboard, Chat, Tasks, Reminders, Pomodoro, Subjects, Team, Productivity, Wellness, Briefings
│       ├── hooks/       # use-voice.ts (Web Speech API)
│       └── components/  # Layout, UI components
lib/
├── api-spec/            # OpenAPI 3.1 spec + Orval codegen config
├── api-client-react/    # Generated React Query hooks
├── api-zod/             # Generated Zod schemas
└── db/
    └── src/schema/      # tasks, reminders, pomodoro, subjects, chat, wellness, team
```

## Voice Features

- Web Speech API (SpeechRecognition) for voice input
- SpeechSynthesis for all spoken output (briefings, summaries, reminders)
- Emotion-adaptive voice tones: calm_slow | energetic_fast | simplified_reassuring | empathetic

## Running Dev

- Frontend: `pnpm --filter @workspace/synaptica run dev`
- Backend: `pnpm --filter @workspace/api-server run dev`
- Codegen: `pnpm --filter @workspace/api-spec run codegen`
- DB push: `pnpm --filter @workspace/db run push`
