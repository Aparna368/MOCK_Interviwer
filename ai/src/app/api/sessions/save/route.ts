import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { getAuthFromRequest } from "@/lib/auth";
import type { EvaluationReport, InterviewType, TranscriptTurn } from "@/lib/types";

export const runtime = "nodejs";

const BodySchema = z.object({
  sessionId: z.string().uuid(),
  interviewType: z.enum(["behavioral", "technical", "system_design", "hr_culture"]),
  transcript: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      text: z.string(),
      at: z.number().optional(),
    }),
  ),
  report: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const body = BodySchema.parse(await req.json());
    const db = getPool();

    const result = await db.query(
      `INSERT INTO interview_sessions (id, user_id, interview_type, status, transcript, report, ended_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (id) DO UPDATE SET
         status = EXCLUDED.status,
         transcript = EXCLUDED.transcript,
         report = EXCLUDED.report,
         ended_at = EXCLUDED.ended_at
       RETURNING id`,
      [
        body.sessionId,
        auth.userId,
        body.interviewType,
        body.report ? "completed" : "in_progress",
        JSON.stringify(body.transcript),
        body.report ? JSON.stringify(body.report) : null,
      ],
    );

    return NextResponse.json({ id: result.rows[0].id });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "VALIDATION", message: "Invalid session data" }, { status: 400 });
    }
    return NextResponse.json(
      { error: "SAVE_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}

export async function GET(req: Request) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("id");
    if (!sessionId) {
      return NextResponse.json({ error: "MISSING_ID" }, { status: 400 });
    }

    const db = getPool();
    const result = await db.query(
      `SELECT id, interview_type, status, transcript, report, created_at, ended_at
       FROM interview_sessions
       WHERE id = $1 AND user_id = $2`,
      [sessionId, auth.userId],
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const row = result.rows[0];
    return NextResponse.json({
      id: row.id,
      interviewType: row.interview_type as InterviewType,
      status: row.status,
      transcript: row.transcript as TranscriptTurn[],
      report: row.report as EvaluationReport | null,
      createdAt: new Date(row.created_at).toISOString(),
      endedAt: row.ended_at ? new Date(row.ended_at).toISOString() : null,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "FETCH_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
