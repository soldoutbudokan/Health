"use client";

import { useId, useState } from "react";
import { round, parseDateKey, addDays } from "@/lib/nutrition";
import { formatDay } from "@/lib/labels";
import { weeklyAverage, type BodyweightPoint } from "@/lib/training";

/**
 * Bodyweight over time. A sibling of `LiftChart` rather than a reuse of it:
 * the line is the 7-day average, the readings are faint dots behind it, and
 * the band is where the 2027 cut stops, all since December 21, 2026. No pace
 * line: the cut ends on the scale, not on a date. The same HTML-marker trick
 * as the lifts, because the stretched SVG would squash circles into ellipses.
 *
 * On the dashboard it renders in the *food* column (since August 9, 2026),
 * because bodyweight follows diet more than it follows any single session;
 * `/training` keeps it beside the lift charts, where it is recovery context.
 *
 * Renders from the very first reading — a chart with one dot is a chart
 * that's ready, which beats appearing out of nowhere weeks later.
 */

interface Props {
  points: BodyweightPoint[];
  today: string;
  /** The band to shade: where the cut stops. */
  target: { min: number; max: number };
  height?: number;
}

const day = (key: string) => parseDateKey(key).getTime() / 86_400_000;

/** At least eight weeks of window, stretched to include every reading. */
const MIN_WINDOW_DAYS = 56;

export function BodyweightChart({ points, today, target, height = 150 }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const clipId = useId();

  if (points.length === 0) return null;

  const windowStart =
    points[0].date < addDays(today, -MIN_WINDOW_DAYS)
      ? points[0].date
      : addDays(today, -MIN_WINDOW_DAYS);

  const t0 = day(windowStart);
  const span = day(today) - t0 || 1;
  const W = 100;
  const x = (key: string) => ((day(key) - t0) / span) * W;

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

  const averages = weeklyAverage(points);
  const path = averages
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.date).toFixed(2)},${y(p.lbs).toFixed(2)}`)
    .join(" ");

  const latest = points[points.length - 1];
  const active = hover !== null ? points[hover] : null;

  return (
    <figure className="card p-4">
      <figcaption className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">Bodyweight</h3>
        <span className="tnum text-xs text-muted">
          {active
            ? `${formatDay(active.date, today)} · ${round(active.lbs, 1)} lbs · 7-day ${round(averages[hover!].lbs, 1)}`
            : `7-day average ${round(averages[averages.length - 1].lbs, 1)} · latest ${round(latest.lbs, 1)} lbs`}
        </span>
      </figcaption>

      <div className="flex">
      <div className="relative w-9 shrink-0" style={{ height }} aria-hidden="true">
        {ticks.map((t) => (
          <span
            key={t}
            className="tnum absolute right-1.5 -translate-y-1/2 text-[10px] text-muted"
            style={{ top: `${(y(t) / height) * 100}%` }}
          >
            {t}
          </span>
        ))}
      </div>
      <div className="relative flex-1" style={{ height }} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}>
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${W} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Bodyweight: ${points.length} reading${points.length === 1 ? "" : "s"}, latest ${round(latest.lbs, 1)} lbs on ${latest.date}, 7-day average ${round(averages[averages.length - 1].lbs, 1)}, target ${target.min} to ${target.max}`}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={W} height={height} />
            </clipPath>
          </defs>

          <rect
            x="0"
            width={W}
            y={y(target.max)}
            height={y(target.min) - y(target.max)}
            fill="var(--series-fat)"
            fillOpacity="0.18"
          />

          {ticks.map((t) => (
            <line
              key={t}
              x1="0"
              x2={W}
              y1={y(t)}
              y2={y(t)}
              stroke="var(--baseline)"
              strokeOpacity="0.35"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          <g clipPath={`url(#${clipId})`}>
            {points.length > 1 && (
              <path
                d={path}
                fill="none"
                stroke="var(--series-protein)"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </g>

          <line
            x1="0"
            x2={W}
            y1={height}
            y2={height}
            stroke="var(--baseline)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {points.map((p, i) => (
          <button
            key={p.date}
            type="button"
            className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
            style={{ left: `${x(p.date)}%`, top: `${(y(p.lbs) / height) * 100}%` }}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            onClick={() => setHover(i)}
            aria-label={`${formatDay(p.date, today)}: ${round(p.lbs, 1)} lbs`}
          >
            <span
              className="block rounded-full transition-transform"
              style={{
                width: hover === i ? 9 : 5,
                height: hover === i ? 9 : 5,
                background: "var(--series-protein)",
                opacity: hover === i ? 1 : 0.4,
              }}
            />
          </button>
        ))}
      </div>
      </div>

      <div className="mt-2 flex justify-between pl-9 text-[10px] text-muted">
        <span>{formatDay(windowStart, today)}</span>
        <span>{formatDay(today, today)}</span>
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-muted">
        Line: the 7-day average. Dots: each morning. Band: {target.min}–{target.max}, where the cut stops.
      </p>
    </figure>
  );
}
