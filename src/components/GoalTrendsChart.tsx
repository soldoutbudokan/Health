"use client";

import { dayNumber } from "@/lib/nutrition";
import { formatDay, monthDay } from "@/lib/labels";
import { useScrub } from "@/lib/useScrub";
import type { GoalTrend } from "@/lib/goalTrends";

/**
 * The 2027 goals over time, one small chart each in a single card: resting
 * heart rate, the longest run, the incline press on each tool and the approach
 * jump. It charted the trap bar, squat and bench until December 21, 2026.
 *
 * Each goal gets its own y-scale. The dots are HTML, which keeps them round
 * over the stretched SVG. A goal is plotted from its second reading: a lone dot
 * in an empty box said less than its number.
 */

interface Props {
  trends: GoalTrend[];
  windowStart: string;
  today: string;
  /** Height of each goal's plot. */
  height?: number;
}

function TrendRow({
  trend,
  windowStart,
  today,
  height,
}: {
  trend: GoalTrend;
  windowStart: string;
  today: string;
  height: number;
}) {
  const { points, target } = trend;
  const t0 = dayNumber(windowStart);
  const span = dayNumber(today) - t0 || 1;
  // A sliver of room at each end, so the first and last dots aren't cut in half.
  const x = (key: string) => 1.5 + ((dayNumber(key) - t0) / span) * 97;
  const { at, live, bind } = useScrub(
    points.map((p) => x(p.date) / 100),
    points.length - 1,
    trend.id,
  );

  // The target sits in the scale so the gap to it is always in frame.
  const values = points.map((p) => p.value).concat(target ?? []);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = Math.max((hi - lo) * 0.15, 2);
  const y = (v: number) => height - ((v - lo + pad) / (hi - lo + 2 * pad)) * height;

  const here = points[at];

  return (
    <li className="goal-row">
      <span>{trend.name}</span>
      <b className="tnum" data-none={here ? undefined : ""}>
        {here ? here.label : (trend.none ?? "None logged yet")}
      </b>
      <small className="tnum">
        <span>{trend.targetLabel}</span>
        {here && <span data-live={live ? "" : undefined}>{formatDay(here.date, today)}</span>}
      </small>

      {points.length > 1 && (
        <div className="goal-plot" style={{ height }}>
          <svg width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
            {target !== undefined && (
              <line
                x1="0"
                x2="100"
                y1={y(target)}
                y2={y(target)}
                stroke="var(--text-primary)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <path
              d={points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.date).toFixed(2)},${y(p.value).toFixed(2)}`).join(" ")}
              fill="none"
              stroke={trend.colour}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {points.map((p, i) => (
            <i
              key={p.date}
              aria-hidden="true"
              data-here={i === at ? "" : undefined}
              style={{ left: `${x(p.date)}%`, top: y(p.value), background: trend.colour }}
            />
          ))}
          <div
            {...bind}
            className="fc-scrub"
            aria-label={`${trend.name}. The arrow keys move a reading at a time.`}
            aria-valuetext={`${formatDay(here.date, today)}: ${here.label}`}
          />
        </div>
      )}
    </li>
  );
}

export function GoalTrendsChart({ trends, windowStart, today, height = 56 }: Props) {
  const drawn = trends.some((t) => t.points.length > 1);

  return (
    <section className="card goals">
      <h2>2027 goals</h2>
      <ul>
        {trends.map((t) => (
          <TrendRow key={t.id} trend={t} windowStart={windowStart} today={today} height={height} />
        ))}
      </ul>
      {drawn && (
        <>
          <p className="goal-dates" aria-hidden="true">
            <span>{monthDay(windowStart)}</span>
            <span>{monthDay(today)}</span>
          </p>
          <p className="chart-note">
            The flat line is the target. The run is each week&rsquo;s longest, and the jump is measured on the wall or on
            film.
          </p>
        </>
      )}
    </section>
  );
}
