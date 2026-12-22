"use client";

import { formatDay, monthDay } from "@/lib/labels";
import { dayNumber } from "@/lib/nutrition";
import { useScrub } from "@/lib/useScrub";
import type { GoalTrack } from "@/lib/lastStretch";
import { Check } from "@/components/Marks";

/**
 * One lift's way to its target, on the Last Stretch board since December 22,
 * 2026: the August baseline and every session that beat the best before it. A
 * best stands until it's beaten, so the line is a staircase and not a slope,
 * and nothing between two sessions is made up. Each lift has its own scale.
 */

const H = 60;

/** "Dec 14", on one line. */
const on = (key: string) => monthDay(key).replace(" ", "\u00a0");

export function GoalClimb({ g, today }: { g: GoalTrack; today: string }) {
  const { steps } = g;
  const from = steps[0].date;
  const span = Math.max(1, dayNumber(today) - dayNumber(from));
  // Room at the left for half the first dot, so it starts on the column's edge.
  const x = (date: string) => 1.6 + ((dayNumber(date) - dayNumber(from)) / span) * 98.4;
  const { at, live, bind } = useScrub(
    steps.map((s) => x(s.date) / 100),
    steps.length - 1,
    g.id,
  );
  const lo = steps[0].value;
  const hi = Math.max(g.target, steps[steps.length - 1].value);
  const y = (v: number) => H - 5 - ((v - lo) / (hi - lo || 1)) * (H - 12);
  const line = steps
    .map((s, i) => (i === 0 ? `M${x(s.date)},${y(s.value)}` : `H${x(s.date).toFixed(2)}V${y(s.value).toFixed(2)}`))
    .join("");
  const unit = g.reps === undefined ? "reps" : `lb × ${g.reps}`;
  const hit = g.hitOn !== undefined;
  const here = steps[at];

  return (
    <li className="climb">
      <h2>{g.name}</h2>
      <p className="fig tnum">
        {g.current ?? "–"}
        <small>
          {hit ? "" : `of ${g.target} `}
          {unit}
        </small>
      </p>
      <p className="climb-state tnum" data-hit={hit && !live ? "" : undefined}>
        {live ? (
          `${here.value} on ${on(here.date)}`
        ) : hit ? (
          <>
            <Check size={13} /> Hit on {on(g.hitOn!)}
          </>
        ) : (
          g.currentOn && `Best on ${on(g.currentOn)}`
        )}
      </p>
      <div className="climb-plot" style={{ height: H }}>
        <svg viewBox={`0 0 100 ${H}`} width="100%" height={H} preserveAspectRatio="none" aria-hidden="true">
          <line
            x1="0"
            x2="100"
            y1={y(g.target)}
            y2={y(g.target)}
            stroke="var(--baseline)"
            strokeWidth="1.25"
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`${line}H100`}
            fill="none"
            stroke="var(--text-primary)"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {steps.map((s, i) => (
          <i
            key={s.date}
            aria-hidden="true"
            style={{ left: `${x(s.date)}%`, top: y(s.value) }}
            data-hit={s.value >= g.target ? "" : undefined}
            data-here={live && i === at ? "" : undefined}
          />
        ))}
        <div
          {...bind}
          className="fc-scrub"
          aria-label={`${g.name}, target ${g.target}. The arrow keys move from best to best.`}
          aria-valuetext={`${here.value} on ${monthDay(here.date)}`}
        />
      </div>
      <div className="axis tnum">
        <span>
          {lo} on {monthDay(from)}
        </span>
        <span>{formatDay(today, today)}</span>
      </div>
    </li>
  );
}
