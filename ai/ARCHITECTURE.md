# AI Mock Interview Platform — Architecture

```mermaid
flowchart TB
    subgraph Client["Browser"]
        UI["React UI<br/>Voice Interview"]
    end

    subgraph Server["Next.js API"]
        Auth["JWT Auth"]
        API["Interview Routes"]
        DB["PostgreSQL"]
    end

    subgraph AI["Managed AI Services"]
        Groq["Groq<br/>Whisper STT + Llama 3"]
        Sarvam["Sarvam AI<br/>Text-to-Speech"]
    end

    UI --> Auth
    UI -->|Audio + State| API
    API --> DB
    API --> Groq
    API --> Sarvam
```

## Flow

1. User signs up with profile (name, job role, experience level)
2. Chooses interview type (Behavioral, Technical, System Design, HR/Culture)
3. Voice session starts — AI introduces itself and asks opening question
4. Each turn: candidate speaks → Whisper STT → Llama 3 decides next action → Sarvam TTS
5. Session ends → full transcript evaluated → feedback report saved to PostgreSQL
6. Dashboard shows past sessions and reports

## Key Design Decisions

- **No fixed question bank** — every AI response is generated from full conversation context
- **Stateless API turns** — interview state passed client-side, persisted to DB on completion
- **Voice-only UI** — no chat interface during interview; visual status indicators only
- **JWT auth** — simple email/password, no OAuth
