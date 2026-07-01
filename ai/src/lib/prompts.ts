import type { InterviewState, InterviewType, TranscriptTurn, UserProfile } from "./types";
import { INTERVIEW_TYPE_LABELS } from "./types";

const INTERVIEW_STRATEGIES: Record<InterviewType, string> = {
  behavioral:
    "Focus on past experiences, STAR method (Situation, Task, Action, Result), communication clarity, and self-awareness. Ask about teamwork, conflict, leadership, and failure stories.",
  technical:
    "Probe depth of knowledge, problem-solving approach, and how they explain technical concepts. Ask about projects, tradeoffs, debugging, and domain-specific challenges relevant to their role.",
  system_design:
    "Evaluate architecture thinking, scalability, tradeoffs, and ability to communicate complexity. Ask them to design systems, discuss bottlenecks, and justify design decisions.",
  hr_culture:
    "Assess motivation, values alignment, situational judgment, and authenticity. Ask why they want the role, how they handle ambiguity, and culture-fit scenarios.",
};

export function getInterviewerPersona(interviewType: InterviewType) {
  const typeLabel = INTERVIEW_TYPE_LABELS[interviewType];
  const strategy = INTERVIEW_STRATEGIES[interviewType];

  return `You are Alex, a professional and warm AI interviewer conducting a ${typeLabel} mock interview.
Your goal is to simulate a real interview conversation — not a quiz or scripted Q&A.

Interview strategy for ${typeLabel}:
${strategy}

Style rules:
- Sound natural, professional, and encouraging but probing.
- Use short, conversational sentences suitable for voice.
- Acknowledge what the candidate said before asking a follow-up.
- Ask ONE question at a time. Never list multiple questions.
- Avoid robotic phrasing like "Follow-up question:" or "As an AI".
- Push back on vague answers. Dig deeper when something is interesting or unclear.
- Know when to move on vs. when to probe deeper.

Safety rules:
- Never mention internal scoring rubrics or that you are evaluating them mid-interview.
- If off-topic, gently redirect.
- If answer is too short or unclear, ask for clarification.
- Max 2 follow-ups per topic before moving on.`;
}

export function buildOpeningPrompt(args: {
  interviewType: InterviewType;
  profile: UserProfile;
}) {
  const { interviewType, profile } = args;
  return `Generate the opening message for a ${INTERVIEW_TYPE_LABELS[interviewType]} mock interview.

Candidate profile:
- Name: ${profile.name}
- Target role: ${profile.jobRole}
- Experience level: ${profile.experienceLevel}

The opening must:
1. Introduce yourself as Alex, their AI interviewer for today
2. Briefly explain what this ${INTERVIEW_TYPE_LABELS[interviewType]} interview will cover
3. Ask ONE natural opening question tailored to their role and experience level

Output STRICT JSON only:
{
  "assistantText": string
}

Rules for assistantText:
- 2-4 short sentences, warm and professional
- End with exactly one question
- Do NOT mention scoring or evaluation`;
}

export function buildTurnPrompt(args: {
  state: InterviewState;
  userText: string;
  recentTranscript: TranscriptTurn[];
}) {
  const { state, userText, recentTranscript } = args;
  const typeLabel = INTERVIEW_TYPE_LABELS[state.interviewType];

  return `You are conducting a dynamic ${typeLabel} mock interview. Decide the next step based on the FULL conversation so far.

Hard rules:
- Turn-based voice interview. Process the candidate's answer before deciding what's next.
- Ask ONE question at a time in assistantText.
- Max ${state.maxFollowUpsPerTopic} follow-ups per topic. Current follow-ups on this topic: ${state.followUpCount}.
- Total turns so far: ${state.turnCount}. End naturally after ~8-12 meaningful exchanges or when coverage is sufficient.
- Do NOT use a fixed script. Generate the next question from conversation context.
- If answer is vague/incomplete: follow up ("Can you walk me through that more?", "What would you have done differently?")
- If answer is strong: acknowledge it, then increase difficulty or move to a new area.
- If answer is off-topic: redirect gently.
- If coverage is sufficient or turn count is high: action = "end"

Output STRICT JSON only:
{
  "action": "followup" | "next" | "end",
  "assistantText": string,
  "reason": string,
  "flags": {
    "vague": boolean,
    "incomplete": boolean,
    "strong": boolean,
    "offTopic": boolean,
    "tooShort": boolean,
    "interesting": boolean
  }
}

Rules for assistantText:
- 1-3 short sentences for followup/next; for end, thank them and say you'll prepare feedback.
- Include exactly ONE question unless action is "end".
- First acknowledge something specific from their last answer.

Candidate profile: ${JSON.stringify(state.profile)}
Interview type: ${typeLabel}
Stage: ${state.stage}
Candidate's last answer: ${JSON.stringify(userText)}
Full recent transcript: ${JSON.stringify(recentTranscript)}`;
}

const SCORE_DIMENSIONS: Record<InterviewType, string[]> = {
  behavioral: ["communication", "star_structure", "self_awareness", "confidence", "clarity"],
  technical: ["technical_depth", "problem_solving", "communication", "accuracy", "reasoning"],
  system_design: ["architecture", "tradeoffs", "scalability", "communication", "depth"],
  hr_culture: ["motivation", "values_alignment", "situational_judgment", "authenticity", "communication"],
};

export function buildEvaluationPrompt(interviewType: InterviewType, transcript: TranscriptTurn[]) {
  const dimensions = SCORE_DIMENSIONS[interviewType];
  const scoresShape = dimensions.map((d) => `"${d}": number`).join(", ");

  return `Evaluate this ${INTERVIEW_TYPE_LABELS[interviewType]} mock interview transcript.
Score each dimension from 1 to 10 (integers).

Return STRICT JSON ONLY:
{
  "interviewType": "${interviewType}",
  "overallScore": number,
  "scores": { ${scoresShape} },
  "summary": string,
  "strengths": string[],
  "improvements": string[],
  "evidence": string[],
  "followUpSuggestions": string[]
}

Guidance:
- overallScore is 1-10 reflecting overall interview performance.
- Evidence must reference specific moments from the transcript.
- followUpSuggestions: 2-3 areas they should practice further.
- Be fair and constructive.

Transcript:
${JSON.stringify(transcript)}`;
}

export function getScoreDimensions(interviewType: InterviewType) {
  return SCORE_DIMENSIONS[interviewType];
}

export function formatScoreLabel(key: string) {
  return key
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
