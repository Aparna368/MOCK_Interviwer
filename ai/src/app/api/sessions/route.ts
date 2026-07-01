import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { getAuthFromRequest } from "@/lib/auth";
import type { InterviewType, SessionSummary } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const db = getPool();
    const result = await db.query(
      `SELECT id, interview_type, status, created_at, ended_at, report
       FROM interview_sessions
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [auth.userId],
    );

    const sessions: SessionSummary[] = result.rows.map((row) => ({
      id: row.id,
      interviewType: row.interview_type as InterviewType,
      status: row.status,
      createdAt: new Date(row.created_at).toISOString(),
      endedAt: row.ended_at ? new Date(row.ended_at).toISOString() : null,
      overallScore: row.report?.overallScore ?? null,
    }));

    return NextResponse.json({ sessions });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "SESSIONS_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
