type Props = {
  status: "idle" | "speaking" | "listening" | "thinking";
};

export function VoiceVisualizer({ status }: Props) {
  const isActive = status === "speaking" || status === "listening";

  return (
    <div className="relative flex h-48 w-48 items-center justify-center">
      <div
        className={`absolute inset-0 rounded-full transition-all duration-500 ${
          status === "speaking"
            ? "bg-primary/20 animate-glow-purple"
            : status === "listening"
              ? "bg-accent/20 animate-pulse-yellow"
              : status === "thinking"
                ? "bg-zinc-200/50"
                : "bg-zinc-100"
        }`}
      />
      <div
        className={`relative flex h-32 w-32 items-center justify-center rounded-full shadow-xl transition-all duration-300 ${
          status === "speaking"
            ? "bg-gradient-to-br from-primary to-[#8A5CF6] text-white"
            : status === "listening"
              ? "bg-zinc-900 text-accent"
              : status === "thinking"
                ? "bg-white border-2 border-zinc-200 text-zinc-400"
                : "bg-white border-2 border-zinc-100 text-zinc-300"
        }`}
      >
        {status === "thinking" ? (
          <div className="flex gap-1.5">
            <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce" style={{ animationDelay: "300ms" }} />
          </div>
        ) : (
          <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
            />
          </svg>
        )}
      </div>
      {isActive && (
        <div className="absolute -bottom-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className={`w-1 rounded-full bg-primary/60 ${status === "speaking" ? "animate-wave-1" : "animate-wave-2"}`}
              style={{ height: `${12 + i * 4}px`, animationDelay: `${i * 0.1}s` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
