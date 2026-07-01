"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { TurnRecorder, type TurnRecorderHandle } from "@/components/TurnRecorder";
import { VoiceVisualizer } from "@/components/VoiceVisualizer";
import {
  INTERVIEW_TYPE_DESCRIPTIONS,
  INTERVIEW_TYPE_LABELS,
  type InterviewType,
} from "@/lib/types";

let currentAudio: HTMLAudioElement | null = null;
let currentAudioUrl: string | null = null;

function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl);
    currentAudioUrl = null;
  }
}

async function speakTurnBased(text: string, handlers?: { onStart?: () => void; onEnd?: () => void }) {
  stopSpeaking();
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error("TTS fetch failed");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    currentAudioUrl = url;
    const audio = new Audio(url);
    currentAudio = audio;
    if (handlers?.onStart) audio.onplay = handlers.onStart;
    if (handlers?.onEnd) {
      audio.onended = () => {
        if (currentAudioUrl === url) {
          URL.revokeObjectURL(url);
          currentAudioUrl = null;
        }
        handlers.onEnd?.();
      };
    }
    audio.onerror = () => {
      if (currentAudioUrl === url) {
        URL.revokeObjectURL(url);
        currentAudioUrl = null;
      }
      handlers?.onEnd?.();
    };
    await audio.play();
  } catch {
    handlers?.onEnd?.();
  }
}

const INTERVIEW_TYPES: InterviewType[] = ["behavioral", "technical", "system_design", "hr_culture"];

export default function InterviewPage() {
  const [interviewType, setInterviewType] = useState<InterviewType | null>(null);
  const [hasStarted, setHasStarted] = useState(false);
  const [status, setStatus] = useState<
    "selecting" | "booting" | "speaking" | "listening" | "thinking" | "ending" | "error"
  >("selecting");
  const [error, setError] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState("Ready to begin");
  const [turnCount, setTurnCount] = useState(0);
  const recorderRef = useRef<TurnRecorderHandle | null>(null);
  const loopAbortRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      loopAbortRef.current?.abort();
      recorderRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!hasStarted || !interviewType) return;

    async function boot() {
      setError(null);
      setStatus("booting");
      setStatusLabel("Connecting to your AI interviewer...");
      try {
        const res = await fetch("/api/start-interview", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ interviewType }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? "Failed to start interview.");

        let localState = data.state;
        sessionIdRef.current = localState.sessionId;
        sessionStorage.setItem("interview_state", JSON.stringify(localState));

        const abort = new AbortController();
        loopAbortRef.current = abort;

        const run = async () => {
          await new Promise<void>((resolve) => {
            setStatus("speaking");
            setStatusLabel("AI interviewer is speaking...");
            speakTurnBased(data.assistantText, { onEnd: () => resolve() });
          });

          const waitStart = Date.now();
          while (!abort.signal.aborted && !recorderRef.current) {
            if (Date.now() - waitStart > 4000) throw new Error("Recorder not ready. Please refresh.");
            await new Promise((r) => setTimeout(r, 50));
          }

          while (!abort.signal.aborted) {
            setStatus("listening");
            setStatusLabel("Your turn — speak your answer");
            let userBlob: Blob;
            try {
              const rec = recorderRef.current;
              if (!rec) throw new Error("Recorder not ready");
              userBlob = await rec.startTurn();
            } catch (e) {
              if (abort.signal.aborted) return;
              if (e instanceof Error && e.message === "TURN_TOO_SHORT") {
                await new Promise<void>((resolve) => {
                  setStatus("speaking");
                  setStatusLabel("Didn't catch that — try again");
                  speakTurnBased("I couldn't hear anything — could you try again?", { onEnd: () => resolve() });
                });
                continue;
              }
              setError(e instanceof Error ? e.message : "Microphone error");
              setStatus("error");
              return;
            }

            setStatus("thinking");
            setStatusLabel("Processing your response...");
            const fd = new FormData();
            fd.append("audio", userBlob, "turn.webm");
            fd.append("state", JSON.stringify(localState));

            const utterRes = await fetch("/api/process-utterance", { method: "POST", body: fd });
            const utter = await utterRes.json();
            if (!utterRes.ok) throw new Error(utter?.message ?? "Failed to process utterance.");

            localState = utter.state;
            setTurnCount(localState.turnCount);
            sessionStorage.setItem("interview_state", JSON.stringify(localState));

            if (utter.action === "retry") {
              await new Promise<void>((resolve) => {
                setStatus("speaking");
                speakTurnBased(utter.message, { onEnd: () => resolve() });
              });
              continue;
            }

            const assistantText: string = utter.assistantText;
            const decision = utter.decision;

            await new Promise<void>((resolve) => {
              setStatus("speaking");
              setStatusLabel("AI interviewer is responding...");
              speakTurnBased(assistantText, { onEnd: () => resolve() });
            });

            if (decision.action === "end" || localState.done) {
              setStatus("ending");
              setStatusLabel("Generating your feedback report...");
              sessionStorage.setItem("interview_state", JSON.stringify(localState));
              setTimeout(() => {
                window.location.href = `/results?id=${localState.sessionId}`;
              }, 800);
              return;
            }
          }
        };

        run().catch((e) => {
          setError(e instanceof Error ? e.message : "Interview failed.");
          setStatus("error");
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to start.");
        setStatus("error");
      }
    }

    boot();
  }, [hasStarted, interviewType]);

  async function endEarly() {
    loopAbortRef.current?.abort();
    recorderRef.current?.stop();
    stopSpeaking();
    const saved = sessionStorage.getItem("interview_state");
    const state = saved ? JSON.parse(saved) : null;
    const id = sessionIdRef.current ?? state?.sessionId;
    if (state && id) {
      state.done = true;
      await fetch("/api/sessions/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId: id,
          interviewType: state.interviewType,
          transcript: state.transcript,
        }),
      }).catch(() => {});
      window.location.href = `/results?id=${id}`;
    } else {
      window.location.href = "/dashboard";
    }
  }

  if (!hasStarted) {
    return (
      <div className="min-h-screen bg-brand-bg flex flex-col font-sans">
        <header className="border-b border-zinc-100 bg-white/80 backdrop-blur-md px-6 py-4">
          <Link href="/dashboard" className="text-sm font-semibold text-zinc-500 hover:text-primary">
            ← Back to dashboard
          </Link>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-lg rounded-[2rem] border border-white/60 bg-white/80 backdrop-blur-xl p-8 shadow-2xl shadow-primary/5">
            <h2 className="text-3xl font-black text-zinc-900 tracking-tight">Choose interview type</h2>
            <p className="mt-2 text-zinc-600 mb-8">The AI interviewer adapts its persona and questions based on your selection.</p>
            <div className="space-y-3">
              {INTERVIEW_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setInterviewType(type)}
                  className={`flex w-full flex-col items-start rounded-2xl border-2 p-5 text-left transition-all ${
                    interviewType === type
                      ? "border-primary bg-primary/5 shadow-sm"
                      : "border-zinc-100 bg-white hover:border-zinc-200"
                  }`}
                >
                  <span className="font-bold text-lg text-zinc-900">{INTERVIEW_TYPE_LABELS[type]}</span>
                  <span className="mt-1 text-sm text-zinc-500">{INTERVIEW_TYPE_DESCRIPTIONS[type]}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => setHasStarted(true)}
              disabled={!interviewType}
              className="mt-8 w-full rounded-2xl bg-primary px-4 py-4 text-lg font-bold text-white shadow-xl shadow-primary/20 hover:bg-primary-hover transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Start voice interview
            </button>
          </div>
        </main>
      </div>
    );
  }

  const visualStatus =
    status === "speaking"
      ? "speaking"
      : status === "listening"
        ? "listening"
        : status === "thinking" || status === "booting" || status === "ending"
          ? "thinking"
          : "idle";

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col font-sans">
      <header className="border-b border-zinc-200/60 bg-white/80 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">Voice Interview</p>
          <p className="font-bold text-zinc-900">
            {interviewType ? INTERVIEW_TYPE_LABELS[interviewType] : "Mock Interview"}
          </p>
        </div>
        <button
          onClick={endEarly}
          disabled={status === "ending"}
          className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-50 transition-colors disabled:opacity-50"
        >
          End session
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <VoiceVisualizer status={visualStatus} />
        <p className="mt-8 text-lg font-semibold text-zinc-700 text-center max-w-md">{statusLabel}</p>
        {turnCount > 0 && (
          <p className="mt-2 text-sm text-zinc-400">Exchange {turnCount}</p>
        )}
        {error && (
          <p className="mt-6 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 max-w-md text-center">
            {error}
          </p>
        )}
      </main>

      <div className="fixed bottom-0 opacity-0 pointer-events-none h-0 w-0 overflow-hidden">
        <TurnRecorder ref={recorderRef} disabled={status === "booting" || status === "ending"} />
      </div>
    </div>
  );
}
