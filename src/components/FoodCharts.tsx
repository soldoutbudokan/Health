"use client";

import { useMemo } from "react";
import type { Goals, LogEntry } from "@/lib/types";
import {
  addDays,
  entriesForDate,
  goalsOn,
  loggedDates,
  microTotals,
  round,
  sumEntries,
} from "@/lib/nutrition";
import { breakAt } from "@/lib/foodDays";
import { dateRange, formatDay, monthDay } from "@/lib/labels";
import { recentByDay } from "@/lib/trendWindow";
import { useScrub } from "@/lib/useScrub";
import type { TrendBreak, TrendPoint } from "@/components/TrendChart";

/**
 * The food's history: calories, protein, fiber and sodium, a row each on one
 * shared run of days, never two measures on one scale. Four cards until
 * December 22, 2026, each with its own axis, its own break shading and its own
 * 60 buttons. Here one line runs down through all four and the figures beside
 * the names are the ones it stands on. It starts on the page's selected day; a
 * hover, a tap, a drag or the arrow keys move it, and that never changes the day.
 *
 * It covers the whole log, in weekly averages up to about a month ago and in
 * days since (`recentByDay()`). An average gets a wider bar than a day. Every
 * slot is kept, including the days with nothing in them: a gap is the point, and
 * the shading tells a trip from a lapse.
 */

type Key = "calories" | "protein" | "fiber" | "sodium";

const H = 88;
/** How many days wide a week's bar is, and the gap where the days take over. */
const WEEK_W = 1.6;
const SPLIT_W = 1.5;
/** How much of a slot its bar fills. */
const FILL = 0.74;

const count = (n: number) => round(n).toLocaleString("en-US");

export function FoodCharts({
  entries,
  goals,
  builtOn,
  breaks,
  date,
}: {
  entries: LogEntry[];
  goals: Goals;
  /** Local calendar date of the build. Stands in for "today". */
  builtOn: string;
  breaks: TrendBreak[];
  /** The page's selected day, where the line stands until it is moved. */
  date: string;
}) {
  const dates = useMemo(() => loggedDates(entries), [entries]);
  const horizon = dates[0] && dates[0] > builtOn ? dates[0] : builtOn;

  const series = useMemo(() => {
    const out: Record<Key, TrendPoint[]> = { calories: [], protein: [], fiber: [], sodium: [] };
    const first = dates[dates.length - 1];
    if (!first) return out;
    for (let d = first; d <= horizon; d = addDays(d, 1)) {
      const es = entriesForDate(entries, d);
      const t = sumEntries(es);
      const logged = es.length > 0;
      out.calories.push({ date: d, value: t.calories, logged, goal: goalsOn(goals, d).calories });
      out.protein.push({ date: d, value: t.protein, logged });
      // Micros key off recordedRows, not on the day having entries: a day
      // where nothing recorded sodium is an empty slot, not a zero-sodium
      // day, and a day where only some rows did is a floor.
      const m = microTotals(es);
      for (const key of ["fiber", "sodium"] as const) {
        const mt = m[key];
        out[key].push({
          date: d,
          value: mt.total,
          logged: mt.recordedRows > 0,
          partial: mt.recordedRows < mt.totalRows,
        });
      }
    }
    for (const key of Object.keys(out) as Key[]) out[key] = recentByDay(out[key], breaks, horizon);
    return out;
  }, [entries, dates, horizon, goals, breaks]);

  // Every row shares the calories' slots.
  const slots = useMemo(() => {
    const points = series.calories;
    const weekly = points.filter((p) => p.end !== undefined).length;
    const split = weekly > 0 && weekly < points.length ? SPLIT_W : 0;
    const total = weekly * WEEK_W + split + (points.length - weekly);
    let at = 0;
    return points.map((p, i) => {
      if (i === weekly) at += split;
      const w = p.end ? WEEK_W : 1;
      const slot = { x: (at / total) * 100, w: (w / total) * 100 };
      at += w;
      return slot;
    });
  }, [series]);

  const points = series.calories;
  const rest = Math.max(
    0,
    points.findIndex((p) => date >= p.date && date <= (p.end ?? p.date)),
  );
  const { at, live, bind } = useScrub(
    slots.map((s) => (s.x + s.w / 2) / 100),
    rest,
    date,
  );

  if (points.length === 0) return null;

  const weekly = points.filter((p) => p.end !== undefined).length;
  const here = points[at];
  const awayAt = (p: TrendPoint) =>
    breaks.find((b) => p.date >= b.start && (p.end ?? p.date) <= b.end) ?? (p.end ? undefined : breakAt(breaks, p.date));
  const away = awayAt(here);

  // A break covers the slots that fall inside it, and a run of them is one band.
  const bands: { x: number; w: number; label: string }[] = [];
  points.forEach((p, i) => {
    const b = awayAt(p);
    if (!b) return;
    const last = bands[bands.length - 1];
    if (i > 0 && awayAt(points[i - 1]) === b && last) last.w = slots[i].x + slots[i].w - last.x;
    else bands.push({ x: slots[i].x, w: slots[i].w, label: b.label });
  });

  const rows: { key: Key; name: string; unit: string; color: string; min?: number; max?: number }[] = [
    { key: "calories", name: "Calories", unit: "kcal", color: "var(--series-carbs)" },
    { key: "protein", name: "Protein", unit: "g", color: "var(--series-protein)", min: goals.proteinMin, max: goals.proteinMax },
    { key: "fiber", name: "Fiber", unit: "g", color: "var(--series-fat)", min: goals.fiber },
    // The neutral ink on purpose: goals.json sets no sodium target, and a
    // saturated colour on an unscored reading implies one.
    { key: "sodium", name: "Sodium", unit: "mg", color: "var(--text-muted)" },
  ];

  // A day with no food says so once, by its name, and not on every row.
  const reading = (p: TrendPoint, unit: string) =>
    p.logged ? `${p.partial ? "at least " : ""}${count(p.value)} ${unit}` : here.logged ? "not recorded" : "";
  const when = here.end ? `${dateRange(here.date, here.end)}, averaged` : formatDay(here.date, builtOn);
  const also = [!here.logged && "nothing logged", away?.label].filter(Boolean).join(", ");

  return (
    <section className="card fc">
      <header>
        <h2>Day by day</h2>
        <p className="tnum" data-live={live ? "" : undefined}>
          {when}
          {also && <span>, {also}</span>}
        </p>
      </header>

      <div className="fc-plots">
        {weekly > 0 && weekly < points.length && (
          <p className="fc-parts" aria-hidden="true">
            <span>
              Weekly<i> averages</i>
            </span>
            <span style={{ left: `${slots[weekly].x}%` }}>By day</span>
          </p>
        )}

        {rows.map((r) => (
          <Row
            key={r.key}
            {...{ name: r.name, color: r.color, min: r.min, max: r.max }}
            points={series[r.key]}
            slots={slots}
            bands={bands}
            at={at}
            live={live}
            value={reading(series[r.key][at], r.unit)}
          />
        ))}

        <div
          {...bind}
          className="fc-scrub"
          aria-label="The food’s history. The arrow keys move a day at a time."
          aria-valuetext={
            [when, also].filter(Boolean).join(", ") +
            (here.logged
              ? `: ${rows.map((r) => `${r.name.toLowerCase()} ${reading(series[r.key][at], r.unit)}`).join(", ")}`
              : "")
          }
        />

        <p className="fc-dates" aria-hidden="true">
          <span>{monthDay(dates[dates.length - 1])}</span>
          {weekly > 0 && weekly < points.length && (
            <span style={{ left: `${slots[weekly].x}%` }}>{monthDay(points[weekly].date)}</span>
          )}
          <span>{monthDay(horizon)}</span>
        </p>
      </div>

      <ul className="legend">
        <li>
          <i className="fc-key-line" />
          Target
        </li>
        <li>
          <i className="fc-key-away" />
          Away
        </li>
        <li>
          <i className="fc-key-floor" />
          At least this much: some items had no figure
        </li>
      </ul>
    </section>
  );
}

/** How many slots a four-figure label runs over on a phone. */
const LABEL_SLOTS = 8;

/** The stretch of a run whose tallest bar is the shortest, for a label to sit on. */
function lowest(points: TrendPoint[], run: { first: number; last: number }): { first: number; high: number } {
  let best = { first: run.first, high: Infinity };
  for (let i = run.first; i + LABEL_SLOTS - 1 <= run.last; i++) {
    const high = Math.max(...points.slice(i, i + LABEL_SLOTS).map((p) => p.value));
    if (high < best.high) best = { first: i, high };
  }
  return best;
}

/** One measure's bars, with its target drawn over them and printed where the line ends. */
function Row({
  name,
  color,
  min,
  max,
  points,
  slots,
  bands,
  at,
  live,
  value,
}: {
  name: string;
  color: string;
  /** The line, or the floor of the band. Calories carry a goal a day instead. */
  min?: number;
  max?: number;
  points: TrendPoint[];
  slots: { x: number; w: number }[];
  /** The stretches away, shaded behind the bars. */
  bands: { x: number; w: number; label: string }[];
  /** The slot the line stands on, and whether something is moving it. */
  at: number;
  live: boolean;
  value: string;
}) {
  // Runs of slots with the same goal, each its own flat piece of the line.
  const runs: { goal: number; first: number; last: number }[] = [];
  points.forEach((p, i) => {
    const goal = p.goal ?? min;
    if (goal === undefined) return;
    const run = runs[runs.length - 1];
    if (run && run.goal === goal && run.last === i - 1) run.last = i;
    else runs.push({ goal, first: i, last: i });
  });
  const last = runs[runs.length - 1];
  // A record day doesn't touch the top edge.
  const top = Math.max(...points.map((p) => p.value), ...runs.map((r) => r.goal), max ?? 0, 1) * 1.08;
  const y = (v: number) => H - (v / top) * H;
  const from = (i: number) => slots[i].x;
  const to = (i: number) => slots[i].x + slots[i].w;
  // The long plateau that isn't today's goal gets its own figure, over whichever
  // stretch of it has the lowest bars.
  const plateau = runs.filter((r) => last && r.goal !== last.goal && r.last - r.first >= 9).at(-1);
  const label = plateau && lowest(points, plateau);

  return (
    <div className="fc-row">
      <p className="tnum">
        <span>{name}</span>
        <b>{value}</b>
      </p>
      <div className="fc-plot" style={{ height: H }}>
        <svg width="100%" height={H} aria-hidden="true">
          {bands.map((b) => (
            <rect key={b.x} x={`${b.x}%`} width={`${b.w}%`} height={H} fill="var(--away)" />
          ))}
          {/* Behind the bars, so it lands on one. */}
          <line
            className="fc-line"
            data-live={live ? "" : undefined}
            x1={`${slots[at].x + slots[at].w / 2}%`}
            x2={`${slots[at].x + slots[at].w / 2}%`}
            y1="0"
            y2={H}
          />
          {max !== undefined && min !== undefined && (
            <rect x="0" width="100%" y={y(max)} height={y(min) - y(max)} fill={color} opacity="0.2" />
          )}
          {points.map((p, i) => {
            const x = `${slots[i].x + (slots[i].w * (1 - FILL)) / 2}%`;
            const w = `${slots[i].w * FILL}%`;
            // An empty slot shows where a day is missing, so it doesn't look like zero.
            if (!p.logged) return <rect key={p.date} x={x} width={w} y={H - 2} height="2" fill="var(--track)" />;
            const h = Math.max(H - y(p.value), 2);
            return p.partial ? (
              <g key={p.date} fill={color}>
                <rect x={x} width={w} y={H - h} height={h} opacity="0.38" />
                <rect x={x} width={w} y={H - h} height="2" />
              </g>
            ) : (
              <rect key={p.date} x={x} width={w} y={H - h} height={h} rx="1" fill={color} />
            );
          })}
          <line x1="0" x2="100%" y1={H - 0.5} y2={H - 0.5} stroke="var(--baseline)" />
          {runs.map((r, i) => (
            <g key={r.first} className="fc-goal">
              <line x1={`${from(r.first)}%`} x2={`${to(r.last)}%`} y1={y(r.goal)} y2={y(r.goal)} />
              {/* The riser, where one goal follows straight on another. */}
              {i > 0 && runs[i - 1].last === r.first - 1 && (
                <>
                  <line x1={`${to(runs[i - 1].last)}%`} x2={`${from(r.first)}%`} y1={y(runs[i - 1].goal)} y2={y(runs[i - 1].goal)} />
                  <line x1={`${from(r.first)}%`} x2={`${from(r.first)}%`} y1={y(runs[i - 1].goal)} y2={y(r.goal)} />
                </>
              )}
            </g>
          ))}
        </svg>
        {plateau && label && (
          <span
            className="fc-plateau tnum"
            style={{ left: `${from(label.first)}%`, top: y(Math.max(plateau.goal, label.high)) }}
          >
            {count(plateau.goal)}
          </span>
        )}
        {last && (
          <span className="fc-target tnum" style={{ top: y(last.goal) }}>
            {count(last.goal)}
          </span>
        )}
      </div>
    </div>
  );
}
