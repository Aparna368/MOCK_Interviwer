import { randomUUID } from "crypto";
import type { InterviewState, InterviewType, UserProfile } from "./types";

function now() {
  return Date.now();
}

export function createSessionState(
  interviewType: InterviewType,
  profile: UserProfile,
  userId?: string,
): InterviewState {
  const sessionId = randomUUID();
  const createdAt = now();
  return {
    sessionId,
    userId,
    interviewType,
    profile,
    createdAt,
    updatedAt: createdAt,
    turnCount: 0,
    followUpCount: 0,
    maxFollowUpsPerTopic: 2,
    transcript: [],
    stage: "opening",
    done: false,
  };
}
