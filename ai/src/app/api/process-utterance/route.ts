import { NextResponse } from "next/server";
import { buildTurnPrompt, getInterviewerPersona } from "@/lib/prompts";
import { groqChatJson, groqTranscribe } from "@/lib/groq";
import type { InterviewState } from "@/lib/types";

export const runtime = "nodejs";

type TurnJson = {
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

function looksLikeSilenceOrJunk(text: string) {
  const t = text.trim();
  if (!t) return true;
  if (t.length < 5) return true;
  const normalized = t.toLowerCase();
  if (["um", "uh", "hmm", "mm", "…", "..."].includes(normalized)) return true;
  return false;
}

export async function POST(req: Request) {
  try {
    const t0 = Date.now();
    const form = await req.formData();
    const audioFile = form.get("audio");
    const stateStr = form.get("state");

    if (!stateStr || typeof stateStr !== "string") {
      return NextResponse.json(
        { error: "NO_STATE", message: "Client did not provide state payload." },
        { status: 400 },
      );
    }

    const state: InterviewState = JSON.parse(stateStr);

    if (!(audioFile instanceof File)) {
      return NextResponse.json(
        { error: "NO_AUDIO", message: "No audio uploaded." },
        { status: 400 },
      );
    }

    const sttStart = Date.now();
    const userText = await groqTranscribe({ file: audioFile, language: "en" });
    const sttMs = Date.now() - sttStart;

    if (looksLikeSilenceOrJunk(userText)) {
      return NextResponse.json({
        ok: true,
        action: "retry",
        transcriptedText: userText,
        message: "I didn't quite catch that — could you try again? Take your time and speak a bit closer to the mic.",
        timings: { sttMs, llmMs: 0, totalMs: Date.now() - t0 },
        state,
      });
    }

    state.transcript.push({ role: "user", text: userText, at: Date.now() });
    state.turnCount += 1;

    const recentTranscript = state.transcript.slice(-20);

    const llmStart = Date.now();
    const turn = await groqChatJson<TurnJson>({
      model: process.env.GROQ_MODEL_INTERVIEW ?? "llama-3.3-70b-versatile",
      temperature: 0.4,
      messages: [
        { role: "system", content: getInterviewerPersona(state.interviewType) },
        {
          role: "user",
          content: buildTurnPrompt({ state, userText, recentTranscript }),
        },
      ],
    });
    const llmMs = Date.now() - llmStart;

    let action: TurnJson["action"] = turn.action;
    let assistantText = (turn.assistantText ?? "").trim();

    if (state.followUpCount >= state.maxFollowUpsPerTopic && action === "followup") {
      action = "next";
    }

    if (action === "followup") {
      state.followUpCount += 1;
    }

    if (action === "next") {
      state.followUpCount = 0;
      if (state.turnCount >= 12) {
        action = "end";
      }
    }

    if (action === "end" || state.turnCount >= 14) {
      action = "end";
      assistantText =
        assistantText ||
        "That was really helpful — thank you for your thoughtful answers. I'll put together your feedback report now.";
      state.done = true;
      state.stage = "closing";
    }

    if (!assistantText) {
      assistantText =
        action === "end"
          ? "Thanks — I appreciate your time. I'll review everything and generate your feedback now."
          : "Got it — thank you. Could you tell me a bit more about that?";
    }

    state.transcript.push({ role: "assistant", text: assistantText, at: Date.now() });
    state.updatedAt = Date.now();

    if (state.userId) {
      import("@/lib/db").then(({ getPool }) => {
        getPool()
          .query("UPDATE interview_sessions SET transcript = $1 WHERE id = $2", [
            JSON.stringify(state.transcript),
            state.sessionId,
          ])
          .catch(() => {});
      });
    }

    return NextResponse.json({
      ok: true,
      transcriptedText: userText,
      assistantText,
      decision: { action, reason: turn.reason, flags: turn.flags },
      state,
      timings: { sttMs, llmMs, totalMs: Date.now() - t0 },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "UTTERANCE_FAILED", message: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
