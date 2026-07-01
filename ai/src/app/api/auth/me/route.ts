import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { clearAuthCookie, getAuthFromRequest, toPublicUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    const auth = await getAuthFromRequest(req);
    if (!auth) {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const db = getPool();
    const result = await db.query(
      "SELECT id, email, name, job_role, experience_level, created_at FROM users WHERE id = $1",
      [auth.userId],
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    return NextResponse.json({ user: toPublicUser(result.rows[0]) });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "ME_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  await clearAuthCookie();
  return NextResponse.json({ ok: true });
}
