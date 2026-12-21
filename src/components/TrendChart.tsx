"use client";

import { useId, useState } from "react";
import { parseDateKey, round } from "@/lib/nutrition";
import { formatDay } from "@/lib/labels";

export interface TrendPoint {
  date: string;
  value: number;
  /** False for days with no entries at all — drawn as an empty slot. */
  logged: boolean;
  /**
   * The day's total is a *floor*: some rows record this field and some leave
   * it blank, and a blank is "not recorded" rather than zero. Drawn hatched
   * and read out with a "≥", the same convention the Micros panel uses —
   * without it a day whose sodium came from two of nine rows would draw a
   * short bar and read as a light day rather than an unknown one.
   */
  partial?: boolean;
  /**
   * The day's own target, where it can change from day to day: the calorie
   * goal under a dated span in goals.json. When any point carries one, the
   * reference line steps with it instead of reading the flat `goal`.
   */
  goal?: number;
  /**
   * Set on a weekly average: the week's Sunday, `date` being its Monday. These
   * come first, from `recentByDay()`, and a slot's gap parts them from the days.
   */
  end?: string;
}

/** A stretch of not-logging with a reason — shaded so a gap reads as a trip. */
export interface TrendBreak {
  start: string;
  end: string;
  label: string;
}

interface Props {
  title: string;
  unit: string;
  points: TrendPoint[];
  color: string;
  /**
   * The day "Today" refers to — the build day, passed down rather than read
   * from the clock so the pre-rendered labels and the hydrated ones match.
   */
  today: string;
  /** Single reference line, e.g. the calorie target. */
  goal?: number;
  /** Reference band, e.g. the protein 160–180 g target. */
  band?: { min: number; max: number };
  /**
   * Resting right-hand caption for a chart with neither goal nor band, where
   * that slot would otherwise sit empty. Sodium has no target in goals.json,
   * so it says what the bars are instead of implying a score.
   */
  caption?: string;
  /**
   * Accessible name, when the displayed title is an abbreviation. Sodium's
   * chart is titled "Na" to keep the heading on one line; a screen reader
   * should still hear the word.
   */
  label?: string;
  /**
   * Shaded behind the bars, from `data/breaks.csv`. Without them a run of
   * short days reads as a diet that fell apart, when it was a week away from
   * a kitchen — which is the same job breaks.csv already does for training.
   */
  breaks?: TrendBreak[];
  height?: number;
}

const monthDay = (key: string) =>
  parseDateKey(key).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "Nov 2–8", or "Sep 28 – Oct 4" across a month. */
const range = (from: string, to: string) =>
  from.slice(0, 7) === to.slice(0, 7)
    ? `${monthDay(from)}–${Number(to.slice(8))}`
    : `${monthDay(from)} – ${monthDay(to)}`;

/**
 * Daily totals over time. Deliberately two separate charts rather than one
 * with two y-axes — calories and grams don't share a scale, and a dual-axis
 * chart lets you draw any relationship you like between them.
 *
 * Bars rather than a line because the days are discrete and some are missing:
 * a line would interpolate straight through a day you didn't log and imply
 * you ate something you didn't.
 */
export function TrendChart({
  title,
  unit,
  points,
  color,
  today,
  goal,
  band,
  caption,
  label,
  breaks = [],
  height = 132,
}: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const clipId = useId();
  const hatchId = useId();

  // Runs of days sharing a per-day target, each drawn as its own segment.
  const goalRuns: { goal: number; first: number; last: number }[] = [];
  points.forEach((p, i) => {
    if (p.goal === undefined) return;
    const run = goalRuns[goalRuns.length - 1];
    if (run && run.goal === p.goal && run.last === i - 1) run.last = i;
    else goalRuns.push({ goal: p.goal, first: i, last: i });
  });
  // The caption names the latest day's target, which is the one in force.
  const shownGoal = goalRuns.length > 0 ? goalRuns[goalRuns.length - 1].goal : goal;

  const ceiling = Math.max(
    ...points.map((p) => p.value),
    ...goalRuns.map((r) => r.goal),
    goal ?? 0,
    band?.max ?? 0,
    1,
  );
  // Headroom so a record day doesn't touch the top edge.
  const scaleMax = ceiling * 1.12;

  const W = 100; // viewBox units; the SVG stretches to its container
  // A fixed gap outgrows the width once there are enough bars — at 90 days
  // 1.6 units of gap consumes 142 of the 100 available and the bars come out
  // negative, which browsers drop silently rather than clamp. Capping the gap
  // at half a slot keeps 7/14/30 exactly as they were and only binds at 90.
  // Weekly averages and days share a bar width, with an empty slot between them.
  const weekly = points.filter((p) => p.end !== undefined).length;
  const split = weekly > 0 && weekly < points.length;
  const slots = points.length + (split ? 1 : 0);
  const gap = Math.min(1.6, W / slots / 2);
  const barW = (W - gap * (slots - 1)) / slots;
  const xAt = (i: number) => (i + (split && i >= weekly ? 1 : 0)) * (barW + gap);

  const y = (v: number) => height - (v / scaleMax) * height;

  // Breaks are date ranges; the chart is a list of columns. Map one to the
  // other by index so a shaded band lines up with the bars it covers, and drop
  // any break that falls entirely outside the window.
  const shaded = breaks
    .map((b) => {
      const inside = (p: TrendPoint) => p.date >= b.start && (p.end ?? p.date) <= b.end;
      const first = points.findIndex(inside);
      if (first === -1) return null;
      let last = first;
      while (last + 1 < points.length && inside(points[last + 1])) last++;
      // Half a gap of bleed at each end, so the band brackets its columns
      // rather than stopping flush against the first and last bar — clamped to
      // the viewBox, because a break touching either end would otherwise run
      // off it and rely on the SVG viewport to hide the overhang.
      const x = Math.max(0, xAt(first) - gap / 2);
      const right = Math.min(W, xAt(last) + barW + gap / 2);
      return { label: b.label, x, width: right - x };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  // One function for both the visible readout and the aria-label: they said
  // the same thing in two places, and a "≥" added to one and not the other
  // would put the floor caveat in front of sighted readers only.
  const readout = (p: TrendPoint) =>
    p.logged
      ? `${p.partial ? "≥" : ""}${round(p.value)} ${unit}`
      : "not logged";

  const name = (p: TrendPoint) =>
    p.end ? `${range(p.date, p.end)} average` : formatDay(p.date, today);
  const breakOf = (p: TrendPoint) =>
    breaks.find((b) => p.date >= b.start && (p.end ?? p.date) <= b.end);

  const active = hover !== null ? points[hover] : null;
  const activeBreak = active && breakOf(active);

  return (
    <figure className="card p-4">
      <figcaption className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="tnum text-xs text-muted">
          {active
            ? `${name(active)} · ${readout(active)}${activeBreak ? ` · ${activeBreak.label}` : ""}`
            : shownGoal
              ? `target ${round(shownGoal)} ${unit}`
              : band
                ? `target ${band.min}–${band.max} ${unit}`
                : (caption ?? "")}
        </span>
      </figcaption>

      <div
        className="relative"
        onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
        style={{ height }}
      >
        <svg
          width="100%"
          height={height}
          viewBox={`0 0 ${W} ${height}`}
          preserveAspectRatio="none"
          role="img"
          aria-label={
            split
              ? `${label ?? title}: ${weekly} weekly averages, then ${points.length - weekly} days`
              : `${label ?? title} over ${points.length} days`
          }
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={W} height={height} />
            </clipPath>
            {/* Floor days. Hatching rather than a lighter fill because the
                bars already use opacity for hover dimming, and one channel
                cannot carry two meanings. patternUnits are userSpaceOnUse so
                the stripes keep their angle whatever the container width does
                to the non-uniform viewBox scale. */}
            <pattern
              id={hatchId}
              width="3"
              height="3"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="3" height="3" fill={color} opacity={0.3} />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="3"
                stroke={color}
                strokeWidth="1.5"
              />
            </pattern>
          </defs>

          {/* Breaks go down first, behind even the target band: they are the
              reason for the shape of the data, not a reading on it. Same fill
              as the week strip's "off" chip, so a break looks the same on both
              sides of the page. */}
          {shaded.map((b) => (
            <rect
              key={b.label + b.x}
              x={b.x}
              y="0"
              width={b.width}
              height={height}
              fill="var(--track)"
            />
          ))}

          {/* Target band sits behind the bars as recessive context. */}
          {band && (
            <rect
              x="0"
              y={y(band.max)}
              width={W}
              height={Math.max(0, y(band.min) - y(band.max))}
              fill={color}
              opacity={0.1}
            />
          )}

          {/* Reference lines, hairline weight — chrome, not data. */}
          {goalRuns.map((r) => (
            <line
              key={r.first}
              x1={Math.max(0, xAt(r.first) - gap / 2)}
              x2={Math.min(W, xAt(r.last) + barW + gap / 2)}
              y1={y(r.goal)}
              y2={y(r.goal)}
              stroke="var(--baseline)"
              strokeWidth="0.5"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {goalRuns.length === 0 && goal !== undefined && (
            <line
              x1="0"
              x2={W}
              y1={y(goal)}
              y2={y(goal)}
              stroke="var(--baseline)"
              strokeWidth="0.5"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
            />
          )}
          {band && (
            <line
              x1="0"
              x2={W}
              y1={y(band.min)}
              y2={y(band.min)}
              stroke="var(--baseline)"
              strokeWidth="0.5"
              strokeDasharray="2 2"
              vectorEffect="non-scaling-stroke"
            />
          )}

          <g clipPath={`url(#${clipId})`}>
            {points.map((p, i) => {
              const x = xAt(i);
              const h = p.logged ? Math.max(height - y(p.value), 1.5) : 0;
              const isHover = hover === i;
              return (
                <g key={p.date}>
                  {/* Empty slot so unlogged days read as absent, not as zero. */}
                  {!p.logged && (
                    <rect
                      x={x}
                      y={height - 2}
                      width={barW}
                      height={2}
                      rx={1}
                      fill="var(--track)"
                    />
                  )}
                  {p.logged && (
                    <rect
                      x={x}
                      y={height - h}
                      width={barW}
                      height={h}
                      rx={1.4}
                      fill={p.partial ? `url(#${hatchId})` : color}
                      opacity={hover === null || isHover ? 1 : 0.45}
                      className="transition-opacity duration-150"
                    />
                  )}
                </g>
              );
            })}
          </g>

          {/* Baseline */}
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

        {/* Hit targets are full-height columns, wider than the bars. Tapping
            has to work as well as hovering — there is no hover on a phone, and
            without a click handler the whole chart is unreadable on touch. A tap
            fires mouseenter first and mouseleave last, so the click only ever
            shows, and only a real mouse leaving hides. */}
        <div className="absolute inset-0 flex" onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}>
          {points.map((p, i) => (
            <button
              key={p.date}
              type="button"
              className="h-full flex-1 cursor-pointer"
              style={split && i === weekly ? { marginLeft: `${barW + gap}%` } : undefined}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => setHover(i)}
              aria-label={`${name(p)}: ${readout(p)}${
                breakOf(p) ? ` (${breakOf(p)!.label})` : ""
              }`}
            />
          ))}
        </div>
      </div>

      <div className="mt-2 flex justify-between text-[10px] text-muted">
        {split ? (
          <>
            <span className="shrink-0" style={{ width: `${xAt(weekly)}%` }}>
              Weekly
            </span>
            <span className="flex-1">
              {monthDay(points[weekly].date)}
            </span>
          </>
        ) : (
          <span>{formatDay(points[0]?.date ?? "", today)}</span>
        )}
        <span>{formatDay(points[points.length - 1]?.date ?? "", today)}</span>
      </div>
    </figure>
  );
}
