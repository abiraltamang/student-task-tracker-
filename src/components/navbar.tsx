"use client";

import { useTheme } from "@/components/theme-provider";

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();

  const isDark = theme === "dark";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-background/80 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-8">
        <div className="text-sm font-semibold text-foreground">
          Student Task &amp; Deadline Tracker
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:border-indigo-400 hover:text-indigo-600"
          aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        >
          <span
            aria-hidden="true"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[0.6rem] text-slate-50"
          >
            {isDark ? "🌙" : "☀️"}
          </span>
          <span>{isDark ? "Dark mode" : "Light mode"}</span>
        </button>
      </nav>
    </header>
  );
}


