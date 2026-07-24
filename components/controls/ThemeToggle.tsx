"use client";

import { useAppStore } from "@/store/useAppStore";

function SunIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
      <circle cx="10" cy="10" r="3.25" />
      <path d="M10 3v1.6M10 15.4V17M4.1 4.1l1.15 1.15M14.75 14.75l1.15 1.15M3 10h1.6M15.4 10H17M4.1 15.9l1.15-1.15M14.75 5.25l1.15-1.15" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M16.5 12.3A6.5 6.5 0 0 1 7.7 3.5a6.5 6.5 0 1 0 8.8 8.8Z" />
    </svg>
  );
}

export function ThemeToggle() {
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isLight}
      className={`flex w-full items-center gap-2.5 border px-3 py-2 text-left text-[13px] transition-colors ${
        isLight ? "border-ink-dim/60 bg-overlay/10 text-ink" : "border-hairline bg-overlay/3 text-ink-dim hover:text-ink"
      }`}
    >
      {isLight ? <SunIcon /> : <MoonIcon />}
      {isLight ? "Light mode" : "Dark mode"}
    </button>
  );
}
