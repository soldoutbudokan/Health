"use client";

import { useMemo } from "react";
import { round, dayNumber, addDays } from "@/lib/nutrition";
import { formatDay, monthDay } from "@/lib/labels";
import { weeklyAverage, type BodyweightPoint } from "@/lib/training";
import { useScrub } from "@/lib/useScrub";

/**
 * Bodyweight over time: the line is the 7-day average, the readings are faint
 * dots behind it, and the band is where the 2027 cut stops, all since December
 * 21, 2026. No pace line: the cut ends on the scale, not on a date. The line
 * breaks where a week went by without a reading, since there was no average to
 * draw through it.
 *
 * On the dashboard it sits with the food (since August 9, 2026), because
 * bodyweight follows diet more than it follows any single session; `/training`
 * keeps it beside the lift charts, where it is recovery context.
 *
 * Renders from the very first reading — a chart with one dot is a chart
 * that's ready, which beats appearing out of nowhere weeks later.
 */

interface Props {
  points: BodyweightPoint[];
  today: string;
  /** The band to shade: where the cut stops. */
  target: { min: number; max: number };
  /** The page's selected day: the figure starts on the last reading up to it. */
  date?: string;
  height?: number;
}

/** At least eight weeks of window, stretched to include every reading. */
const MIN_WINDOW_DAYS = 56;

export function BodyweightChart({ points, today, target, date = today, height = 150 }: Props) {
  const averages = useMemo(() => weeklyAverage(points), [points]);

  const early = addDays(today, -MIN_WINDOW_DAYS);
  const windowStart = points[0] && points[0].date < early ? points[0].date : early;
  const t0 = dayNumber(windowStart);
  const span = dayNumber(today) - t0 || 1;
  // A sliver of room at each end, so the first and last dots aren't cut in half.
  const x = (key: string) => 1 + ((dayNumber(key) - t0) / span) * 98;

  const upTo = points.findLastIndex((p) => p.date <= date);
  const { at, live, bind } = useScrub(
    points.map((p) => x(p.date) / 100),
    Math.max(0, upTo),
    date,
  );

  if (points.length === 0) return null;

  // The target sits in the scale so the distance to it is always in frame.
  const values = points.map((p) => p.lbs).concat(target.min, target.max);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = Math.max((hi - lo) * 0.1, 1);
  const yMin = lo - pad;
  const yMax = hi + pad;
  const y = (v: number) => height - ((v - yMin) / (yMax - yMin)) * height;

  // Y axis: round-number ticks inside the padded domain, at most about six.
  const step = [0.5, 1, 2, 5, 10, 20].find((s) => (yMax - yMin) / s <= 6) ?? 50;
  const ticks: number[] = [];
  for (let v = Math.ceil(yMin / step) * step; v <= yMax; v += step) ticks.push(round(v, 1));

  const path = averages
    .map((p, i) => {
      const joined = i > 0 && dayNumber(p.date) - dayNumber(averages[i - 1].date) <= 7;
      return `${joined ? "L" : "M"}${x(p.date).toFixed(2)},${y(p.lbs).toFixed(2)}`;
    })
    .join(" ");

  const here = points[at];
  const reading = `${round(here.lbs, 1)} lb`;
  const average = `7-day average ${round(averages[at].lbs, 1)}`;

  return (
    <section className="card bw">
      <header>
        <h2>Bodyweight</h2>
        <p className="tnum" data-live={live ? "" : undefined}>
          {formatDay(here.date, today)}: <b>{reading}</b>, {average}
        </p>
      </header>

      <div className="bw-plot">
        <div style={{ height }} aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="tnum" style={{ top: y(t) }}>
              {t}
            </span>
          ))}
        </div>
        <div style={{ height }}>
          <svg width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
            <rect
              x="0"
              width="100"
              y={y(target.max)}
              height={y(target.min) - y(target.max)}
              fill="var(--status-good)"
              fillOpacity="0.2"
            />
            {ticks.map((t) => (
              <line key={t} x1="0" x2="100" y1={y(t)} y2={y(t)} stroke="var(--grid)" vectorEffect="non-scaling-stroke" />
            ))}
            <path
              d={path}
              fill="none"
              stroke="var(--text-primary)"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {/* HTML dots, because the stretched SVG would squash circles into ellipses. */}
          {points.map((p, i) => (
            <i
              key={p.date}
              aria-hidden="true"
              data-here={i === at ? "" : undefined}
              style={{ left: `${x(p.date)}%`, top: y(p.lbs) }}
            />
          ))}
          <div
            {...bind}
            className="fc-scrub"
            aria-label="Bodyweight. The arrow keys move a reading at a time."
            aria-valuetext={`${formatDay(here.date, today)}: ${reading}, ${average}. The cut stops at ${target.min} to ${target.max}.`}
          />
        </div>
      </div>
      <p className="bw-dates" aria-hidden="true">
        <span>{monthDay(windowStart)}</span>
        <span>{monthDay(today)}</span>
      </p>
      <p className="chart-note">
        A dot is a morning and the line is the average. The cut stops in the green, at{" "}
        <span className="whitespace-nowrap">
          {target.min}–{target.max} lb
        </span>
        .
      </p>
    </section>
  );
}
