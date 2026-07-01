# AI Mock Interview Platform

A full-stack AI-powered mock interview platform where candidates have real, dynamic voice conversations with an AI interviewer.

## Features

- **Dynamic voice interviews** — Groq Whisper (STT) + Sarvam AI (TTS) + Llama 3 (LLM)
- **Four interview types** — Behavioral, Technical, System Design, HR/Culture Fit
- **Adaptive conversation** — AI listens, follows up, probes weak answers, no fixed script
- **JWT authentication** — Email + password signup/login
- **PostgreSQL persistence** — User profiles, session history, feedback reports
- **Dashboard** — View past sessions and reports

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS v4, TypeScript
- **Backend:** Next.js API routes
- **Database:** PostgreSQL
- **Auth:** JWT (httpOnly cookie)
- **AI:** Groq (LLM + Whisper STT), Sarvam AI (TTS)

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

```env
DATABASE_URL=postgresql://user:password@localhost:5432/mock_interview
JWT_SECRET=your-secret-key-min-32-chars
GROQ_API_KEY=your_groq_api_key
SARVAM_API_KEY=your_sarvam_api_key
```

## API Routes

| Route | Description |
|-------|-------------|
| `POST /api/auth/signup` | Create account with profile |
| `POST /api/auth/login` | Sign in, receive JWT |
| `GET /api/auth/me` | Get current user |
| `POST /api/start-interview` | Start voice session |
| `POST /api/process-utterance` | Process candidate audio turn |
| `POST /api/generate-report` | Generate feedback report |
| `POST /api/tts` | Text-to-speech |
| `GET /api/sessions` | List past sessions |
| `GET /api/sessions/save?id=` | Get session details |

## Cost Analysis (Third-Party AI)

| Service | Usage per ~10 min interview | Approx. cost |
|---------|----------------------------|--------------|
| Groq Whisper STT | ~8-12 turns × ~30s audio | ~$0.01-0.03 |
| Groq Llama 3 (turns + report) | ~15K tokens | ~$0.01-0.02 |
| Sarvam TTS | ~2K characters | ~$0.01 |
| **Total per session** | | **~$0.03-0.06** |

Groq offers generous free tiers; Sarvam has a free trial. At scale (1000 interviews/month), expect ~$30-60/month.
