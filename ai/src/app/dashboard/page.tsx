"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NavBar } from "@/components/NavBar";
import { useAuth } from "@/lib/useAuth";
import { INTERVIEW_TYPE_LABELS, type SessionSummary } from "@/lib/types";

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetch("/api/sessions")
      .then((r) => (r.ok ? r.json() : { sessions: [] }))
      .then((data) => setSessions(data.sessions ?? []))
      .finally(() => setFetching(false));
  }, []);

  return (
    <div className="min-h-screen bg-brand-bg font-sans">
      <NavBar />
      <main className="mx-auto max-w-5xl px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900">
              {loading ? "Dashboard" : `Hi, ${user?.name?.split(" ")[0] ?? "there"}`}
            </h1>
            <p className="mt-2 text-zinc-600">
              {user?.jobRole} · {user?.experienceLevel} level
            </p>
          </div>
          <Link
            href="/interview"
            className="inline-flex items-center justify-center rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-primary/20 hover:bg-primary-hover transition-all"
          >
            Start new interview
          </Link>
        </div>

        <div className="rounded-3xl border border-zinc-100 bg-white shadow-xl shadow-primary/5 overflow-hidden">
          <div className="border-b border-zinc-100 px-6 py-4">
            <h2 className="text-lg font-bold text-zinc-900">Past sessions</h2>
          </div>

          {fetching ? (
            <div className="p-12 text-center text-zinc-500">Loading sessions...</div>
          ) : sessions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-zinc-600">No interviews yet. Start your first mock interview!</p>
              <Link href="/interview" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
                Choose interview type →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {sessions.map((s) => (
                <Link
                  key={s.id}
                  href={s.status === "completed" ? `/results?id=${s.id}` : "/interview"}
                  className="flex items-center justify-between px-6 py-5 hover:bg-zinc-50 transition-colors"
                >
                  <div>
                    <p className="font-bold text-zinc-900">{INTERVIEW_TYPE_LABELS[s.interviewType]}</p>
                    <p className="text-sm text-zinc-500 mt-0.5">
                      {new Date(s.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    {s.overallScore != null && (
                      <span className="text-sm font-black text-primary">{s.overallScore}/10</span>
                    )}
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                        s.status === "completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {s.status === "completed" ? "Completed" : "In progress"}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
