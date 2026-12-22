"use client";

import { useMemo } from "react";
import { addDays, dayNumber, parseDateKey, round } from "@/lib/nutrition";
import { formatDay, monthDay, typeset } from "@/lib/labels";
import type { RmPoint } from "@/lib/training";
import type { TrainingSource } from "@/lib/trainingTypes";
import { useScrub } from "@/lib/useScrub";

/**
 * The three barbell goals over the year, a row each on one run of dates, so a
 * break is shaded once and explained once. Until December 22, 2026 it was six
 * cards, each a third as wide with its own axis and its own copy of the caption.
 *
 * `TopSets` is what was lifted: a dot a session at its heaviest set, and a line
 * that climbs where a set of the goal's five beat every one before it. `Maxes`
 * is the estimate drawn from the same sets. They are two cards and not one on
 * purpose, so an estimate never sits on the scale the goals are read from.
 *
 * January to July holds two dots and the summer's layoff, so those months are
 * drawn narrow, with a gap where the log starts, as the food charts do with
 * their older weeks.
 *
 * Dots are HTML, since the drawing is stretched and a circle in it would come
 * out an ellipse. Text over the plot is HTML for the same reason.
 */

export interface LiftRow {
  id: string;
  name: string;
  target: number;
  /** Reps the goal is read at. */
  reps: number;
  /** Straight from the August baseline to the deadline. */
  pace: { from: string; fromValue: number; to: string };
  /** What January's spreadsheet expected, a point a month. */
  projection: { date: string; value: number }[];
  /** Each session's heaviest set. */
  sets: { date: string; value: number; reps?: number; source: TrainingSource }[];
  /** The sets of `reps` or more that beat every one before them. */
  bests: { date: string; value: number; reps: number }[];
  maxes: RmPoint[];
  /** What was decided about the lift, in the goal file's words. */
  note?: string;
}

interface Break {
  start: string;
  end: string;
  label: string;
}

interface Props {
  lifts: LiftRow[];
  breaks: Break[];
  from: string;
  /** Where the log starts and the months widen. */
  start: string;
  to: string;
  today: string;
}

const pct = (n: number) => `${n.toFixed(2)}%`;

/** The share of the width the months before the log get, and the gap after them. */
const BEFORE = 22;
const GAP = 1.5;

/** The dates both cards share: where a day falls, every date with a set on it, and the line that reads one. */
function useYear({ lifts, breaks, from, start, to }: Omit<Props, "today">, key: "sets" | "maxes") {
  const days = useMemo(
    () => [...new Set(lifts.flatMap((l) => l[key].map((p) => p.date)))].filter((d) => d >= from && d <= to).sort(),
    [lifts, key, from, to],
  );
  const x = (date: string) =>
    date < start
      ? (Math.max(0, dayNumber(date) - dayNumber(from)) / (dayNumber(start) - dayNumber(from) || 1)) * BEFORE
      : BEFORE + GAP + ((dayNumber(date) - dayNumber(start)) / (dayNumber(to) - dayNumber(start) || 1)) * (100 - BEFORE - GAP);
  const scrub = useScrub(
    days.map((d) => x(d) / 100),
    days.length - 1,
    from,
  );
  return { x, on: days[scrub.at], brk: breaks.find((b) => days[scrub.at] >= b.start && days[scrub.at] <= b.end), ...scrub };
}

/** The two halves of the axis, named, since a month is wider in the second. */
function Halves() {
  return (
    <p className="fc-parts" aria-hidden="true">
      <span>
        Before<span className="lh-wide"> the log</span>
      </span>
      <span style={{ left: pct(BEFORE + GAP) }}>By session</span>
    </p>
  );
}

function Shading({ breaks, x, from }: { breaks: Break[]; x: (d: string) => number; from: string }) {
  return breaks
    .filter((b) => b.end >= from)
    .map((b) => (
      <rect
        key={b.start}
        x={pct(x(b.start))}
        // A break's last day is shaded too.
        width={pct(Math.min(100, x(addDays(b.end, 1))) - x(b.start))}
        height="100%"
        fill="var(--away)"
      />
    ));
}

function Months({ x, from, start, to }: { x: (d: string) => number; from: string; start: string; to: string }) {
  const firsts: string[] = [];
  for (let y = Number(from.slice(0, 4)), m = Number(from.slice(5, 7)); ; m++) {
    if (m > 12) [y, m] = [y + 1, 1];
    const key = `${y}-${String(m).padStart(2, "0")}-01`;
    if (key > to) break;
    if (key >= from) firsts.push(key);
  }
  return (
    <p className="fc-ticks lh-ticks" aria-hidden="true">
      {firsts.map((d) => (
        <span key={d} data-months="" data-narrow={d < start && d !== firsts[0] ? "" : undefined} style={{ left: pct(x(d)) }}>
          {parseDateKey(d).toLocaleDateString("en-US", { month: "short" })}
        </span>
      ))}
    </p>
  );
}

export function TopSets(props: Props) {
  const { lifts, breaks, from, start, to, today } = props;
  const { x, on, brk, live, bind } = useYear(props, "sets");

  return (
    <section className="card fc lh">
      <header>
        <h2>Top sets</h2>
        <p className="tnum" data-live={live ? "" : undefined}>
          {live ? formatDay(on, today) : `${monthDay(from)} to ${monthDay(to)}`}
          {live && brk && <span>, {brk.label}</span>}
        </p>
      </header>
      <div className="fc-plots">
        <Halves />
        {lifts.map((l) => {
          const seen = l.sets.filter((s) => s.date >= from && s.date <= to);
          const best = l.bests.filter((s) => s.date >= from && s.date <= to);
          const at = live ? seen.filter((s) => s.date <= on).at(-1) : best.at(-1);
          // Three weights written on the line are all the scale it needs, since the goal is at the right edge.
          const [early, base, now] = [best.filter((s) => s.date < start).at(-1), best.find((s) => s.date >= start), best.at(-1)];
          const all = [...seen.map((s) => s.value), ...l.projection.map((p) => p.value), l.target];
          const [lo, hi] = [Math.min(...all), Math.max(...all)];
          const y = (v: number) => 96 - ((v - lo) / (hi - lo || 1)) * 90;
          const stair = best
            .map((s, i) => (i === 0 ? `M${x(s.date)},${y(s.value)}` : `H${x(s.date)}V${y(s.value)}`))
            .join("");
          const sheet = l.projection.map((p, i) => `${i ? "L" : "M"}${x(p.date)},${y(p.value)}`).join("");
          return (
            <div key={l.id} className="fc-row">
              <p className="tnum">
                <span>{l.name}</span>
                {at ? (
                  <b>
                    {!live && <i>Best </i>}
                    {at.value} × {at.reps}
                    {(!live || at.date !== on) && <i> on {monthDay(at.date)}</i>}
                  </b>
                ) : (
                  <b>
                    <i>None yet</i>
                  </b>
                )}
              </p>
              <div className="fc-plot">
                <svg width="100%" height="100%" aria-hidden="true">
                  <Shading breaks={breaks} x={x} from={from} />
                  {live && <line className="fc-line" data-live="" x1={pct(x(on))} x2={pct(x(on))} y1="0" y2="100%" />}
                  <line className="fc-base" x1="0" x2={pct(BEFORE)} y1="100%" y2="100%" />
                  <line className="fc-base" x1={pct(BEFORE + GAP)} x2="100%" y1="100%" y2="100%" />
                </svg>
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <path className="lh-sheet" d={sheet} />
                  <path className="lh-pace" d={`M${x(l.pace.from)},${y(l.pace.fromValue)}L${x(l.pace.to)},${y(l.target)}`} />
                  <path className="lh-best" d={`${stair}H${x(today < to ? today : to)}`} />
                </svg>
                {seen.map((s) => (
                  <i
                    key={s.date}
                    className="lh-dot"
                    data-old={s.source === "logged" ? undefined : ""}
                    data-hit={s.value >= l.target && (s.reps ?? 0) >= l.reps ? "" : undefined}
                    data-here={live && s.date === at?.date ? "" : undefined}
                    style={{ left: pct(x(s.date)), top: pct(y(s.value)) }}
                  />
                ))}
                {early && (
                  <span className="lh-val tnum" data-end="" style={{ left: pct(BEFORE), top: pct(y(early.value)) }}>
                    {early.value}
                  </span>
                )}
                {base && (
                  <span className="lh-val tnum" style={{ left: pct(x(base.date)), top: pct(y(base.value)) }}>
                    {base.value}
                  </span>
                )}
                {now && now !== base && now.value < l.target && (
                  <span className="lh-val tnum" data-end="" style={{ left: pct(x(today < to ? today : to)), top: pct(y(now.value)) }}>
                    {now.value}
                  </span>
                )}
                <span className="fc-target tnum" style={{ top: pct(y(l.target)) }}>
                  {l.target}
                </span>
              </div>
              <Months x={x} from={from} start={start} to={to} />
              {l.note && <p className="lh-note">{typeset(l.note)}</p>}
            </div>
          );
        })}
        <div
          {...bind}
          className="fc-scrub"
          aria-label="Top sets over the year. The arrow keys move a session at a time."
          aria-valuetext={`${formatDay(on, today)}: ${lifts
            .map((l) => [l.name, l.sets.filter((s) => s.date <= on).at(-1)] as const)
            .map(([name, s]) => (s ? `${name} ${s.value} for ${s.reps}` : `${name}, nothing yet`))
            .join(", ")}`}
        />
      </div>
      <ul className="legend">
        <li>
          <i className="lh-key-dot" />
          A session&rsquo;s heaviest set
        </li>
        <li>
          <i className="lh-key-dot" data-old="" />
          Before the log
        </li>
        <li>
          <i className="fc-key-line" />
          Best so far, for {lifts[0]?.reps} reps
        </li>
        <li>
          <i className="lh-key-pace" />
          The pace to the goal
        </li>
        <li>
          <i className="lh-key-sheet" />
          What January&rsquo;s sheet expected
        </li>
        <li>
          <i className="fc-key-away" />
          Time off
        </li>
      </ul>
    </section>
  );
}

const CURVES = [
  { key: "e1", name: "1RM" },
  { key: "e3", name: "3RM" },
  { key: "e5", name: "5RM" },
] as const;

/** Moves names down until none sits on the one above it. In shares of the plot, top to bottom. */
function spread(tops: number[], gap = 11) {
  const out: number[] = [];
  for (const t of tops) out.push(Math.max(t, (out.at(-1) ?? -Infinity) + gap));
  return out;
}

export function Maxes(props: Props) {
  const { lifts, breaks, from, start, to, today } = props;
  const { x, on, brk, live, bind } = useYear(props, "maxes");

  return (
    <section className="card fc lh lh-maxes">
      <header>
        <h2>Estimated maxes</h2>
        <p className="tnum" data-live={live ? "" : undefined}>
          {live ? formatDay(on, today) : "At the last session"}
          {live && brk && <span>, {brk.label}</span>}
        </p>
      </header>
      <div className="fc-plots">
        <Halves />
        {lifts.map((l) => {
          const seen = l.maxes.filter((p) => p.date >= from && p.date <= to);
          const at = (live ? seen.filter((p) => p.date <= on) : seen).at(-1);
          const last = seen[seen.length - 1];
          const all = seen.flatMap((p) => [p.e1, p.e5]);
          const [lo, hi] = [Math.min(...all), Math.max(...all)];
          const y = (v: number) => 94 - ((v - lo) / (hi - lo || 1)) * 88;
          const names = last ? spread(CURVES.map((c) => y(last[c.key]))) : [];
          return (
            <div key={l.id} className="fc-row">
              <p className="tnum lh-says">
                <span>{l.name}</span>
                {at && (
                  <>
                    <span>
                      {round(at.weightLbs, 1)} × {at.reps}
                      {(!live || at.date !== on) && ` on ${monthDay(at.date)}`}
                    </span>
                    <b>
                      1RM {round(at.e1)}, 3RM {round(at.e3)}, 5RM {round(at.e5)}
                    </b>
                  </>
                )}
              </p>
              <div className="fc-plot">
                <svg width="100%" height="100%" aria-hidden="true">
                  <Shading breaks={breaks} x={x} from={from} />
                  {live && <line className="fc-line" data-live="" x1={pct(x(on))} x2={pct(x(on))} y1="0" y2="100%" />}
                  <line className="fc-base" x1="0" x2={pct(BEFORE)} y1="100%" y2="100%" />
                  <line className="fc-base" x1={pct(BEFORE + GAP)} x2="100%" y1="100%" y2="100%" />
                </svg>
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {CURVES.map((c) => (
                    <path
                      key={c.key}
                      className="lh-max"
                      data-curve={c.key}
                      d={seen.map((p, i) => `${i ? "L" : "M"}${x(p.date)},${y(p[c.key])}`).join("")}
                    />
                  ))}
                </svg>
                {last &&
                  CURVES.map((c, i) => (
                    <span key={c.key} className="fc-target lh-name tnum" style={{ left: pct(x(last.date)), top: pct(names[i]) }}>
                      {c.name}
                    </span>
                  ))}
              </div>
              <Months x={x} from={from} start={start} to={to} />
            </div>
          );
        })}
        <div
          {...bind}
          className="fc-scrub"
          aria-label="Estimated maxes over the year. The arrow keys move a session at a time."
          aria-valuetext={`${formatDay(on, today)}: ${lifts
            .map((l) => [l.name, l.maxes.filter((p) => p.date <= on).at(-1)] as const)
            .map(([name, p]) => (p ? `${name} ${round(p.e1)}, ${round(p.e3)} and ${round(p.e5)}` : `${name}, nothing yet`))
            .join("; ")}`}
        />
      </div>
      <p className="lh-foot">
        {typeset(
          "Each day’s best set, restated with the Epley formula: weight × (1 + reps ÷ 30), with a single left as it was lifted. A formula like this is off by 5–10%, more at higher reps, so the goals only count real sets.",
        )}
      </p>
    </section>
  );
}
