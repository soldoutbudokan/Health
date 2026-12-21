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
  microTotals,
  proteinPace,
  rollingAverage,
  round,
  sumEntries,
} from "@/lib/nutrition";
import { formatDay } from "@/lib/labels";
import { BUILTIN_FOODS, suggestGapClosers } from "@/lib/search";
import { CalorieRing, MacroSplit, Micros, ProteinRing } from "@/components/Meters";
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
  /** Computed server-side, because `proteinStreak` reads the clock. */
  streak: number;
  /** Days and weeks on target, outside the diet breaks and with them. Also
      server-side: which day is unfinished depends on the clock. */
  hits: Record<"home" | "all", { days: HitRate; weeks: HitRate }>;
  /** The day being looked at. Owned by `TodayView`, shared with training. */
  date: string;
  onDateChange: (date: string) => void;
}

const pct = (r: HitRate) => (r.of > 0 ? `${Math.round((r.hit / r.of) * 100)}%` : "—");

/**
 * The day's food: rings, tiles, what would close the gap, and the meals. The
 * standing history beside it is `FoodHistory`. Every number on it is derived
 * from props: there is no store, no fetch and no write path, and the only state
 * is which day you are looking at.
 *
 * Nothing here reads the clock. "Today" is `builtOn`, threaded down from the
 * server component, because a page pre-rendered on the build machine and then
 * hydrated in a browser has to produce the same markup twice, and the clock is
 * the one thing guaranteed to have moved in between. Nor can this build know
 * about anything that happened after it.
 *
 * It returns two blocks rather than one, so that on a phone the calendar can
 * sit between them. See `TodayView` for the order.
 */
export function Dashboard({
  entries,
  goals,
  builtOn,
  builtHour,
  streak,
  hits,
  date,
  onDateChange,
}: Props) {
  const dates = useMemo(() => loggedDates(entries), [entries]);

  // Don't walk forward past the snapshot, or past the last logged day if the
  // log somehow runs ahead of the build.
  const horizon = dates[0] && dates[0] > builtOn ? dates[0] : builtOn;
  const atHorizon = date >= horizon;
  const isSnapshotDay = date === builtOn;

  const dayEntries = useMemo(() => entriesForDate(entries, date), [entries, date]);
  const totals = useMemo(() => sumEntries(dayEntries), [dayEntries]);
  const micros = useMemo(() => microTotals(dayEntries), [dayEntries]);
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
    () =>
      suggestGapClosers(
        BUILTIN_FOODS,
        progress.protein.toMin,
        progress.calories.remaining,
      ),
    [progress.protein.toMin, progress.calories.remaining],
  );

  const { avg: avg7, loggedDays: logged7 } = useMemo(
    () => rollingAverage(entries, date, 7),
    [entries, date],
  );
  // The average's target is the mean of the same days' goals.
  const goal7 = useMemo(
    () => goalsOver(goals, dates.filter((d) => d <= date && d > addDays(date, -7))).calories,
    [goals, dates, date],
  );

  return (
    <>
      <div className="order-1 min-w-0 space-y-6">
        {/* Date bar — navigation only. Nothing on this page changes the log. */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onDateChange(addDays(date, -1))}
            aria-label="Previous day"
            className="rounded-lg border border-hairline px-2.5 py-1.5 text-ink-2 hover:bg-surface-2"
          >
            ‹
          </button>
          <h1 className="text-2xl font-bold leading-none">{formatDay(date, builtOn)}</h1>
          <button
            onClick={() => onDateChange(addDays(date, 1))}
            disabled={atHorizon}
            aria-label="Next day"
            className="rounded-lg border border-hairline px-2.5 py-1.5 text-ink-2 hover:bg-surface-2 disabled:opacity-30"
          >
            ›
          </button>
          {!isSnapshotDay && (
            <button
              onClick={() => onDateChange(builtOn)}
              className="rounded-lg px-2 py-1.5 text-sm font-medium text-protein hover:bg-surface-2"
            >
              Today
            </button>
          )}

          {/* Stepping a day at a time is fine for a run of consecutive days and
              useless for a log with gaps in it, so the logged days are also a
              list you can jump straight into. */}
          {dates.length > 1 && (
            <label className="ml-auto flex items-center gap-1.5 text-xs text-muted">
              Jump to
              <select
                value={dates.includes(date) ? date : ""}
                onChange={(e) => e.target.value && onDateChange(e.target.value)}
                className="rounded-lg border border-hairline bg-surface-2 px-2 py-1.5 text-xs text-ink outline-none"
              >
                {!dates.includes(date) && (
                  <option value="">{formatDay(date, builtOn)} · nothing logged</option>
                )}
                {dates.map((d) => (
                  <option key={d} value={d}>
                    {formatDay(d, builtOn)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Hero meters */}
        <section className="card p-5">
          {/* A narrower gap on phones is what keeps the two rings side by side
              there; at gap-8 the pair no longer fits 430 px and wraps into a
              column twice as tall. */}
          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-around sm:gap-8">
            <CalorieRing consumed={totals.calories} goal={dayGoals.calories} />
            <ProteinRing
              consumed={totals.protein}
              min={goals.proteinMin}
              max={goals.proteinMax}
            />
          </div>
          <div className="mt-5 border-t border-hairline pt-4">
            <MacroSplit
              protein={totals.protein}
              carbs={totals.carbs}
              fat={totals.fat}
            />
          </div>
          {dayEntries.length > 0 && (
            <div className="mt-4 border-t border-hairline pt-4">
              <Micros
                fiber={micros.fiber}
                sugar={micros.sugar}
                sodium={micros.sodium}
                fiberGoal={goals.fiber}
              />
            </div>
          )}
        </section>

        {/* KPI row. Back to two across at lg, where the dashboard shares the
            page with the training column and three-across tiles would be
            crushed. */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
          {isSnapshotDay ? (
            <StatTile
              label="Protein pace"
              value={progress.protein.toMin === 0 ? "Done" : `${round(pace.perMeal)}g`}
              unit={progress.protein.toMin === 0 ? undefined : "/ meal"}
              hint={pace.label}
              tone={progress.protein.toMin === 0 ? "good" : "neutral"}
            />
          ) : (
            /* Pacing a day that is already over is meaningless, so a finished
               day reports what it finished on instead. */
            <StatTile
              label="Protein result"
              value={progress.protein.toMin === 0 ? "Met" : `${round(progress.protein.toMin)}g`}
              unit={progress.protein.toMin === 0 ? undefined : "short"}
              hint={`Finished on ${round(totals.protein)}g of ${goals.proteinMin}g`}
              tone={progress.protein.toMin === 0 ? "good" : "neutral"}
            />
          )}
          <StatTile
            label="Protein streak"
            value={streak}
            unit={streak === 1 ? "day" : "days"}
            hint={
              streak === 0
                ? `Hit ${goals.proteinMin}g to start one`
                : "Consecutive days at target"
            }
            tone={streak >= 3 ? "good" : "neutral"}
          />
          <StatTile
            label="Avg kcal · 7d"
            value={logged7 > 0 ? round(avg7.calories).toLocaleString() : "—"}
            hint={
              logged7 > 0
                ? `Over ${logged7} logged day${logged7 === 1 ? "" : "s"} · target ${round(goal7).toLocaleString()}`
                : "No days logged yet"
            }
            tone={
              logged7 > 0 && Math.abs(avg7.calories - goal7) <= 200
                ? "good"
                : "neutral"
            }
          />
          <StatTile
            label="Avg protein · 7d"
            value={logged7 > 0 ? round(avg7.protein) : "—"}
            unit={logged7 > 0 ? "g" : undefined}
            hint={
              logged7 > 0
                ? `Over ${logged7} logged day${logged7 === 1 ? "" : "s"} · target ${goals.proteinMin}–${goals.proteinMax}g`
                : "No days logged yet"
            }
            tone={logged7 > 0 && avg7.protein >= goals.proteinMin ? "good" : "neutral"}
          />
          {/* Standing, like the streak: they ignore the selected day, and the
              build day, which isn't over. The lead figure leaves the diet breaks
              out, since a trip isn't a day the targets were set for. */}
          <StatTile
            label="Days on target"
            value={pct(hits.home.days)}
            hint={`${hits.home.days.hit} of ${hits.home.days.of} at or under the day's kcal goal and ${goals.proteinMin}g+ · ${pct(hits.all.days)} counting breaks`}
          />
          <StatTile
            label="Weeks on target"
            value={pct(hits.home.weeks)}
            hint={`${hits.home.weeks.hit} of ${hits.home.weeks.of} on weekly averages · ${hits.all.weeks.hit} of ${hits.all.weeks.of} counting breaks`}
          />
        </div>

      </div>

      <div className="order-3 min-w-0 space-y-6">
        {/* Gap closers — only when there's actually a gap to close. */}
        {progress.protein.toMin > 0 && dayEntries.length > 0 && (
          <GapClosers
            foods={gapClosers}
            needProtein={progress.protein.toMin}
            remainingCalories={progress.calories.remaining}
          />
        )}

        <MealList entries={dayEntries} />

        {dayEntries.length === 0 && (
          <div className="card p-8 text-center">
            <p className="text-sm text-ink-2">
              Nothing logged for {formatDay(date, builtOn).toLowerCase()}.
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">
              {dates.length === 0
                ? "The log is empty. It lives in data/log.csv — once there are rows in it, this page fills in on the next build."
                : "Days are added by editing data/log.csv and pushing; the site rebuilds from the file."}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
