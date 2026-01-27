"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { useTheme } from "@/components/theme-provider";
import Image from "next/image";

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { data: session } = useSession();

  const isDark = theme === "dark";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-background/80 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-8">
        <div className="text-sm font-semibold text-foreground">
          Student Assignment Tracker
        </div>
        <div className="flex items-center gap-3">
          {session?.user ? (
            <>
              <div className="flex items-center gap-2">
                {session.user.image && (
                  <Image
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    width={32}
                    height={32}
                    className="rounded-full"
                  />
                )}
                <span className="hidden text-sm text-foreground sm:inline-block">
                  {session.user.name || session.user.email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                className="rounded-lg border border-slate-300 bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:border-red-400 hover:text-red-600"
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => signIn("google")}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-background px-4 py-2 text-sm font-semibold text-foreground shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-600"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Sign in with Google
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-background px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition hover:border-indigo-400 hover:text-indigo-600"
            aria-label={
              isDark ? "Switch to light theme" : "Switch to dark theme"
            }
          >
            <span
              aria-hidden="true"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-700 text-[0.6rem] text-slate-50"
            >
              {isDark ? "🌙" : "☀️"}
            </span>
            <span>{isDark ? "Dark mode" : "Light mode"}</span>
          </button>
        </div>
      </nav>
    </header>
  );
}
