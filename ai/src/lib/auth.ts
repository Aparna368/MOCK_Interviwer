import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { ExperienceLevel, User } from "./types";

const JWT_COOKIE = "auth_token";
const TOKEN_TTL = "7d";

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("Missing JWT_SECRET environment variable");
  return secret;
}

export type JwtPayload = {
  userId: string;
  email: string;
};

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: JwtPayload) {
  return jwt.sign(payload, jwtSecret(), { expiresIn: TOKEN_TTL });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, jwtSecret()) as JwtPayload;
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string) {
  const store = await cookies();
  store.set(JWT_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAuthCookie() {
  const store = await cookies();
  store.delete(JWT_COOKIE);
}

export async function getAuthFromRequest(req: Request): Promise<JwtPayload | null> {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return verifyToken(authHeader.slice(7));
  }
  const store = await cookies();
  const cookieToken = store.get(JWT_COOKIE)?.value;
  if (cookieToken) return verifyToken(cookieToken);
  return null;
}

export function toPublicUser(row: {
  id: string;
  email: string;
  name: string;
  job_role: string;
  experience_level: string;
  created_at: Date | string;
}): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    jobRole: row.job_role,
    experienceLevel: row.experience_level as ExperienceLevel,
    createdAt: new Date(row.created_at).toISOString(),
  };
}
