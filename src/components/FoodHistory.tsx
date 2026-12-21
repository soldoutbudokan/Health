"use client";

import { useMemo } from "react";
import type { Goals, LogEntry } from "@/lib/types";
import {
  addDays,
  entriesForDate,
  goalsOn,
  loggedDates,
  microTotals,
  sumEntries,
} from "@/lib/nutrition";
import { formatFullDay } from "@/lib/labels";
import type { BodyweightPoint } from "@/lib/training";
import { recentByDay } from "@/lib/trendWindow";
import { TrendChart, type TrendBreak, type TrendPoint } from "@/components/TrendChart";
import { BodyweightChart } from "@/components/BodyweightChart";
import { TargetCalendar } from "@/components/TargetCalendar";

interface Props {
  entries: LogEntry[];
  goals: Goals;
  /** Local calendar date of the build. Stands in for "today". */
  builtOn: string;
  /** Bodyweight readings: training-file data that renders with the food. */
  bodyweight: BodyweightPoint[];
  /** Where the cut stops, shaded on the bodyweight chart. */
  weightTarget: { min: number; max: number };
  /** Shaded on the trend charts, so a week away doesn't read as a collapse. */
  breaks: TrendBreak[];
  /** The day being looked at, ringed on the calendar. */
  date: string;
  onDateChange: (date: string) => void;
}

/**
 * The food's standing history: the target calendar, the four trend charts and
 * bodyweight. None of it moves with the selected day, apart from the ring on
 * the calendar.
 *
 * On a wide screen it sits under the training column, which ends early. The
 * owner agreed to that on December 21, 2026; before then it all ran down the
 * food column beside an empty half page. On a phone the order is unchanged,
 * calendar above the meals and charts below them. See `TodayView`.
 *
 * The trends cover the whole log, in weekly averages up to about a month ago
 * and in days since. Every slot is kept, including the days with nothing in
 * them: a gap is the point, and the break shading tells a trip from a lapse.
 */
export function FoodHistory({
  entries,
  goals,
  builtOn,
  bodyweight,
  weightTarget,
  breaks,
  date,
  onDateChange,
}: Props) {
  const dates = useMemo(() => loggedDates(entries), [entries]);
  const horizon = dates[0] && dates[0] > builtOn ? dates[0] : builtOn;

  const trend = useMemo(() => {
    const cal: TrendPoint[] = [];
    const prot: TrendPoint[] = [];
    const fiber: TrendPoint[] = [];
    const sodium: TrendPoint[] = [];
    const first = dates[dates.length - 1];
    if (!first) return { cal, prot, fiber, sodium };
    for (let d = first; d <= horizon; d = addDays(d, 1)) {
      const es = entriesForDate(entries, d);
      const t = sumEntries(es);
      cal.push({
        date: d,
        value: t.calories,
        logged: es.length > 0,
        goal: goalsOn(goals, d).calories,
      });
      prot.push({ date: d, value: t.protein, logged: es.length > 0 });
      // Micros key off recordedRows, not on the day having entries: a day
      // where nothing recorded sodium is an empty slot, not a zero-sodium
      // day, and a day where only some rows did is a floor.
      const m = microTotals(es);
      for (const [pts, mt] of [
        [fiber, m.fiber],
        [sodium, m.sodium],
      ] as const) {
        pts.push({
          date: d,
          value: mt.total,
          logged: mt.recordedRows > 0,
          partial: mt.recordedRows < mt.totalRows,
        });
      }
    }
    return {
      cal: recentByDay(cal, breaks, horizon),
      prot: recentByDay(prot, breaks, horizon),
      fiber: recentByDay(fiber, breaks, horizon),
      sodium: recentByDay(sodium, breaks, horizon),
    };
  }, [entries, dates, horizon, goals, breaks]);

  return (
    <>
      <div className="order-2 min-w-0">
        <TargetCalendar
          entries={entries}
          goals={goals}
          builtOn={builtOn}
          breaks={breaks}
          selected={date}
          onSelect={onDateChange}
        />
      </div>

      <div className="order-4 min-w-0 space-y-6">
        {/* One chart a reading, never one with two y-axes. */}
        <div className="grid gap-3 sm:grid-cols-2">
          <TrendChart
            title="Calories"
            unit="kcal"
            points={trend.cal}
            color="var(--series-carbs)"
            today={builtOn}
            breaks={breaks}
          />
          <TrendChart
            title="Protein"
            unit="g"
            points={trend.prot}
            color="var(--series-protein)"
            today={builtOn}
            band={{ min: goals.proteinMin, max: goals.proteinMax }}
            breaks={breaks}
          />
          {/* Fiber and sodium sit under the two above rather than beside them
              because they are read second and are the weaker data: both are
              summed over only the rows that record them, so a hatched bar is a
              floor. Fiber takes the third macro slot — the one the two charts
              above leave free — and sodium takes the neutral ink on purpose,
              because goals.json sets no sodium target and a saturated series
              colour on an unscored reading implies one. */}
          <TrendChart
            title="Fiber"
            unit="g"
            points={trend.fiber}
            color="var(--series-fat)"
            today={builtOn}
            goal={goals.fiber}
            breaks={breaks}
          />
          <TrendChart
            title="Sodium"
            unit="mg"
            points={trend.sodium}
            color="var(--text-secondary)"
            today={builtOn}
            caption="no target set"
            breaks={breaks}
          />
        </div>

        {/* Bodyweight is the diet's slow output, so it charts with the food. */}
        {bodyweight.length > 0 && (
          <BodyweightChart points={bodyweight} target={weightTarget} today={builtOn} height={130} />
        )}

        <p className="pb-2 text-center text-xs leading-relaxed text-muted">
          <span>Read-only snapshot of {formatFullDay(builtOn)}.</span>
        </p>
      </div>
    </>
  );
}
