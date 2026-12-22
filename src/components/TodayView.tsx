"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Goals, LogEntry } from "@/lib/types";
import type { Checkin, Session, TrainingBreak } from "@/lib/trainingTypes";
import { entriesForDate, loggedDates, type HitRate } from "@/lib/nutrition";
import { formatFullDay } from "@/lib/labels";
import { bodyweightSeries, weeklyAverage, type PlanMarks } from "@/lib/training";
import type { DaySession } from "@/lib/dayTraining";
import type { GoalTrend } from "@/lib/goalTrends";
import { TO_TODAY } from "@/components/Nav";
import { BodyweightChart } from "@/components/BodyweightChart";
import { Dashboard } from "@/components/Dashboard";
import { DayBar } from "@/components/DayBar";
import { FoodCharts } from "@/components/FoodCharts";
import { FoodDay } from "@/components/FoodDay";
import { GoalTrendsChart } from "@/components/GoalTrendsChart";
import { SessionCard } from "@/components/SessionCard";
import { SleepChart } from "@/components/SleepChart";
import { TargetCalendar } from "@/components/TargetCalendar";
import { TrainingSummary } from "@/components/TrainingDay";

/**
 * The two halves of the day, side by side, sharing one piece of state: which
 * day you are looking at. The board across the top is that day, its food on the
 * left and its training on the right, and the floor under it keeps the same two
 * columns. Everything above the calendar speaks for the day; the calendar, the
 * charts and the goals stand still and point at it.
 */
export function TodayView({
  entries,
  goals,
  builtOn,
  builtHour,
  hits,
  training,
  sessions,
  breaks,
  plan,
  dietBreaks,
  checkins,
  trends,
  trendsFrom,
  weightTarget,
}: {
  entries: LogEntry[];
  goals: Goals;
  builtOn: string;
  builtHour: number;
  /** Days and weeks on target, without the trips. */
  hits: { days: HitRate; weeks: HitRate };
  /** Each day's sessions against their plan, from `trainingByDay()`. */
  training: Record<string, DaySession[]>;
  /** Dates, types, deloads and weights only: the notes are in `training`. */
  sessions: Session[];
  breaks: TrainingBreak[];
  /** What both plans ask for by date, for the strip's count. */
  plan: PlanMarks;
  /* Training breaks the food column should shade — see dietBreaks(). The
     training column takes the unfiltered list, because every row in the file
     is by definition a training break. */
  dietBreaks: { start: string; end: string; label: string }[];
  checkins: Checkin[];
  trends: GoalTrend[];
  trendsFrom: string;
  weightTarget: { min: number; max: number };
}) {
  // Open on the newest day that has food in it. On a snapshot that is almost
  // always the build day, and when it isn't — a rebuild triggered by a code
  // change rather than a meal — landing on data beats landing on an empty day.
  const opening = loggedDates(entries)[0] ?? builtOn;
  const [date, setDate] = useState(opening);

  const bodyweight = useMemo(() => bodyweightSeries(checkins, sessions), [checkins, sessions]);
  const average = useMemo(
    () => weeklyAverage(bodyweight).find((p) => p.date === date)?.lbs,
    [bodyweight, date],
  );

  // Don't walk forward past the snapshot, or past the last logged day if the
  // log somehow runs ahead of the build.
  const last = useMemo(
    () => [...entries, ...sessions, ...checkins].reduce((d, x) => (x.date > d ? x.date : d), builtOn),
    [entries, sessions, checkins, builtOn],
  );
  const done = training[date] ?? [];

  // The address says which day is open, so Back returns to it, and a day on
  // History links here as `/#2026-12-14`.
  useLayoutEffect(() => {
    const read = () => {
      const day = location.hash.slice(1);
      if (/^\d{4}-\d\d-\d\d$/.test(day) && day <= last) setDate(day);
    };
    const back = () => setDate(opening);
    read();
    window.addEventListener("hashchange", read);
    window.addEventListener(TO_TODAY, back);
    return () => {
      window.removeEventListener("hashchange", read);
      window.removeEventListener(TO_TODAY, back);
    };
  }, [last, opening]);
  const arrived = useRef(false);
  useEffect(() => {
    if (arrived.current) history.replaceState(null, "", date === opening ? location.pathname : `#${date}`);
    arrived.current = true;
  }, [date, opening]);

  // A day with a session has its card over the calendar and a day without has
  // none, so a pick used to move the calendar up to a screen away. The page now
  // scrolls by whatever the picked square moved.
  const picked = useRef<{ square: HTMLElement; top: number } | null>(null);
  const pick = (to: string, square: HTMLElement) => {
    if (to === date) return;
    picked.current = { square, top: square.getBoundingClientRect().top };
    setDate(to);
  };
  useLayoutEffect(() => {
    if (!picked.current) return;
    const { square, top } = picked.current;
    picked.current = null;
    window.scrollBy({ top: square.getBoundingClientRect().top - top, behavior: "instant" });
  }, [date]);

  const summary = (
    <TrainingSummary
      done={done}
      sessions={sessions}
      breaks={breaks}
      plan={plan}
      checkins={checkins}
      average={average}
      date={date}
      today={builtOn}
    />
  );

  // On a phone the two columns are `contents`, so their blocks become one list
  // and the `order-*` classes set it: the figures, the calendar, the meals, the
  // charts, then training. At `lg` each column is its own stack, so nothing in
  // one waits for the other. The training summary is on the board at `lg` and
  // heads the training on a phone, so it is rendered in both places and CSS
  // shows one.
  //
  // `min-w-0` on each column is load-bearing, not tidying. A grid item defaults
  // to `min-width: auto`, so it refuses to shrink below its widest unbreakable
  // content — a set like "260 × 5", a week-strip tick — and instead widens its
  // track. On a 430 px phone that made both columns 466 px and scrolled the
  // whole page sideways, including the header.
  return (
    <div className="iron today">
      <div className="board" id="day">
        <div className="iron-in">
          <DayBar date={date} builtOn={builtOn} horizon={last} onDateChange={setDate} />
          <div className="day">
            <FoodDay entries={entriesForDate(entries, date)} goals={goals} date={date} today={builtOn} />
            <div className="max-lg:hidden tday-side">{summary}</div>
          </div>
        </div>
      </div>

      <div className="floor">
        <div className="iron-in">
          <div className="halves">
            <div>
              <Dashboard
                entries={entries}
                goals={goals}
                builtOn={builtOn}
                builtHour={builtHour}
                hits={hits}
                date={date}
              />
              <div className="order-4 grows min-w-0">
                <FoodCharts entries={entries} goals={goals} builtOn={builtOn} breaks={dietBreaks} date={date} />
              </div>
            </div>
            <div>
              <div className="card tday-card order-6 lg:hidden">{summary}</div>
              {done.length > 0 && (
                <div className="order-6 min-w-0 space-y-5 lg:space-y-6">
                  {done.map((s) => (
                    <SessionCard key={s.type} session={s} />
                  ))}
                </div>
              )}
              <div className="order-7 min-w-0">
                <GoalTrendsChart trends={trends} windowStart={trendsFrom} today={builtOn} />
              </div>
              <div className="order-2 grows min-w-0">
                <TargetCalendar
                  entries={entries}
                  goals={goals}
                  builtOn={builtOn}
                  breaks={dietBreaks}
                  selected={date}
                  onSelect={pick}
                />
              </div>
              {bodyweight.length > 0 && (
                <div className="order-5 grows min-w-0">
                  <BodyweightChart points={bodyweight} target={weightTarget} breaks={dietBreaks} today={builtOn} date={date} />
                </div>
              )}
              <div className="order-8 grows min-w-0">
                <SleepChart checkins={checkins} breaks={dietBreaks} today={builtOn} date={date} />
              </div>
            </div>
          </div>
          <p className="iron-foot">Read-only, as of {formatFullDay(builtOn)}.</p>
        </div>
      </div>
    </div>
  );
}
