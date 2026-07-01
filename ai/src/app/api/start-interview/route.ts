import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthFromRequest } from "@/lib/auth";
import { getPool } from "@/lib/db";
import { groqChatJson } from "@/lib/groq";
import { buildOpeningPrompt, getInterviewerPersona } from "@/lib/prompts";
import { createSessionState } from "@/lib/sessionStore";
import type { InterviewType, UserProfile } from "@/lib/types";

export const runtime = "nodejs";

const BodySchema = z.object({
  interviewType: z.enum(["behavioral", "technical", "system_design", "hr_culture"]),
});

export async function POST(req: Request) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED", message: "Please sign in to start an interview." }, { status: 401 });
    }

    const body = BodySchema.parse(await req.json());
    const interviewType = body.interviewType as InterviewType;

    const db = getPool();
    const userResult = await db.query(
      "SELECT name, job_role, experience_level FROM users WHERE id = $1",
      [auth.userId],
    );
    if (userResult.rows.length === 0) {
      return NextResponse.json({ error: "USER_NOT_FOUND" }, { status: 404 });
    }

    const row = userResult.rows[0];
    const profile: UserProfile = {
      name: row.name,
      jobRole: row.job_role,
      experienceLevel: row.experience_level,
    };

    const opening = await groqChatJson<{ assistantText: string }>({
      model: process.env.GROQ_MODEL_INTERVIEW ?? "llama-3.3-70b-versatile",
      temperature: 0.5,
      messages: [
        { role: "system", content: getInterviewerPersona(interviewType) },
        { role: "user", content: buildOpeningPrompt({ interviewType, profile }) },
      ],
    });

    const state = createSessionState(interviewType, profile, auth.userId);
    const assistantText = opening.assistantText.trim();

    state.transcript.push({ role: "assistant", text: assistantText, at: Date.now() });
    state.turnCount = 1;
    state.stage = "main";

    await db.query(
      `INSERT INTO interview_sessions (id, user_id, interview_type, status, transcript)
       VALUES ($1, $2, $3, 'in_progress', $4)`,
      [state.sessionId, auth.userId, interviewType, JSON.stringify(state.transcript)],
    );

    return NextResponse.json({ state, assistantText });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "VALIDATION", message: "Invalid interview type" }, { status: 400 });
    }
    return NextResponse.json(
      { error: "START_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
