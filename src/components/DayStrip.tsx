"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Goals } from "@/lib/types";
import { addDays, dayNumber, goalsOn, parseDateKey, round, targetStatus, type TargetStatus } from "@/lib/nutrition";
import { breakAt, mondayOf, type DayTotals } from "@/lib/foodDays";
import { formatDay, monthDay } from "@/lib/labels";
import type { TrendBreak } from "@/lib/trendWindow";

/**
 * The whole log on History's board, a column a week and a cell a day, in the
 * calendar's four colours. The left half of a cell is the calories and the right
 * half the protein, filled where the target was met, so the colour is never the
 * only sign. Days outside the range picked above it fade. Until December 22,
 * 2026 it was a small grid whose green meant the protein alone.
 *
 * One tab stop: a pointer or the arrow keys read a day in the line over it, and
 * the same days are in the table further down with their numbers.
 */

export const TARGETS: Record<TargetStatus, string> = {
  both: "Both met",
  protein: "Protein only",
  calories: "Calories only",
  neither: "Neither",
};

const WEEKDAYS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

/** A day's state as the strip and the table draw it. */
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
  const says = [
    t ? `${round(t.calories).toLocaleString("en-US")} kcal, ${round(t.protein)} g protein` : "nothing logged",
    state === "open" ? "still going" : state !== "out" && state !== "blank" && TARGETS[state].toLowerCase(),
    breakAt(breaks, at)?.label,
  ].filter(Boolean);

  const read = (e: PointerEvent) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const col = Math.floor(((e.clientX - box.left) / box.width) * weeks);
    const row = Math.floor(((e.clientY - box.top) / box.height) * 7);
    const i = Math.max(0, Math.min(weeks - 1, col)) * 7 + Math.max(0, Math.min(6, row));
    setHeld(clamp(days[i]));
  };
  const keys = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1, PageUp: -28, PageDown: 28, Home: -9999, End: 9999 }[e.key];
    if (by === undefined) return;
    e.preventDefault();
    setHeld(clamp(addDays(at, by)));
  };

  // A month is named over the week its first falls in, and the log's first week when there's room.
  const months = Array.from({ length: weeks }, (_, w) => {
    const named = days.slice(w * 7, w * 7 + 7).find((d) => d.endsWith("-01"));
    return named ? parseDateKey(named).toLocaleDateString("en-US", { month: "short" }) : "";
  });
  if (!months.slice(0, 3).some(Boolean)) {
    months[0] = parseDateKey(first).toLocaleDateString("en-US", { month: "short" });
  }

  return (
    <section className="ds" aria-label="Every day since the log began">
      <p className="ds-read tnum" data-live={held ? "" : undefined}>
        <b>{formatDay(at, builtOn)}</b>: {says.join(", ")}
      </p>
      <div className="ds-grid" style={{ "--weeks": weeks } as React.CSSProperties}>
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
          aria-label="Every day since the log began. Left and right move a week, up and down a day."
          aria-valuemin={0}
          aria-valuemax={dayNumber(builtOn) - dayNumber(first)}
          aria-valuenow={dayNumber(at) - dayNumber(first)}
          aria-valuetext={`${monthDay(at)}: ${says.join(", ")}`}
          onPointerDown={read}
          onPointerMove={(e) => (e.pointerType === "mouse" || e.buttons > 0) && read(e)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(null)}
          onKeyDown={keys}
        >
          {days.map((d) => (
            <i
              key={d}
              className="tm"
              data-state={stateOf(d)}
              data-away={breakAt(breaks, d) ? "" : undefined}
              data-faded={d < from ? "" : undefined}
              data-here={held && d === at ? "" : undefined}
            />
          ))}
        </div>
      </div>
      <ul className="legend ds-key">
        {(Object.keys(TARGETS) as TargetStatus[]).map((s) => (
          <li key={s}>
            <TargetMark state={s} />
            {TARGETS[s]}
          </li>
        ))}
        <li>
          <TargetMark state="both" away />
          Away
        </li>
        <li>
          <TargetMark state="blank" />
          Not logged
        </li>
      </ul>
    </section>
  );
}
