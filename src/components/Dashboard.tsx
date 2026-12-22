"use client";

import { useMemo } from "react";
import type { Goals, LogEntry } from "@/lib/types";
import {
  addDays,
  computeProgress,
  type HitRate,
  entriesForDate,
  goalsOn,
  goalsOver,
  loggedDates,
  proteinPace,
  proteinStreak,
  rollingAverage,
  round,
  sumEntries,
} from "@/lib/nutrition";
import { dayName, monthDay } from "@/lib/labels";
import { BUILTIN_FOODS, suggestGapClosers } from "@/lib/search";
import { MealList } from "@/components/MealList";
import { GapClosers, StatTile } from "@/components/StatTiles";

interface Props {
  /** The whole log, parsed from `data/log.csv` on the build machine. */
  entries: LogEntry[];
  goals: Goals;
  /** Local calendar date of the build. Stands in for "today". */
  builtOn: string;
  /** Local hour of the build, 0–23. Only the protein pace reads it. */
  builtHour: number;
  /** Days and weeks on target, outside the trips. */
  hits: { days: HitRate; weeks: HitRate };
  /** The day being looked at. Owned by `TodayView`, shared with training. */
  date: string;
}

const pct = (r: HitRate) => (r.of > 0 ? `${Math.round((r.hit / r.of) * 100)}%` : "–");

/** An average over fewer than seven days says so. */
const over = (days: number) => (days < 7 ? `. ${days}\u00a0day${days === 1 ? "" : "s"}\u00a0logged` : "");

const kcal = (n: number) => round(n).toLocaleString("en-US");

/**
 * The food's half of the floor: four figures, what would close the gap, and the
 * day's meals. The rings are on the board (`FoodDay`) and the history is in
 * `FoodCharts`. Every number on it is derived from props: there is no store, no
 * fetch and no write path, and the only state is which day you are looking at.
 *
 * All of it speaks for the selected day: the averages and the streak end on it,
 * or on the day before while it's still going.
 * The one exception is the share of days on target, which says since when.
 *
 * Nothing here reads the clock. "Today" is `builtOn`, threaded down from the
 * server component, because a page pre-rendered on the build machine and then
 * hydrated in a browser has to produce the same markup twice, and the clock is
 * the one thing guaranteed to have moved in between.
 *
 * It returns two blocks rather than one, so that on a phone the calendar can
 * sit between them. See `TodayView` for the order.
 */
export function Dashboard({ entries, goals, builtOn, builtHour, hits, date }: Props) {
  const dates = useMemo(() => loggedDates(entries), [entries]);
  const open = date >= builtOn;

  const dayEntries = useMemo(() => entriesForDate(entries, date), [entries, date]);
  const blank = dayEntries.length === 0;
  const totals = useMemo(() => sumEntries(dayEntries), [dayEntries]);
  // The selected day's own goals: a dated calorie span applies on its dates only.
  const dayGoals = useMemo(() => goalsOn(goals, date), [goals, date]);
  const progress = useMemo(() => computeProgress(totals, dayGoals), [totals, dayGoals]);

  /**
   * `proteinPace` only reads `getHours()`, so a date carrying the build hour
   * and nothing else gives both renders the same answer. The pace is therefore
   * "as of when this snapshot was taken", which is the only sense it can have.
   */
  const pace = useMemo(
    () => proteinPace(totals, goals, new Date(2000, 0, 1, builtHour)),
    [totals, goals, builtHour],
  );

  const gapClosers = useMemo(
    () => suggestGapClosers(BUILTIN_FOODS, progress.protein.toMin, progress.calories.remaining),
    [progress.protein.toMin, progress.calories.remaining],
  );

  // An average waits for the day to finish, as the calendar's weeks do. Until
  // December 22, 2026 it counted breakfast as a day, so every morning read
  // hundreds of calories under.
  const end = open ? addDays(date, -1) : date;
  const { avg, loggedDays } = useMemo(() => rollingAverage(entries, end, 7), [entries, end]);
  // The average's target is the mean of the same days' goals.
  const goal7 = useMemo(
    () => goalsOver(goals, dates.filter((d) => d <= end && d > addDays(end, -7))).calories,
    [goals, dates, end],
  );
  const past7 = round(avg.calories) - round(goal7);
  const covers = `, to ${monthDay(end)}${over(loggedDays)}`;

  const streak = useMemo(() => proteinStreak(entries, goals, date, builtOn), [entries, goals, date, builtOn]);
  const first = dates[dates.length - 1];

  return (
    <>
      <div className="order-1 min-w-0">
        <dl className="card tiles">
          <StatTile
            label="Calories, 7 days"
            value={loggedDays > 0 ? kcal(avg.calories) : "–"}
            unit={loggedDays > 0 ? "a day" : undefined}
            hint={
              loggedDays > 0
                ? `${past7 === 0 ? "On" : `${kcal(Math.abs(past7))} ${past7 > 0 ? "over" : "under"}`} target${covers}`
                : "None of the seven logged"
            }
            tone={loggedDays > 0 && past7 <= 0 ? "good" : "neutral"}
          />
          <StatTile
            label="Protein, 7 days"
            value={loggedDays > 0 ? round(avg.protein) : "–"}
            unit={loggedDays > 0 ? "g a day" : undefined}
            hint={
              loggedDays > 0
                ? `Target ${goals.proteinMin}–${goals.proteinMax} g${covers}`
                : "None of the seven logged"
            }
            tone={loggedDays > 0 && avg.protein >= goals.proteinMin ? "good" : "neutral"}
          />
          <StatTile
            label="Protein streak"
            value={streak}
            unit={streak === 1 ? "day" : "days"}
            hint={
              streak === 0
                ? `${goals.proteinMin} g starts one`
                : `At ${goals.proteinMin} g or more${open ? "" : `, to ${monthDay(date)}`}`
            }
            tone={streak >= 3 ? "good" : "neutral"}
          />
          <StatTile
            label="Days on target"
            value={pct(hits.days)}
            hint={`${pct(hits.weeks)} of weeks. Since\u00a0${first ? monthDay(first) : "the start"}, trips\u00a0aside`}
          />
        </dl>
      </div>

      <div className="order-3 min-w-0 space-y-5 lg:space-y-6">
        {/* Only today, and only when there's a gap to close. */}
        {open && progress.protein.toMin > 0 && !blank && (
          <GapClosers
            foods={gapClosers}
            needProtein={progress.protein.toMin}
            remainingCalories={progress.calories.remaining}
            pace={
              pace.mealsLeft === 1
                ? "with one meal left today"
                : `about ${round(pace.perMeal)}\u00a0g a meal across ${pace.mealsLeft} more`
            }
          />
        )}

        <MealList entries={dayEntries} />

        {blank && (
          <div className="card empty">
            <h2>Meals</h2>
            <p className="mt-1">Nothing logged for {dayName(date, builtOn)}.</p>
          </div>
        )}
      </div>
    </>
  );
}
