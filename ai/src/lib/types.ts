export type InterviewType = "behavioral" | "technical" | "system_design" | "hr_culture";

export type ExperienceLevel = "junior" | "mid" | "senior" | "lead";

export type TranscriptTurn =
  | { role: "assistant"; text: string; at: number }
  | { role: "user"; text: string; at: number };

export type UserProfile = {
  name: string;
  jobRole: string;
  experienceLevel: ExperienceLevel;
};

export type InterviewState = {
  sessionId: string;
  userId?: string;
  interviewType: InterviewType;
  profile: UserProfile;
  createdAt: number;
  updatedAt: number;
  turnCount: number;
  followUpCount: number;
  maxFollowUpsPerTopic: number;
  transcript: TranscriptTurn[];
  stage: "opening" | "main" | "closing";
  done: boolean;
};

export type InterviewStepResult =
  | {
      action: "retry";
      assistantText: string;
      reason: string;
    }
  | {
      action: "followup" | "next" | "end";
      assistantText: string;
      reason: string;
      flags: {
        vague: boolean;
        incomplete: boolean;
        strong: boolean;
        offTopic: boolean;
        tooShort: boolean;
        interesting: boolean;
      };
    };

export type EvaluationReport = {
  interviewType: InterviewType;
  overallScore: number;
  scores: Record<string, number>;
  summary: string;
  strengths: string[];
  improvements: string[];
  evidence: string[];
  followUpSuggestions: string[];
  transcript?: TranscriptTurn[];
};

export type User = {
  id: string;
  email: string;
  name: string;
  jobRole: string;
  experienceLevel: ExperienceLevel;
  createdAt: string;
};

export type SessionSummary = {
  id: string;
  interviewType: InterviewType;
  status: "in_progress" | "completed";
  createdAt: string;
  endedAt: string | null;
  overallScore: number | null;
};

export const INTERVIEW_TYPE_LABELS: Record<InterviewType, string> = {
  behavioral: "Behavioral",
  technical: "Technical",
  system_design: "System Design",
  hr_culture: "HR / Culture Fit",
};

export const INTERVIEW_TYPE_DESCRIPTIONS: Record<InterviewType, string> = {
  behavioral: "Communication, STAR structure, self-awareness",
  technical: "Depth of knowledge, problem-solving approach",
  system_design: "Architecture thinking, tradeoffs, communicating complexity",
  hr_culture: "Motivation, values, situational judgment",
};
