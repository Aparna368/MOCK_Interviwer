"use client";

import Link from "next/link";
import { useAuth } from "@/lib/useAuth";

export function NavBar() {
  const { user, loading, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between p-4 px-6">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-primary">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          Mock<span className="text-zinc-900 font-medium">Interview</span>
        </Link>
        <div className="flex items-center gap-3">
          {loading ? null : user ? (
            <>
              <Link href="/dashboard" className="text-sm font-semibold text-zinc-600 hover:text-primary transition-colors">
                Dashboard
              </Link>
              <button
                onClick={logout}
                className="rounded-full border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm font-semibold text-zinc-600 hover:text-primary transition-colors">
                Sign in
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-hover shadow-sm"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
