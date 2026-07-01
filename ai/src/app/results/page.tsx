"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatScoreLabel } from "@/lib/prompts";
import type { EvaluationReport } from "@/lib/types";
import { INTERVIEW_TYPE_LABELS } from "@/lib/types";

function ScoreBar({ label, value }: { label: string; value: number }) {
  const pct = Math.round((Math.max(1, Math.min(10, value)) / 10) * 100);
  return (
    <div>
      <div className="flex items-end justify-between mb-2">
        <span className="text-sm font-bold text-zinc-800">{label}</span>
        <span className="text-sm font-black text-zinc-900">
          {value} <span className="text-zinc-400 font-medium text-xs">/10</span>
        </span>
      </div>
      <div className="h-3 w-full rounded-full bg-zinc-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-1000"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("id");
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setError(null);
      try {
        if (sessionId) {
          const sessionRes = await fetch(`/api/sessions/save?id=${sessionId}`);
          if (sessionRes.ok) {
            const session = await sessionRes.json();
            if (session.report) {
              setReport(session.report);
              return;
            }
            if (session.transcript?.length >= 2) {
              const res = await fetch("/api/generate-report", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  sessionId,
                  interviewType: session.interviewType,
                  transcript: session.transcript,
                }),
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.message ?? "Failed to generate report.");
              setReport(data);
              return;
            }
          }
        }

        const savedStateStr = sessionStorage.getItem("interview_state");
        if (!savedStateStr) throw new Error("No interview data found.");
        const state = JSON.parse(savedStateStr);

        const res = await fetch("/api/generate-report", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            sessionId: state.sessionId,
            interviewType: state.interviewType,
            transcript: state.transcript,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message ?? "Failed to generate report.");
        setReport(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to load report.");
      }
    }
    load();
  }, [sessionId]);

  if (error) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-6">
        <div className="max-w-md rounded-3xl bg-white p-8 shadow-xl text-center border border-zinc-100">
          <h1 className="text-2xl font-black text-zinc-900">Something went wrong</h1>
          <p className="mt-3 text-zinc-600">{error}</p>
          <Link href="/dashboard" className="mt-6 inline-block rounded-xl bg-zinc-900 px-6 py-3 text-sm font-bold text-white">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
          <p className="mt-4 text-sm font-semibold text-zinc-500">Analyzing your interview...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg font-sans pb-16">
      <div className="bg-white border-b border-zinc-200/60 pb-8 pt-8 px-6">
        <div className="mx-auto max-w-5xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary mb-3">
              {INTERVIEW_TYPE_LABELS[report.interviewType]}
            </span>
            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900">Feedback Report</h1>
            <p className="mt-2 text-zinc-500">Overall score: {report.overallScore}/10</p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/interview"
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-hover transition-colors"
            >
              New interview
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-bold text-zinc-700 hover:bg-zinc-50 transition-colors"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 pt-10">
        <div className="rounded-2xl bg-white border border-zinc-100 p-6 shadow-sm mb-8">
          <h2 className="text-sm font-bold uppercase tracking-wide text-zinc-400 mb-2">Summary</h2>
          <p className="text-zinc-700 leading-relaxed">{report.summary}</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-1 rounded-3xl border border-zinc-100 bg-white p-8 shadow-xl shadow-primary/5">
            <h2 className="text-xl font-bold text-zinc-900 mb-6">Scores</h2>
            <div className="space-y-5">
              {Object.entries(report.scores).map(([key, value]) => (
                <ScoreBar key={key} label={formatScoreLabel(key)} value={value} />
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-8">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-emerald-900">Strengths</h3>
                <ul className="mt-4 space-y-2">
                  {report.strengths.map((s, i) => (
                    <li key={i} className="text-sm text-emerald-800 flex gap-2">
                      <span className="text-emerald-400">•</span> {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-orange-900">Areas to improve</h3>
                <ul className="mt-4 space-y-2">
                  {report.improvements.map((s, i) => (
                    <li key={i} className="text-sm text-orange-800 flex gap-2">
                      <span className="text-orange-400">•</span> {s}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {report.followUpSuggestions.length > 0 && (
              <div className="rounded-3xl border border-zinc-100 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-zinc-900">Practice suggestions</h3>
                <ul className="mt-4 space-y-2">
                  {report.followUpSuggestions.map((s, i) => (
                    <li key={i} className="text-sm text-zinc-600 flex gap-2">
                      <span className="text-primary">→</span> {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.transcript && report.transcript.length > 0 && (
              <details className="rounded-3xl border border-zinc-100 bg-white p-6 shadow-sm">
                <summary className="cursor-pointer font-bold text-zinc-900">Full transcript</summary>
                <div className="mt-6 space-y-3 border-t border-zinc-100 pt-4">
                  {report.transcript.map((t, i) => (
                    <div key={i} className="flex gap-3 text-sm">
                      <span className={`shrink-0 font-bold uppercase text-xs ${t.role === "assistant" ? "text-primary" : "text-zinc-500"}`}>
                        {t.role === "assistant" ? "AI" : "You"}
                      </span>
                      <span className="text-zinc-700">{t.text}</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense>
      <ResultsContent />
    </Suspense>
  );
}
