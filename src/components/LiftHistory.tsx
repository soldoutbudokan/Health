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
 * their older weeks. The months are named once, at the foot, and each plot has
 * two or three round weights ruled across it.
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

/** Two or three round weights to rule across a plot, clear of the ones written there already. */
function rules(lo: number, hi: number, taken: number[] = []): number[] {
  const step = [10, 20, 25, 50, 100].find((s) => (hi - lo) / s <= 3.5) ?? 200;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    if (taken.every((t) => Math.abs(v - t) > (hi - lo) * 0.13)) out.push(v);
  }
  return out;
}

/** The two halves' baselines, the shading behind them, the ruled weights and the line a pointer moves. */
function Ground({
  breaks,
  x,
  from,
  tops,
  line,
}: {
  breaks: Break[];
  x: (d: string) => number;
  from: string;
  /** Where the ruled weights fall, as shares of the plot. */
  tops: number[];
  line?: string;
}) {
  return (
    <svg width="100%" height="100%" aria-hidden="true">
      <Shading breaks={breaks} x={x} from={from} />
      {tops.map((t) => (
        <line key={t} className="lh-rule" x1="0" x2="100%" y1={pct(t)} y2={pct(t)} />
      ))}
      {line && <line className="fc-line" data-live="" x1={pct(x(line))} x2={pct(x(line))} y1="0" y2="100%" />}
      <line className="fc-base" x1="0" x2={pct(BEFORE)} y1="100%" y2="100%" />
      <line className="fc-base" x1={pct(BEFORE + GAP)} x2="100%" y1="100%" y2="100%" />
    </svg>
  );
}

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
      {/* Seven months share a fifth of the width, and only the first one's name fits there. */}
      {firsts
        .filter((d) => d >= start || d === firsts[0])
        .map((d) => (
          <span key={d} data-months="" style={{ left: pct(x(d)) }}>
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
          {live ? formatDay(on, today) : `${monthDay(from)} – ${monthDay(to)}`}
          {live && brk && <span>, {brk.label}</span>}
        </p>
      </header>
      <ul className="legend">
        <li>
          <i className="fc-key-line" />
          Best so far, for {lifts[0]?.reps} reps
        </li>
        <li>
          <i className="lh-key-dot" />
          A session&rsquo;s heaviest set, lower on a light day
        </li>
        <li>
          <i className="lh-key-dot" data-old="" />
          Before the log
        </li>
        <li>
          <i className="lh-key-pace" />
          The pace to the goal
        </li>
        <li>
          <i className="lh-key-sheet" />
          January&rsquo;s plan
        </li>
        <li>
          <i className="fc-key-away" />
          Time off
        </li>
      </ul>
      <div className="fc-plots">
        <Halves />
        {lifts.map((l, n) => {
          const seen = l.sets.filter((s) => s.date >= from && s.date <= to);
          const best = l.bests.filter((s) => s.date >= from && s.date <= to);
          const at = live ? seen.filter((s) => s.date <= on).at(-1) : best.at(-1);
          // The first set of the year, the baseline and today's best are written on the line.
          const [early, base, now] = [best.filter((s) => s.date < start).at(-1), best.find((s) => s.date >= start), best.at(-1)];
          const all = [...seen.map((s) => s.value), ...l.projection.map((p) => p.value), l.target];
          const [lo, hi] = [Math.min(...all), Math.max(...all)];
          const y = (v: number) => 96 - ((v - lo) / (hi - lo || 1)) * 90;
          const ruled = rules(lo, hi, [l.target]);
          const stair = best
            .map((s, i) => (i === 0 ? `M${x(s.date)},${y(s.value)}` : `H${x(s.date)}V${y(s.value)}`))
            .join("");
          const sheet = l.projection.map((p, i) => `${i ? "L" : "M"}${x(p.date)},${y(p.value)}`).join("");
          return (
            <div key={l.id} className="fc-row">
              <div className="lh-says tnum">
                <h3>{l.name}</h3>
                {at ? (
                  <p>
                    <b>
                      {at.value} × {at.reps}
                    </b>{" "}
                    {!live && "best, "}on {monthDay(at.date)}
                  </p>
                ) : (
                  <p>None yet</p>
                )}
              </div>
              <div className="fc-plot">
                <Ground breaks={breaks} x={x} from={from} tops={ruled.map(y)} line={live ? on : undefined} />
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
                {ruled.map((v) => (
                  <span key={v} className="fc-target lh-ruled tnum" style={{ top: pct(y(v)) }}>
                    {v}
                  </span>
                ))}
                <span className="fc-target tnum" style={{ top: pct(y(l.target)) }}>
                  {l.target}
                </span>
              </div>
              {n === lifts.length - 1 && <Months x={x} from={from} start={start} to={to} />}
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
    </section>
  );
}

/**
 * One line a lift, the 1RM. The 3RM and 5RM are the same estimate at fixed
 * shares of it, so they are figures beside the line and not two more lines under
 * it, which they were until December 22, 2026.
 */
export function Maxes(props: Props) {
  const { lifts, breaks, from, start, to, today } = props;
  const { x, on, brk, live, bind } = useYear(props, "maxes");

  return (
    <section className="card fc lh lh-maxes">
      <header>
        <h2>Estimated maxes</h2>
        <p className="tnum" data-live={live ? "" : undefined}>
          {live ? formatDay(on, today) : "At the last heavy day"}
          {live && brk && <span>, {brk.label}</span>}
        </p>
      </header>
      <p className="lh-foot">
        {typeset(
          "The 1RM each heavy day’s best set points to, by the Epley formula: weight × (1 + reps ÷ 30), with a single left as it was lifted. It’s off by 5–10%, more at higher reps, so the goals only count real sets.",
        )}
      </p>
      <div className="fc-plots">
        <Halves />
        {lifts.map((l) => {
          const seen = l.maxes.filter((p) => p.date >= from && p.date <= to);
          const at = (live ? seen.filter((p) => p.date <= on) : seen).at(-1);
          const last = seen[seen.length - 1];
          const all = seen.map((p) => p.e1);
          const [lo, hi] = [Math.min(...all), Math.max(...all)];
          const y = (v: number) => 92 - ((v - lo) / (hi - lo || 1)) * 80;
          const ruled = rules(lo, hi, last && [last.e1]);
          return (
            <div key={l.id} className="fc-row">
              <div className="lh-says tnum">
                <h3>{l.name}</h3>
                {at && (
                  <>
                    <p>
                      <b>{round(at.e1)}</b> for one, {round(at.e3)} for 3, {round(at.e5)} for 5
                    </p>
                    <p>
                      From {round(at.weightLbs, 1)} × {at.reps} on {monthDay(at.date)}
                    </p>
                  </>
                )}
              </div>
              <div className="fc-plot">
                <Ground breaks={breaks} x={x} from={from} tops={ruled.map(y)} line={live ? on : undefined} />
                <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <path className="lh-best" d={seen.map((p, i) => `${i ? "L" : "M"}${x(p.date)},${y(p.e1)}`).join("")} />
                </svg>
                {seen.map((p) => (
                  <i
                    key={p.date}
                    className="lh-dot"
                    data-old={p.source === "logged" ? undefined : ""}
                    data-ink=""
                    data-here={live && p.date === at?.date ? "" : undefined}
                    style={{ left: pct(x(p.date)), top: pct(y(p.e1)) }}
                  />
                ))}
                {last && (
                  <span className="lh-val tnum" data-after="" style={{ left: pct(x(last.date)), top: pct(y(last.e1)) }}>
                    {round(last.e1)}
                  </span>
                )}
                {ruled.map((v) => (
                  <span key={v} className="fc-target lh-ruled tnum" style={{ top: pct(y(v)) }}>
                    {v}
                  </span>
                ))}
              </div>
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
        <Months x={x} from={from} start={start} to={to} />
      </div>
    </section>
  );
}
