import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import {
  setAuthCookie,
  signToken,
  toPublicUser,
  verifyPassword,
} from "@/lib/auth";

export const runtime = "nodejs";

const BodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = BodySchema.parse(await req.json());
    const db = getPool();

    const result = await db.query(
      "SELECT id, email, password_hash, name, job_role, experience_level, created_at FROM users WHERE email = $1",
      [body.email.toLowerCase()],
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS", message: "Invalid email or password." }, { status: 401 });
    }

    const row = result.rows[0];
    const valid = await verifyPassword(body.password, row.password_hash);
    if (!valid) {
      return NextResponse.json({ error: "INVALID_CREDENTIALS", message: "Invalid email or password." }, { status: 401 });
    }

    const user = toPublicUser(row);
    const token = signToken({ userId: user.id, email: user.email });
    await setAuthCookie(token);

    return NextResponse.json({ user, token });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "VALIDATION", message: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json(
      { error: "LOGIN_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
