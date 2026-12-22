"use client";

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Goals, LogEntry, MealSlot } from "@/lib/types";
import {
  addDays,
  dayNumber,
  goalsOn,
  parseDateKey,
  round,
  targetStatus,
  type TargetStatus,
} from "@/lib/nutrition";
import {
  breakAt,
  dayTotals,
  metTargets,
  mondayOf,
  weekTotals,
  type DayTotals,
  type WeekTotals,
} from "@/lib/foodDays";
import { dateRange, formatDay, formatFullDay, monthDay } from "@/lib/labels";
import { Caret } from "@/components/Marks";
import type { TrendBreak } from "@/lib/trendWindow";

/**
 * Every day since the log began, a row a week, each coloured by which targets
 * it met. Asked for on October 20, 2026. It was a small calendar a month until
 * December 22, 2026: on a phone the days came out 14 px wide and a week that
 * crossed two months was split between them.
 *
 * Two yes/no readings make four states, so it wears the status scale rather
 * than a ramp: green for both, yellow for protein alone (calories went over),
 * orange for calories alone (protein came up short), red for neither. The two
 * marks in the foot of a cell say the same without the colour, calories then
 * protein, solid where the target was met. A diet-break day follows the same
 * rule, paler, because the tiles leave it out. A day nobody logged is a dashed
 * outline, missing data rather than a miss, and the build day stays unfilled
 * until it's over, as it does in the tiles.
 *
 * Each week ends in its two averages, calories then protein, underlined green
 * where they met the target and red where they missed. Asked for on November 9,
 * 2026. The average is the tile's: logged days outside the breaks, divided by
 * those days, never by seven. A week of only break days averages those.
 *
 * Standing, like the charts: the weeks don't move with the selected day. It is
 * outlined, and any day since the log began can be picked. A day in the folded
 * weeks is named on the fold, which stays as it was left.
 *
 * The lines under the heading read the selected day, or whichever one is being
 * pointed at, against its own target, since the calories have had two. They
 * were half that and a card over the squares until later on December 22.
 */

/** What each state is called, here and on History. */
export const STATUS: Record<TargetStatus, string> = {
  both: "Both met",
  protein: "Calories over",
  calories: "Protein short",
  neither: "Both missed",
};

const SLOTS: { slot: MealSlot; name: string }[] = [
  { slot: "breakfast", name: "breakfast" },
  { slot: "lunch", name: "lunch" },
  { slot: "dinner", name: "dinner" },
  { slot: "snack", name: "snacks" },
];
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** Weeks that stand open. The ones before them fold, so a phone's meals don't start lower every week. */
const OPEN_WEEKS = 8;

const kcal = (n: number) => round(n).toLocaleString("en-US");
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

interface Props {
  entries: LogEntry[];
  goals: Goals;
  /** Build day: unfinished, so never scored. Nothing after it is drawn. */
  builtOn: string;
  /** The diet breaks, paler rather than left out. */
  breaks: TrendBreak[];
  selected: string;
  /** The day, and its square, so the page can hold it still. */
  onSelect: (date: string, square: HTMLElement) => void;
}

interface Spot {
  /** A day, or a week's Monday when `week` is set. */
  date: string;
  week: boolean;
}

export function TargetCalendar({ entries, goals, builtOn, breaks, selected, onSelect }: Props) {
  const section = useRef<HTMLElement>(null);
  /** What the lines under the heading read, while it isn't the selected day. */
  const [spot, setSpot] = useState<Spot | null>(null);
  /** The day the arrow keys are on. */
  const [cursor, setCursor] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState(false);

  const totals = useMemo(() => dayTotals(entries), [entries]);
  const weeks = useMemo(() => weekTotals(totals, goals, breaks, builtOn), [totals, goals, breaks, builtOn]);
  const first = useMemo(() => [...totals.keys()].sort()[0] ?? builtOn, [totals, builtOn]);

  const mondays: string[] = [];
  for (let m = mondayOf(first); m <= builtOn; m = addDays(m, 7)) mondays.push(m);
  const openFrom = mondays[Math.max(0, mondays.length - OPEN_WEEKS)];

  if (entries.length === 0) return null;

  const hover = (next: Spot) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") setSpot(next);
    },
  });

  /** One tab stop for the whole grid, and the arrow keys from there. */
  const keys = (e: KeyboardEvent, date: string) => {
    const col = (parseDateKey(date).getDay() + 6) % 7;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -col, End: 6 - col, PageUp: -28, PageDown: 28 }[
      e.key
    ];
    if (by === undefined) return;
    e.preventDefault();
    const moved = addDays(date, by);
    const to = moved < first ? first : moved > builtOn ? builtOn : moved;
    if (to < openFrom) setUnfolded(true);
    setCursor(to);
    // After the fold has opened, if it had to.
    requestAnimationFrame(() =>
      section.current?.querySelector<HTMLElement>(`[data-date="${to}"]`)?.focus({ preventScroll: false }),
    );
  };
  const wanted = cursor ?? selected;
  const stop = wanted >= first && wanted <= builtOn && (unfolded || wanted >= openFrom) ? wanted : builtOn;

  const cell = (date: string, topRow: boolean) => {
    const day = Number(date.slice(8));
    const monday = mondayOf(date) === date;
    // The line between two months steps through the grid.
    const line = { "data-top": !topRow && day <= 7 ? "" : undefined, "data-left": day === 1 && !monday ? "" : undefined };

    if (date < first || date > builtOn) {
      return (
        <span key={date} className="cal-cell tnum" data-state="out" {...line}>
          {day}
        </span>
      );
    }

    const t = totals.get(date);
    const away = breakAt(breaks, date);
    const goal = goalsOn(goals, date);
    const status = t && date < builtOn ? targetStatus(t, goal) : undefined;
    const met = t && metTargets(t, goal);

    return (
      <button
        key={date}
        type="button"
        data-date={date}
        data-state={status ?? (t ? "open" : "blank")}
        data-away={away ? "" : undefined}
        aria-pressed={date === selected}
        tabIndex={date === stop ? 0 : -1}
        aria-label={[
          formatFullDay(date),
          t ? `${kcal(t.calories)} kcal, ${round(t.protein)} g protein` : "nothing logged",
          status ? STATUS[status].toLowerCase() : t && "in progress",
          away?.label,
        ]
          .filter(Boolean)
          .join(", ")}
        className="cal-cell tnum"
        onClick={(e) => {
          setCursor(null);
          setSpot(null);
          onSelect(date, e.currentTarget);
        }}
        onKeyDown={(e) => keys(e, date)}
        onFocus={(e) => {
          setCursor(date);
          if (e.currentTarget.matches(":focus-visible")) setSpot({ date, week: false });
        }}
        onBlur={() => setSpot(null)}
        {...hover({ date, week: false })}
        {...line}
      >
        {day}
        {met && (
          <span aria-hidden="true">
            <i data-met={met.calories ? "" : undefined} />
            <i data-met={met.protein ? "" : undefined} />
          </span>
        )}
      </button>
    );
  };

  const average = (monday: string) => {
    const w = weeks.get(monday);
    const done = addDays(monday, 6) < builtOn;
    const met = w && done ? metTargets(w, w.goals) : undefined;
    const one = (which: "calories" | "protein") => {
      const says = w ? (which === "calories" ? kcal(w.calories) : `${round(w.protein)}`) : "";
      return (
        <span data-met={met ? (met[which] ? "yes" : "no") : undefined}>
          {says}
          {met && (
            <span className="sr-only">{met[which] ? " met" : which === "calories" ? " over" : " short"}</span>
          )}
        </span>
      );
    };
    return (
      <div
        key={`week-${monday}`}
        className="cal-week tnum"
        data-away={w?.breakOnly ? "" : undefined}
        data-open={done ? undefined : ""}
        onClick={() => setSpot({ date: monday, week: true })}
        {...hover({ date: monday, week: true })}
      >
        {one("calories")}
        {one("protein")}
      </div>
    );
  };

  /** The month most of a week is in, named on its first such week and on the top row, unless the fold above has said it. */
  const monthOf = (monday: string) => addDays(monday, 3);
  const named = (monday: string, i: number, standing: boolean) =>
    monthOf(monday).slice(0, 7) !== monthOf(addDays(monday, -7)).slice(0, 7) || (i === 0 && !(standing && unfolded));

  const grid = (shown: string[], standing = false) => (
    <div className={standing ? "cal-grid cal-weeks" : "cal-grid"}>
      {shown.flatMap((monday, i) => {
        const days = Array.from({ length: 7 }, (_, k) => addDays(monday, k));
        return [
          <span key={`month-${monday}`} className="cal-month">
            {named(monday, i, standing) && parseDateKey(monthOf(monday)).toLocaleDateString("en-US", { month: "short" })}
          </span>,
          ...days.map((d) => cell(d, i === 0)),
          average(monday),
        ];
      })}
    </div>
  );

  const heads = (
    <div className="cal-grid cal-heads" aria-hidden="true">
      <span />
      {WEEKDAYS.map((w, i) => (
        <span key={i}>{w}</span>
      ))}
      <div className="cal-week">
        <span>kcal</span>
        <span className="cal-swap">
          <i>Protein</i>
          <i>Prot.</i>
        </span>
      </div>
    </div>
  );

  const older = mondays.filter((m) => m < openFrom);
  // A day in the log's run with nothing in it, which is drawn as one.
  const gaps = dayNumber(builtOn) - dayNumber(first) + 1 > totals.size + (totals.has(builtOn) ? 0 : 1);

  return (
    <section ref={section} id="calendar" className="card cal" onMouseLeave={() => setSpot(null)}>
      <h2>Calendar</h2>
      <Readout
        spot={spot ?? { date: selected, week: false }}
        totals={totals}
        weeks={weeks}
        goals={goals}
        breaks={breaks}
        builtOn={builtOn}
      />

      {older.length > 0 && (
        <details
          className="fold cal-older"
          open={unfolded}
          onToggle={(e) => setUnfolded(e.currentTarget.open)}
        >
          <summary>
            {plural(older.length, "earlier week")}
            <span>from {parseDateKey(first).toLocaleDateString("en-US", { month: "long", day: "numeric" })}</span>
            {selected < openFrom && !unfolded && (
              <b className="tnum" title="The selected day is in these weeks">
                {monthDay(selected)}
              </b>
            )}
            <Caret className="fold-caret" />
          </summary>
          {heads}
          {grid(older)}
        </details>
      )}
      {heads}
      {grid(mondays.filter((m) => m >= openFrom), true)}

      <ul className="cal-key">
        {(Object.keys(STATUS) as TargetStatus[]).map((s) => (
          <li key={s}>
            <span className="cal-cell" data-state={s} aria-hidden="true">
              <span>
                <i data-met={s === "both" || s === "calories" ? "" : undefined} />
                <i data-met={s === "both" || s === "protein" ? "" : undefined} />
              </span>
            </span>
            {STATUS[s]}
          </li>
        ))}
        {breaks.length > 0 && (
          <li>
            <span className="cal-cell cal-pale" aria-hidden="true">
              {(Object.keys(STATUS) as TargetStatus[]).map((s) => (
                <i key={s} data-state={s} />
              ))}
            </span>
            Paler: away
          </li>
        )}
        {gaps && (
          <li>
            <span className="cal-cell" data-state="blank" aria-hidden="true" />
            Not logged
          </li>
        )}
      </ul>
      <p className="cal-foot tnum">{targets(goals, first, builtOn)}</p>
    </section>
  );
}

/** What a day is held to, with every stretch the calories had another target. */
function targets(goals: Goals, first: string, builtOn: string) {
  const spans = (goals.calorieSpans ?? [])
    .filter((s) => s.end >= first && s.start <= builtOn)
    .map((s) => `${kcal(s.calories)} from ${monthDay(s.start)} to ${monthDay(s.end)}`);
  return `Met is ${kcal(goals.calories)} kcal or less${spans.length > 0 ? ` (${spans.join(", ")})` : ""}, and ${goals.proteinMin} g of protein or more.`;
}

/**
 * The day or the week being pointed at, or else the selected day: its totals
 * against its own target, then what they are made of. Always three lines, or
 * the squares would move under a finger.
 */
function Readout({
  spot,
  totals,
  weeks,
  goals,
  breaks,
  builtOn,
}: {
  spot: Spot;
  totals: Map<string, DayTotals>;
  weeks: Map<string, WeekTotals>;
  goals: Goals;
  breaks: TrendBreak[];
  builtOn: string;
}) {
  const day = spot.week ? undefined : totals.get(spot.date);
  const week = spot.week ? weeks.get(spot.date) : undefined;
  const t = day ?? week;
  const goal = week?.goals ?? goalsOn(goals, spot.date);
  const running = (spot.week ? addDays(spot.date, 6) : spot.date) >= builtOn;
  const status = t && !running ? targetStatus(t, goal) : undefined;
  const away = spot.week ? undefined : breakAt(breaks, spot.date);

  return (
    <div className="cal-read tnum">
      <p>
        <b>{spot.week ? dateRange(spot.date, addDays(spot.date, 6)) : formatDay(spot.date, builtOn)}</b>
        {t && (
          <span className="cal-says">
            {status ? (
              <>
                <i data-state={status} aria-hidden="true" />
                {STATUS[status]}
              </>
            ) : (
              "Still going"
            )}
          </span>
        )}
        {!spot.week && (
          <a
            href="#day"
            onClick={(e) => {
              // The address keeps the day rather than the way up to it.
              e.preventDefault();
              document.getElementById("day")?.scrollIntoView();
            }}
          >
            See the day
          </a>
        )}
      </p>
      <p className="cal-sum">
        {t ? (
          <>
            <span>
              <b>{kcal(t.calories)}</b> of {kcal(goal.calories)} kcal{spot.week && " a day"}
            </span>
            <span>
              <b>{round(t.protein)}</b> g protein
            </span>
          </>
        ) : (
          "Nothing logged"
        )}
      </p>
      <p>
        {away && `${away.label}. `}
        {day &&
          sentence(SLOTS.filter((m) => day.meals[m.slot] > 0).map((m) => `${m.name} ${kcal(day.meals[m.slot])}`))}
        {week &&
          `Over ${plural(week.days, "logged day")}${
            week.breakOnly ? ", all of them away" : week.skipped > 0 ? `, leaving out ${week.skipped} away` : ""
          }`}
      </p>
    </div>
  );
}

const sentence = (parts: string[]) => {
  const said = parts.join(", ");
  return said && said[0].toUpperCase() + said.slice(1);
};
