"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/*
 * Only the three pages in daily use, by request on November 10, 2026. History,
 * Foods, Training and Program still build and still answer at their URLs; they
 * are just not linked from anywhere. The two plan pages took their years and
 * swapped places on December 15, 2026, by request: the one still to come
 * first. On a phone the year sits under the name, which is what lets the three
 * fit from 320px up.
 */
const LINKS: { href: string; label: string; year?: string }[] = [
  { href: "/", label: "Today" },
  { href: "/next-block", label: "Next Block", year: "(2027)" },
  { href: "/last-stretch", label: "Last Stretch", year: "(2026)" },
];

/** A phone paints its status bar in `theme-color`, so that follows the bar under it: chalk, iron, or Next Block's navy at night. */
function tintStatusBar() {
  const bar = document.querySelector(".site-nav");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (bar && meta) meta.setAttribute("content", getComputedStyle(bar).backgroundColor);
}

/** Light unless this button has said otherwise. The system's setting has no say. */
function flipTheme() {
  const root = document.documentElement;
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  localStorage.setItem("nc-theme", next);
  tintStatusBar();
}

function ThemeToggle() {
  return (
    <button type="button" onClick={flipTheme} aria-label="Switch between light and dark" className="nav-theme">
      <svg className="sun" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2" />
        <path
          d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <svg className="moon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** Today is always today, so on the page itself it puts back a day that was picked. */
export const TO_TODAY = "health:today";

export function Nav() {
  const pathname = usePathname();
  const home = () => {
    if (pathname === "/") window.dispatchEvent(new Event(TO_TODAY));
  };
  useEffect(tintStatusBar, [pathname]);

  return (
    <header className="site-nav">
      <div className="nav-in">
        <Link href="/" prefetch={false} onClick={home} className="nav-mark">
          Health
        </Link>
        <nav aria-label="Pages">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              // The export has no data file for the home page, so asking ahead for it is a 404.
              prefetch={l.href === "/" ? false : undefined}
              onClick={l.href === "/" ? home : undefined}
              aria-current={pathname === l.href ? "page" : undefined}
              className="nav-tab"
            >
              {l.label}
              {l.year && <small>{l.year}</small>}
            </Link>
          ))}
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}
