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
import { dateRange, formatDay } from "@/lib/labels";
import { useScrub } from "@/lib/useScrub";
import { TrendDates, TrendParts, TrendTicks } from "@/components/TrendAxis";
import { awayAt, awayBands, recentByDay, slotsFor, type Slot, type TrendBreak, type TrendPoint } from "@/lib/trendWindow";

/**
 * The food's history: calories, protein, fiber and sodium, a row each on one
 * shared run of days, never two measures on one scale. Four cards until
 * December 22, 2026, each with its own axis, its own break shading and its own
 * 60 buttons. Here one line runs down through all four and the figures beside
 * the names are the ones it stands on. It starts on the page's selected day; a
 * hover, a tap, a drag or the arrow keys move it, and that never changes the day.
 *
 * On Today it covers the whole log, in weekly averages up to about a month ago
 * and in days since (`recentByDay()`). An average gets a wider bar than a day.
 * History gives it a window, reads the window's averages while nothing is
 * pointed at, and draws a bar a day where the screen has room. Every slot is
 * kept, including the days with nothing in them: a gap is the point, and the
 * shading tells a trip from a lapse.
 *
 * Heights are shares of the plot, because the card grows to end level with the
 * column beside it (`.halves`).
 */

type Key = "calories" | "protein" | "fiber" | "sodium";

/** How much of a slot its bar fills. */
const FILL = 0.74;

const count = (n: number) => round(n).toLocaleString("en-US");

export function FoodCharts({
  entries,
  goals,
  builtOn,
  breaks,
  date,
  from,
  to,
  every = false,
}: {
  entries: LogEntry[];
  goals: Goals;
  /** Local calendar date of the build. Stands in for "today". */
  builtOn: string;
  breaks: TrendBreak[];
  /** The page's selected day, where the line stands until it is moved. Without one the figures are averages. */
  date?: string;
  /** The first and last day drawn. The whole log, without them. */
  from?: string;
  to?: string;
  /** A bar for every day, however many there are. */
  every?: boolean;
}) {
  const dates = useMemo(() => loggedDates(entries), [entries]);
  const horizon = to ?? (dates[0] && dates[0] > builtOn ? dates[0] : builtOn);
  const first = from ?? dates[dates.length - 1];

  const daily = useMemo(() => {
    const out: Record<Key, TrendPoint[]> = { calories: [], protein: [], fiber: [], sodium: [] };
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
    return out;
  }, [entries, first, horizon, goals]);

  const series = useMemo(() => {
    if (every) return daily;
    const out = { ...daily };
    for (const key of Object.keys(out) as Key[]) out[key] = recentByDay(out[key], breaks, horizon);
    return out;
  }, [daily, every, breaks, horizon]);

  // Every row shares the calories' slots.
  const points = series.calories;
  const slots = useMemo(() => slotsFor(points), [points]);
  const rest = Math.max(
    0,
    date ? points.findIndex((p) => date >= p.date && date <= (p.end ?? p.date)) : points.length - 1,
  );
  const { at, live, bind } = useScrub(
    slots.map((s) => (s.x + s.w / 2) / 100),
    rest,
    date ?? `${first} ${horizon}`,
  );

  if (points.length === 0) return null;

  const here = points[at];
  /** Nothing is pointed at and no day is selected, so the figures cover the window. */
  const averaged = !live && !date;
  const away = awayAt(breaks, here);
  const bands = awayBands(points, slots, breaks);

  const rows: { key: Key; name: string; unit: string; color: string; min?: number; max?: number }[] = [
    { key: "calories", name: "Calories", unit: "kcal", color: "var(--series-carbs)" },
    { key: "protein", name: "Protein", unit: "g", color: "var(--series-protein)", min: goals.proteinMin, max: goals.proteinMax },
    { key: "fiber", name: "Fiber", unit: "g", color: "var(--series-fat)", min: goals.fiber },
    // The neutral ink on purpose: goals.json sets no sodium target, and a
    // saturated colour on an unscored reading implies one.
    { key: "sodium", name: "Sodium", unit: "mg", color: "var(--text-muted)" },
  ];

  /** Over the days that have a figure. */
  const mean = (key: Key) => {
    const on = daily[key].filter((p) => p.logged);
    return on.length > 0 ? on.reduce((s, p) => s + p.value, 0) / on.length : undefined;
  };
  const reading = (key: Key, unit: string) => {
    if (averaged) {
      const m = mean(key);
      if (m === undefined) return "not recorded";
      return `${daily[key].some((p) => p.logged && p.partial) ? "at least " : ""}${count(m)} ${unit}`;
    }
    const p = series[key][at];
    // A day with no food says so once, by its name, and not on every row.
    return p.logged ? `${p.partial ? "at least " : ""}${count(p.value)} ${unit}` : here.logged ? "not recorded" : "";
  };
  const when = averaged
    ? `Averages, ${dateRange(first, horizon)}`
    : here.end
      ? `${dateRange(here.date, here.end)}, averaged`
      : formatDay(here.date, builtOn);
  const also = averaged ? "" : [!here.logged && "nothing logged", away?.label].filter(Boolean).join(", ");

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
        <TrendParts points={points} slots={slots} />

        {rows.map((r) => (
          <Row
            key={r.key}
            {...{ name: r.name, color: r.color, min: r.min, max: r.max }}
            mean={r.key === "sodium" ? mean(r.key) : undefined}
            points={series[r.key]}
            slots={slots}
            bands={bands}
            at={averaged ? undefined : at}
            live={live}
            figures={every && points.length <= 14}
            value={reading(r.key, r.unit)}
          />
        ))}

        <div
          {...bind}
          className="fc-scrub"
          aria-label="The food’s history. The arrow keys move a day at a time."
          aria-valuetext={
            [when, also].filter(Boolean).join(", ") +
            (here.logged
              ? `: ${rows.map((r) => `${r.name.toLowerCase()} ${reading(r.key, r.unit)}`).join(", ")}`
              : "")
          }
        />

        {every ? <TrendTicks points={points} slots={slots} /> : <TrendDates points={points} slots={slots} first={first} last={horizon} />}
      </div>

      <ul className="legend">
        <li>
          <i className="fc-key-line" />
          Target
        </li>
        <li>
          <i className="fc-key-band" />
          Protein, {goals.proteinMin}–{goals.proteinMax} g
        </li>
        <li>
          <i className="fc-key-mean" />
          Sodium’s average, with no target set
        </li>
        <li>
          <i className="fc-key-floor" />
          At least this much: some items had no figure
        </li>
        {bands.length > 0 && (
          <li>
            <i className="fc-key-away" />
            Away
          </li>
        )}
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
  mean,
  points,
  slots,
  bands,
  at,
  live,
  figures,
  value,
}: {
  name: string;
  color: string;
  /** The line, or the floor of the band. Calories carry a goal a day instead. */
  min?: number;
  max?: number;
  /** For a measure with no target, so its bars have something to be read against. */
  mean?: number;
  points: TrendPoint[];
  slots: Slot[];
  /** The stretches away, shaded behind the bars. */
  bands: Slot[];
  /** The slot the line stands on, if it's drawn, and whether something is moving it. */
  at?: number;
  live: boolean;
  /** Every bar's number under it, where there are few enough. */
  figures: boolean;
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
  const y = (v: number) => 100 - (v / top) * 100;
  const from = (i: number) => slots[i].x;
  const to = (i: number) => slots[i].x + slots[i].w;
  // The long plateau that isn't today's goal gets its own figure: in the corner
  // before its step up, where the bars clear it, or else over whichever stretch
  // of it has the lowest ones.
  const plateau = runs.filter((r) => last && r.goal !== last.goal && r.last - r.first >= 9).at(-1);
  const before = plateau ? points.slice(Math.max(0, plateau.first - LABEL_SLOTS / 2), plateau.first) : [];
  const corner = plateau && before.length === LABEL_SLOTS / 2 && before.every((p) => p.value < plateau.goal);
  const label = plateau && !corner ? lowest(points, plateau) : undefined;

  return (
    <div className="fc-row">
      <p className="tnum">
        <span>{name}</span>
        <b>{value}</b>
      </p>
      <div className="fc-plot">
        <svg width="100%" height="100%" aria-hidden="true">
          {bands.map((b) => (
            <rect key={b.x} x={`${b.x}%`} width={`${b.w}%`} height="100%" fill="var(--away)" />
          ))}
          {/* Behind the bars, so it lands on one. */}
          {at !== undefined && (
            <line
              className="fc-line"
              data-live={live ? "" : undefined}
              x1={`${slots[at].x + slots[at].w / 2}%`}
              x2={`${slots[at].x + slots[at].w / 2}%`}
              y1="0"
              y2="100%"
            />
          )}
          {max !== undefined && min !== undefined && (
            <rect x="0" width="100%" y={`${y(max)}%`} height={`${y(min) - y(max)}%`} fill={color} opacity="0.2" />
          )}
          {points.map((p, i) => {
            const x = `${slots[i].x + (slots[i].w * (1 - FILL)) / 2}%`;
            const w = `${slots[i].w * FILL}%`;
            // An empty slot shows where a day is missing, so it doesn't look like zero.
            if (!p.logged) return <rect key={p.date} className="fc-empty" x={x} width={w} y="100%" height="2" />;
            const h = Math.max(100 - y(p.value), 2);
            const bar = { x, width: w, y: `${100 - h}%` };
            return p.partial ? (
              <g key={p.date} fill={color}>
                <rect {...bar} height={`${h}%`} opacity="0.38" />
                <rect {...bar} height="2" />
              </g>
            ) : (
              <rect key={p.date} {...bar} height={`${h}%`} rx="1" fill={color} />
            );
          })}
          <line className="fc-base" x1="0" x2="100%" y1="100%" y2="100%" />
          {mean !== undefined && (
            <line className="fc-mean" x1="0" x2="100%" y1={`${y(mean)}%`} y2={`${y(mean)}%`} />
          )}
          {runs.map((r, i) => (
            <g key={r.first} className="fc-goal">
              <line x1={`${from(r.first)}%`} x2={`${to(r.last)}%`} y1={`${y(r.goal)}%`} y2={`${y(r.goal)}%`} />
              {/* The riser, where one goal follows straight on another. */}
              {i > 0 && runs[i - 1].last === r.first - 1 && (
                <>
                  <line x1={`${to(runs[i - 1].last)}%`} x2={`${from(r.first)}%`} y1={`${y(runs[i - 1].goal)}%`} y2={`${y(runs[i - 1].goal)}%`} />
                  <line x1={`${from(r.first)}%`} x2={`${from(r.first)}%`} y1={`${y(runs[i - 1].goal)}%`} y2={`${y(r.goal)}%`} />
                </>
              )}
            </g>
          ))}
        </svg>
        {plateau && corner && (
          <span
            className="fc-plateau tnum"
            data-corner=""
            style={{ right: `${100 - from(plateau.first)}%`, top: `${y(plateau.goal)}%` }}
          >
            {count(plateau.goal)}
          </span>
        )}
        {plateau && label && (
          <span
            className="fc-plateau tnum"
            style={{ left: `${from(label.first)}%`, top: `${y(Math.max(plateau.goal, label.high))}%` }}
          >
            {count(plateau.goal)}
          </span>
        )}
        {last && (
          <span className="fc-target tnum" style={{ top: `${y(last.goal)}%` }}>
            {count(last.goal)}
          </span>
        )}
        {mean !== undefined && (
          <span className="fc-target fc-target-mean tnum" style={{ top: `${y(mean)}%` }}>
            {count(mean)}
          </span>
        )}
      </div>
      {figures && (
        <p className="fc-figures tnum" data-many={points.length > 7 ? "" : undefined} aria-hidden="true">
          {points.map((p, i) => (
            <span key={p.date} style={{ left: `${slots[i].x + slots[i].w / 2}%` }}>
              {p.logged ? count(p.value) : "–"}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}
