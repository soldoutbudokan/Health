"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Goals } from "@/lib/types";
import { addDays, dayNumber, goalsOn, parseDateKey, round, targetStatus, type TargetStatus } from "@/lib/nutrition";
import { breakAt, mondayOf, type DayTotals } from "@/lib/foodDays";
import { formatDay, monthDay } from "@/lib/labels";
import type { TrendBreak } from "@/lib/trendWindow";
import { STATUS } from "@/components/TargetCalendar";

/**
 * The whole log on History's board: a column a week and a square a day, drawn
 * as Today's calendar draws them, and beside it how many days of the range went
 * each way, which is the key as well. Days outside the range fade. The squares
 * were flat halves for some hours on December 22, 2026, and the worst day was
 * the faintest mark on the strip.
 *
 * One tab stop: a pointer or the arrow keys read a day in the line over it. A
 * click opens that day on Today, and a finger, which can only read, gets a link.
 */

const WEEKDAYS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
const STATES = Object.keys(STATUS) as TargetStatus[];

/** A day against its two targets, as the calendar's squares have it. */
export function TargetMark({ state, away }: { state: TargetStatus | "open" | "blank"; away?: boolean }) {
  return <i className="tm" data-state={state} data-away={away ? "" : undefined} aria-hidden="true" />;
}

export function DayStrip({
  totals,
  goals,
  breaks,
  builtOn,
  first,
  from,
}: {
  totals: Map<string, DayTotals>;
  goals: Goals;
  breaks: TrendBreak[];
  /** Build day: unfinished, so never scored. The strip ends on it. */
  builtOn: string;
  first: string;
  /** The first day of the range the rest of the page covers. */
  from: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const link = useRef<HTMLAnchorElement>(null);
  const finger = useRef(false);
  const [held, setHeld] = useState<string | null>(null);
  const start = mondayOf(first);
  const weeks = Math.floor((dayNumber(builtOn) - dayNumber(start)) / 7) + 1;
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  const rest = totals.has(addDays(builtOn, -1)) ? addDays(builtOn, -1) : builtOn;
  const at = held ?? rest;
  const clamp = (d: string) => (d < first ? first : d > builtOn ? builtOn : d);

  const stateOf = (d: string) => {
    const t = totals.get(d);
    if (d < first || d > builtOn) return "out" as const;
    if (d === builtOn) return "open" as const;
    return t ? targetStatus(t, goalsOn(goals, d)) : ("blank" as const);
  };
  const t = totals.get(at);
  const state = stateOf(at);
  const kcal = (n: number) => round(n).toLocaleString("en-US");
  const says = [
    t ? `${kcal(t.calories)} of ${kcal(goalsOn(goals, at).calories)} kcal, ${round(t.protein)} g protein` : "nothing logged",
    state === "open" ? "still going" : state !== "out" && state !== "blank" && STATUS[state].toLowerCase(),
    breakAt(breaks, at)?.label,
  ].filter(Boolean);

  const ranged = days.filter((d) => d >= from && d < builtOn && totals.has(d));
  const count = (s: TargetStatus) => ranged.filter((d) => stateOf(d) === s).length;
  const most = Math.max(1, ...STATES.map(count));
  const blanks = days.filter((d) => stateOf(d) === "blank").length;

  const read = (e: PointerEvent) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const col = Math.floor(((e.clientX - box.left) / box.width) * weeks);
    const row = Math.floor(((e.clientY - box.top) / box.height) * 7);
    const i = Math.max(0, Math.min(weeks - 1, col)) * 7 + Math.max(0, Math.min(6, row));
    setHeld(clamp(days[i]));
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === "Enter") link.current?.click();
    const by = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1, PageUp: -28, PageDown: 28, Home: -9999, End: 9999 }[e.key];
    if (by === undefined) return;
    e.preventDefault();
    setHeld(clamp(addDays(at, by)));
  };

  // A month is named over the first week that is mostly in it, as on the calendar.
  const months = Array.from({ length: weeks }, (_, w) => {
    const middle = days[w * 7 + 3];
    return w === 0 || addDays(middle, -7).slice(0, 7) !== middle.slice(0, 7)
      ? parseDateKey(middle).toLocaleDateString("en-US", { month: "short" })
      : "";
  });
  if (months.slice(1, 3).some(Boolean)) months[0] = "";

  return (
    <section className="ds" aria-label="Every day since the log began">
      <div className="ds-map" style={{ "--weeks": weeks } as CSSProperties}>
        <p className="ds-read tnum" data-live={held ? "" : undefined}>
          <span>
            <b>{formatDay(at, builtOn)}</b>: {says.join(", ")}
          </span>{" "}
          <Link ref={link} href={`/#${at}`} prefetch={false}>
            See the day
          </Link>
        </p>
        <div className="ds-grid">
          <div className="ds-months" aria-hidden="true">
            {months.map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
          <div className="ds-days" aria-hidden="true">
            {WEEKDAYS.map((w, i) => (
              <span key={i}>{w}</span>
            ))}
          </div>
          <div
            ref={ref}
            className="ds-cells"
            role="slider"
            tabIndex={0}
            aria-label="Every day since the log began. Left and right move a week, up and down a day, Enter opens it."
            aria-valuemin={0}
            aria-valuemax={dayNumber(builtOn) - dayNumber(first)}
            aria-valuenow={dayNumber(at) - dayNumber(first)}
            aria-valuetext={`${monthDay(at)}: ${says.join(", ")}`}
            onPointerDown={(e) => {
              finger.current = e.pointerType !== "mouse";
              read(e);
            }}
            onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons > 0) && read(e)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(null)}
            onClick={() => !finger.current && link.current?.click()}
            onKeyDown={keys}
          >
            {days.map((d) => (
              <i
                key={d}
                className="tm"
                data-state={stateOf(d)}
                data-away={d >= first && d < builtOn && breakAt(breaks, d) ? "" : undefined}
                data-faded={d < from ? "" : undefined}
                data-here={held && d === at ? "" : undefined}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="ds-tally tnum">
        <ul>
          {STATES.map((s) => (
            <li key={s}>
              <TargetMark state={s} />
              <span>{STATUS[s]}</span>
              <i aria-hidden="true">
                <i data-state={s} style={{ width: `${(count(s) / most) * 100}%` }} />
              </i>
              <b>{count(s)}</b>
            </li>
          ))}
        </ul>
        <p>
          The dashes are calories, then protein, solid where the target was met. A square is faded on a trip
          {blanks > 0 && " and dashed when nothing was logged"}.
        </p>
      </div>
    </section>
  );
}
