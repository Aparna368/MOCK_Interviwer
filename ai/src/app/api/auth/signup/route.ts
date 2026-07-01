import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import {
  hashPassword,
  setAuthCookie,
  signToken,
  toPublicUser,
} from "@/lib/auth";

export const runtime = "nodejs";

const BodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
  jobRole: z.string().min(1),
  experienceLevel: z.enum(["junior", "mid", "senior", "lead"]),
});

export async function POST(req: Request) {
  try {
    const body = BodySchema.parse(await req.json());
    const db = getPool();

    const existing = await db.query("SELECT id FROM users WHERE email = $1", [body.email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: "EMAIL_EXISTS", message: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(body.password);
    const result = await db.query(
      `INSERT INTO users (email, password_hash, name, job_role, experience_level)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, job_role, experience_level, created_at`,
      [body.email.toLowerCase(), passwordHash, body.name, body.jobRole, body.experienceLevel],
    );

    const user = toPublicUser(result.rows[0]);
    const token = signToken({ userId: user.id, email: user.email });
    await setAuthCookie(token);

    return NextResponse.json({ user, token });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "VALIDATION", message: err.issues[0]?.message ?? "Invalid input" }, { status: 400 });
    }
    return NextResponse.json(
      { error: "SIGNUP_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
