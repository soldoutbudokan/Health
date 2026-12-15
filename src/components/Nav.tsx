"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/*
 * Only the three pages in daily use, by request on November 10, 2026. History,
 * Foods, Training and Program still build and still answer at their URLs; they
 * are just not linked from anywhere. The two plan pages took their years and
 * swapped places on December 15, 2026, by request: the one still to come
 * first.
 */
const LINKS: { href: string; label: string; year?: string }[] = [
  { href: "/", label: "Today" },
  { href: "/next-block", label: "Next Block", year: "(2027)" },
  { href: "/last-stretch", label: "Last Stretch", year: "(2026)" },
];

function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("nc-theme");
    if (stored === "light" || stored === "dark") setTheme(stored);
    else
      setTheme(
        window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light",
      );
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("nc-theme", next);
  }

  return (
    <button
      onClick={toggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className="site-nav-link rounded-lg border border-current/30 px-2.5 py-1.5 transition-colors"
    >
      {theme === "dark" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2" />
          <path
            d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}

export function Nav() {
  const pathname = usePathname();

  return (
    <header className="site-nav sticky top-0 z-30">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-1 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="mr-1 shrink-0 font-display text-xl font-bold uppercase tracking-wider text-white sm:mr-3"
        >
          Health
        </Link>

        {/* The three links fit a phone only because a plan page's year drops
            under its name there; from the sm breakpoint it sits beside it.
            Below about 370px they still run past the edge, so the strip
            scrolls, and its right edge fades at that width alone: a link
            sheared off mid-word reads as a broken layout, not as "there is
            more this way". */}
        <nav className="-mx-1 flex min-w-0 flex-1 items-stretch overflow-x-auto px-1 [scrollbar-width:none] max-[369px]:[mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)] sm:gap-1 [&::-webkit-scrollbar]:hidden">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className="site-nav-link flex shrink-0 flex-col items-center justify-center rounded-lg px-1.5 py-1 text-sm font-semibold leading-tight transition-colors sm:flex-row sm:gap-1 sm:px-3 sm:py-1.5 sm:leading-normal"
              >
                <span>{l.label}</span>
                {l.year && <span className="text-[11px] opacity-80 sm:text-sm sm:opacity-100">{l.year}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="ml-1 shrink-0 sm:ml-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
