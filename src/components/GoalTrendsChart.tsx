"use client";

import { useId, useState } from "react";
import { parseDateKey } from "@/lib/nutrition";
import { formatDay } from "@/lib/labels";
import type { GoalTrend } from "@/lib/goalTrends";

/**
 * The 2027 goals over time, one small chart each in a single card: resting
 * heart rate, the longest run, the incline press on each tool and the approach
 * jump. It charted the trap bar, squat and bench until December 21, 2026.
 *
 * Each goal gets its own y-scale. The same HTML-marker trick as the other
 * charts keeps the dots round under the stretched SVG. A goal with nothing
 * logged is one line of text, not an empty plot.
 */

interface Props {
  trends: GoalTrend[];
  windowStart: string;
  today: string;
  /** Height of each goal's plot. */
  height?: number;
}

const day = (key: string) => parseDateKey(key).getTime() / 86_400_000;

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
  const [hover, setHover] = useState<number | null>(null);
  const clipId = useId();

  const t0 = day(windowStart);
  const span = day(today) - t0 || 1;
  const W = 100;
  const x = (key: string) => ((day(key) - t0) / span) * W;

  // The target sits in the scale so the gap to it is always in frame.
  const { target } = trend;
  const values = trend.points.map((p) => p.value).concat(target ?? []);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pad = Math.max((hi - lo) * 0.15, 2);
  const yMin = lo - pad;
  const yMax = hi + pad;
  const y = (v: number) => height - ((v - yMin) / (yMax - yMin)) * height;

  const path = trend.points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.date).toFixed(2)},${y(p.value).toFixed(2)}`)
    .join(" ");

  const latest = trend.points[trend.points.length - 1];
  const active = hover !== null ? trend.points[hover] : null;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-ink-2">
          <span
            aria-hidden
            className="inline-block h-2 w-2 shrink-0 rounded-full"
            style={{ background: trend.colour }}
          />
          <span className="truncate">{trend.name}</span>
        </span>
        <span className="tnum shrink-0 text-xs text-muted">
          {active
            ? `${formatDay(active.date, today)} · ${active.label}`
            : [latest ? latest.label : "none logged yet", trend.targetLabel].filter(Boolean).join(" · ")}
        </span>
      </div>

      {trend.points.length > 0 && (
      <div className="relative" style={{ height }} onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}>
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${W} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={[
            `${trend.name}: ${trend.points.length} reading${trend.points.length === 1 ? "" : "s"}`,
            latest && `latest ${latest.label} on ${latest.date}`,
            trend.targetLabel,
          ]
            .filter(Boolean)
            .join(", ")}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={W} height={height} />
            </clipPath>
          </defs>

          <g clipPath={`url(#${clipId})`}>
            {target !== undefined && (
              <line
                x1="0"
                x2={W}
                y1={y(target)}
                y2={y(target)}
                stroke="var(--baseline)"
                strokeWidth="1.5"
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
            )}
            {path && (
              <path
                d={path}
                fill="none"
                stroke={trend.colour}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </g>
        </svg>

        {trend.points.map((p, i) => {
          return (
            <button
              key={p.date}
              type="button"
              className="absolute grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
              style={{ left: `${x(p.date)}%`, top: `${(y(p.value) / height) * 100}%` }}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => setHover(i)}
              aria-label={`${trend.name}, ${formatDay(p.date, today)}: ${p.label}`}
            >
              <span
                className="block rounded-full transition-transform"
                style={{
                  width: hover === i ? 11 : 8,
                  height: hover === i ? 11 : 8,
                  background: trend.colour,
                  border: `2px solid ${trend.colour}`,
                }}
              />
            </button>
          );
        })}
      </div>
      )}
    </div>
  );
}

export function GoalTrendsChart({ trends, windowStart, today, height = 56 }: Props) {
  return (
    <figure className="card p-4">
      <figcaption className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="shrink-0 text-sm font-semibold">2027 goals</h3>
        <span className="min-w-0 truncate text-xs text-muted">from the log</span>
      </figcaption>

      <div className="space-y-3">
        {trends.map((t) => (
          <TrendRow key={t.id} trend={t} windowStart={windowStart} today={today} height={height} />
        ))}
      </div>

      <div className="mt-2 flex justify-between text-[10px] text-muted">
        <span>{formatDay(windowStart, today)}</span>
        <span>{formatDay(today, today)}</span>
      </div>
      <p className="mt-1.5 text-[11px] leading-snug text-muted">
        Dashed: the target. The run is each week&rsquo;s longest. The jump is height from air time on film, against what a dunk needs.
      </p>
    </figure>
  );
}
