import Link from "next/link";
import { NavBar } from "@/components/NavBar";

export default function Home() {
  return (
    <div className="min-h-screen bg-brand-bg font-sans text-zinc-900 selection:bg-primary/20">
      <NavBar />

      <main className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <div className="grid gap-16 md:grid-cols-2 md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
              </span>
              AI-Powered Mock Interviews
            </div>
            <h1 className="mt-8 text-5xl font-extrabold leading-[1.15] tracking-tight text-zinc-900 sm:text-6xl">
              Practice interviews that{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                feel real
              </span>
            </h1>
            <p className="mt-6 text-lg text-zinc-600 leading-relaxed max-w-md">
              Have a dynamic voice conversation with an AI interviewer. It listens, follows up, pushes back, and adapts — just like a real interview.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-2xl bg-primary px-8 py-4 text-base font-semibold text-white shadow-xl shadow-primary/20 hover:bg-primary-hover transition-all"
              >
                Get started free
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-2xl border-2 border-zinc-200 px-8 py-4 text-base font-semibold text-zinc-700 hover:border-zinc-300 transition-all"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-2 rounded-full bg-gradient-to-tr from-primary to-accent opacity-20 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/40 bg-white/60 p-8 shadow-2xl backdrop-blur-xl">
              {[
                { title: "Voice-only interviews", desc: "Speak naturally — no typing, no preset question lists." },
                { title: "Dynamic follow-ups", desc: "The AI probes weak answers and digs into interesting ones." },
                { title: "Detailed feedback", desc: "Get a scored report with strengths, improvements, and evidence." },
              ].map((item, i) => (
                <div key={item.title} className={i > 0 ? "mt-6 pt-6 border-t border-zinc-100" : ""}>
                  <h3 className="text-lg font-bold text-zinc-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-32">
          <div className="text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-zinc-900">How it works</h2>
          </div>
          <div className="mt-16 grid gap-8 sm:grid-cols-4">
            {[
              { step: "1", title: "Sign up", desc: "Create your profile with name, role, and experience level." },
              { step: "2", title: "Pick type", desc: "Behavioral, Technical, System Design, or HR/Culture Fit." },
              { step: "3", title: "Voice interview", desc: "Talk with the AI interviewer in a real conversation." },
              { step: "4", title: "Get feedback", desc: "Review your detailed report and track progress over time." },
            ].map((s) => (
              <div key={s.step} className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-2xl font-black text-primary">
                  {s.step}
                </div>
                <h3 className="mt-4 font-bold text-zinc-900">{s.title}</h3>
                <p className="mt-2 text-sm text-zinc-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
