import Link from "next/link";
import type { Goals, LogEntry, Macros } from "@/lib/types";
import {
  entriesForDate,
  goalsOn,
  microTotals,
  parseDateKey,
  round,
  scaleMacros,
  sumEntries,
  targetStatus,
  type MicroTotal,
  type TargetStatus,
} from "@/lib/nutrition";
import { breakAt } from "@/lib/foodDays";
import { TargetMark } from "@/components/DayStrip";
import { STATUS } from "@/components/TargetCalendar";
import type { TrendBreak } from "@/lib/trendWindow";
import { Caret } from "@/components/Marks";

/**
 * Every day's totals, a month to a fold. The fold's own line is that month's
 * daily average, in the same columns as the days under it, so the months read
 * down like a table of their own. It was one long scrolling box until December
 * 22, 2026. The heads stay in view down the page, each day carries the calories
 * it was held to, and a row opens its day on Today.
 */

const kcal = (n: number) => round(n).toLocaleString("en-US");

interface Day {
  date: string;
  sum: Macros;
  fiber: MicroTotal;
  sodium: MicroTotal;
  /** What the calories were held to that day. */
  goal: number;
  status?: TargetStatus;
  away: boolean;
}

/** "≥ 16" is a floor: some of the day's rows had no figure. */
function micro(m: MicroTotal) {
  if (m.recordedRows === 0) return <span className="ml-none">none</span>;
  return `${m.recordedRows < m.totalRows ? "≥\u202f" : ""}${kcal(m.total)}`;
}

export function MonthLog({
  entries,
  goals,
  breaks,
  builtOn,
  dates,
}: {
  entries: LogEntry[];
  goals: Goals;
  breaks: TrendBreak[];
  builtOn: string;
  /** Every logged day, newest first. */
  dates: string[];
}) {
  const months = new Map<string, Day[]>();
  for (const date of dates) {
    const rows = entriesForDate(entries, date);
    const sum = sumEntries(rows);
    const m = microTotals(rows);
    const day: Day = {
      date,
      sum,
      fiber: m.fiber,
      sodium: m.sodium,
      goal: goalsOn(goals, date).calories,
      status: date < builtOn ? targetStatus({ calories: sum.calories, protein: sum.protein }, goalsOn(goals, date)) : undefined,
      away: breakAt(breaks, date) !== undefined,
    };
    const key = date.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), day]);
  }

  return (
    <section className="card ml">
      <header>
        <h2>By month</h2>
        <p>The whole log. A month&rsquo;s line is its daily average.</p>
      </header>
      <p className="ml-line ml-heads" aria-hidden="true">
        <span />
        <span>kcal</span>
        <span />
        <span className="ml-swap">
          <span>Protein, g</span>
          <span>Prot.</span>
        </span>
        <span>Carbs, g</span>
        <span>Fat, g</span>
        <span>Fiber, g</span>
        <span>Sodium, mg</span>
        <span>Targets</span>
      </p>
      {[...months].map(([key, days], i) => {
        const done = days.filter((d) => d.status);
        const n = done.length;
        const avg = scaleMacros(
          done.reduce<Macros>((s, d) => ({ ...s, calories: s.calories + d.sum.calories, protein: s.protein + d.sum.protein, carbs: s.carbs + d.sum.carbs, fat: s.fat + d.sum.fat }), { calories: 0, protein: 0, carbs: 0, fat: 0 }),
          n > 0 ? 1 / n : 0,
        );
        const mean = (pick: (d: Day) => MicroTotal) => {
          const on = done.map(pick).filter((m) => m.recordedRows > 0);
          if (on.length === 0) return null;
          const v = on.reduce((s, m) => s + m.total, 0) / on.length;
          return `${on.some((m) => m.recordedRows < m.totalRows) ? "≥\u202f" : ""}${kcal(v)}`;
        };
        const both = done.filter((d) => d.status === "both").length;
        const name = (month: "long" | "short") => parseDateKey(`${key}-01`).toLocaleDateString("en-US", { month });
        const newer = [...months.keys()][i - 1];
        return (
          <details key={key} className="fold ml-month" open={i === 0}>
            <summary className="ml-line tnum">
              <h3>
                <span className="ml-swap">
                  <span>{name("long")}</span>
                  <span aria-hidden="true">{name("short")}</span>
                </span>{" "}
                {/* The year where it changes, going back. */}
                {newer?.slice(0, 4) !== key.slice(0, 4) && <small>{key.slice(0, 4)}</small>}
              </h3>
              <span>{n > 0 && kcal(avg.calories)}</span>
              <span />
              <span>{n > 0 && round(avg.protein)}</span>
              <span>{n > 0 && round(avg.carbs)}</span>
              <span>{n > 0 && round(avg.fat)}</span>
              <span>{mean((d) => d.fiber)}</span>
              <span>{mean((d) => d.sodium)}</span>
              <span>
                <b>
                  {both} of {n}
                </b>{" "}
                <span>both met</span>
              </span>
              <Caret className="fold-caret" />
            </summary>
            <table className="tnum">
              <thead className="sr-only">
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">Calories</th>
                  <th scope="col">Calorie target</th>
                  <th scope="col">Protein, g</th>
                  <th scope="col">Carbs, g</th>
                  <th scope="col">Fat, g</th>
                  <th scope="col">Fiber, g</th>
                  <th scope="col">Sodium, mg</th>
                  <th scope="col">Targets</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date} className="ml-line" data-week={parseDateKey(d.date).getDay() === 0 ? "" : undefined}>
                    <th scope="row">
                      <Link href={`/#${d.date}`} prefetch={false}>
                        <span>{parseDateKey(d.date).toLocaleDateString("en-US", { weekday: "short" })}</span>{" "}
                        {Number(d.date.slice(8))}
                      </Link>
                    </th>
                    <td>{kcal(d.sum.calories)}</td>
                    <td>of {kcal(d.goal)}</td>
                    <td className="prot">{round(d.sum.protein)}</td>
                    <td>{round(d.sum.carbs)}</td>
                    <td>{round(d.sum.fat)}</td>
                    <td>{micro(d.fiber)}</td>
                    <td>{micro(d.sodium)}</td>
                    <td>
                      <span>{d.status ? STATUS[d.status] : "Still going"}</span>
                      <TargetMark state={d.status ?? "open"} away={d.away} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        );
      })}
    </section>
  );
}
