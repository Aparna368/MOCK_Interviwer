import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { getAuthFromRequest } from "@/lib/auth";
import type { EvaluationReport, InterviewType, TranscriptTurn } from "@/lib/types";
import { buildEvaluationPrompt, getInterviewerPersona, getScoreDimensions } from "@/lib/prompts";
import { groqChatJson } from "@/lib/groq";

export const runtime = "nodejs";

const BodySchema = z.object({
  sessionId: z.string().uuid().optional(),
  interviewType: z.enum(["behavioral", "technical", "system_design", "hr_culture"]).optional(),
  transcript: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      text: z.string(),
      at: z.number().optional(),
    }),
  ),
});

export async function POST(req: Request) {
  try {
    const auth = await getAuthFromRequest(req);
    const body = BodySchema.parse(await req.json().catch(() => ({})));
    const transcript = body.transcript as TranscriptTurn[] | undefined;

    if (!transcript || transcript.length < 2) {
      return NextResponse.json(
        { error: "NO_TRANSCRIPT", message: "Not enough transcript to evaluate." },
        { status: 400 },
      );
    }

    let interviewType: InterviewType = body.interviewType ?? "behavioral";

    if (body.sessionId && auth) {
      const db = getPool();
      const session = await db.query(
        "SELECT interview_type FROM interview_sessions WHERE id = $1 AND user_id = $2",
        [body.sessionId, auth.userId],
      );
      if (session.rows.length > 0) {
        interviewType = session.rows[0].interview_type as InterviewType;
      }
    }

    const report = await groqChatJson<EvaluationReport>({
      model: process.env.GROQ_MODEL_EVAL ?? process.env.GROQ_MODEL_INTERVIEW ?? "llama-3.3-70b-versatile",
      temperature: 0.2,
      messages: [
        { role: "system", content: getInterviewerPersona(interviewType) },
        { role: "user", content: buildEvaluationPrompt(interviewType, transcript) },
      ],
    });

    const dimensions = getScoreDimensions(interviewType);
    const normalizedScores: Record<string, number> = {};
    for (const k of dimensions) {
      const v = Number(report.scores?.[k]);
      normalizedScores[k] = Number.isFinite(v) ? Math.max(1, Math.min(10, Math.round(v))) : 5;
    }

    const overall = Number(report.overallScore);
    const finalReport: EvaluationReport = {
      interviewType,
      overallScore: Number.isFinite(overall) ? Math.max(1, Math.min(10, Math.round(overall))) : 5,
      scores: normalizedScores,
      summary: report.summary ?? "Interview completed.",
      strengths: Array.isArray(report.strengths) ? report.strengths : [],
      improvements: Array.isArray(report.improvements) ? report.improvements : [],
      evidence: Array.isArray(report.evidence) ? report.evidence : [],
      followUpSuggestions: Array.isArray(report.followUpSuggestions) ? report.followUpSuggestions : [],
      transcript,
    };

    if (body.sessionId && auth) {
      const db = getPool();
      await db.query(
        `UPDATE interview_sessions
         SET status = 'completed', transcript = $1, report = $2, ended_at = NOW()
         WHERE id = $3 AND user_id = $4`,
        [JSON.stringify(transcript), JSON.stringify(finalReport), body.sessionId, auth.userId],
      );
    }

    return NextResponse.json(finalReport);
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "REPORT_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
