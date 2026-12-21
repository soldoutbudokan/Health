import { Fragment } from "react";
import Link from "next/link";
import { Barlow, Big_Shoulders } from "next/font/google";
import {
  BEFORE,
  CUT,
  GOALS,
  HYPERMOBILITY,
  KEY_DATES,
  LOADS,
  LOAD_GROUPS,
  NORMAL_WEEK,
  PRESS_FROM,
  PRESS_LINES,
  PRESS_TOOLS,
  PROGRESSION,
  RULES,
  SHORT_WEEKS,
  VISIT_ORDER,
  leadSlot,
  pieceById,
  pressWeight,
  type LoadId,
  type PieceKind,
  type Slot,
  type WeekDay,
  DUNK,
  JUMP_TESTS,
  dunkVerticalIn,
  verticalFromAirTime,
} from "@/data/nextBlock";
import { NextBlockCalendar } from "@/components/NextBlockCalendar";
import { SessionCard, type LatestMap } from "@/components/NextBlockSession";
import { TrapBarSetup } from "@/components/TrapBarSetup";
import { parseDateKey, toDateKey } from "@/lib/nutrition";
import { bestWeight, canonical } from "@/lib/training";
import type { WorkoutSet } from "@/lib/trainingTypes";
import { readCheckins, readSessions, readTrainingGoals, readWorkouts } from "@/lib/trainingFile";
import { readLastStretch } from "@/lib/lastStretchFile";
import { goalTracks, trapBarRampFor, type GoalTrack, type RampStep } from "@/lib/lastStretch";
import { blockPhases, latestLoads } from "@/lib/nextBlockCalendar";

/**
 * Next Block (2027), rendered from `src/data/nextBlock.ts`: the block's
 * calendar from January 4 to June 27, 2027, what a week is made of, and the
 * rules for moving the pieces when the week doesn't go to plan. The days
 * before January 4, the trial heavy days and the first of BC among them, stay
 * on `/last-stretch`.
 *
 * The calendar, the page's name and a suggested weight on every lift were
 * asked for on December 15, 2026. The calendar dates the template and ticks a
 * day from `data/sessions.csv`; each lift's weight is a row of `LOADS`, with
 * its last logged sets read from `data/workouts.csv` beside it.
 *
 * The look — a hardwood court and a navy scoreboard — was picked on November
 * 4, 2026 from four samples, and lives in globals.css under `.arena`. The
 * progress bars read the log through `goalTracks()`, so they show the same
 * figures `/last-stretch` does. The header's old three tiles, a countdown and
 * the trap bar and squat top sets, came out on December 15, 2026, by request,
 * and three took their place the same day: resting heart rate, the vertical a
 * dunk needs and the best incline press on each tool, each with its date. A day in the week opens to
 * its sessions, asked for on November 29, 2026: each tile is the `<summary>`
 * of a `<details>`, and the seven share a name so one closes when another
 * opens. Reference material sits in closed `<details>` too. Both work without
 * JavaScript, so the snapshot keeps them.
 */

export const metadata = { title: "Next Block (2027) · Health" };

const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-arena-display" });
const body = Barlow({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-arena-body" });

const TILE: Record<PieceKind, string> = {
  heavy: "arena-tile-heavy",
  bench: "arena-tile-gym",
  jump: "arena-tile-gym",
  cardio: "arena-tile-cardio",
  joint: "arena-tile-joint",
};

function slotLabel(slot: Slot): string {
  const p = pieceById(slot.id);
  return slot.minutes !== undefined ? `${p.short} ${slot.minutes}` : p.short;
}

function Chip({ slot }: { slot: Slot }) {
  const p = pieceById(slot.id);
  return (
    <span className={`${TILE[p.kind]} inline-flex shrink-0 items-center rounded-md px-2 py-1 text-xs font-bold leading-none`}>
      {slotLabel(slot)}
    </span>
  );
}

function Chips({ slots }: { slots: Slot[] }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      {slots.map((s, i) => (
        <Chip key={`${s.id}-${i}`} slot={s} />
      ))}
    </span>
  );
}

/** What the heavy day's panel reads from the log and the plate table. */
interface HeavyExtras {
  ramp?: RampStep[];
  best?: { weight: number; reps: number };
}

/**
 * The trap bar's set on the heavy day: one warmup and one easy set of 5 at
 * 240, last and beltless, by the owner's call on December 14, 2026. Until
 * then this card was the ramp to 300 × 3.
 */
function TrapBarLast({ heavy }: { heavy: HeavyExtras }) {
  if (!heavy.ramp) return null;
  return (
    <section className="arena-panel grid gap-5 p-5 md:col-span-2 md:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-1">
          <p className="arena-eyebrow text-[color:var(--arena-orange-text)]">
            Heavy day · one warmup set, then one easy set
          </p>
          <h3 className="arena-display text-3xl">The trap bar, last</h3>
        </div>
        <Ramp title="No belt" steps={heavy.ramp} />
        <p className="text-sm leading-relaxed text-[color:var(--arena-panel-ink-2)]">
          Capped at 240 since Dec 14, to keep the movement without chasing the number. Two or
          three minutes after the warmup set, then five easy reps. The bar takes one 45, one 35,
          one 25 and one 10 a side, so 240 is the 45, the 35 and the 10. With no belt the breath
          goes into the belly. Stop at the first rep that changes shape, and leave the bar alone
          on a day the back isn&apos;t quiet. The checklist beside this still sets the feet and
          the brace; only the weight is easy.
        </p>
      </div>
      <TrapBarSetup setup={{ top: 240, best: heavy.best }} />
    </section>
  );
}

/** A day's sessions, in the order they're done. */
function DayPanel({ day, heavy, latest }: { day: WeekDay; heavy: HeavyExtras; latest: LatestMap }) {
  return (
    <div className="arena-day-panel grid gap-4 pt-3 md:grid-cols-2">
      {day.slots.map((slot) => (
        <Fragment key={slot.id}>
          <SessionCard piece={pieceById(slot.id)} latest={latest} wide={slot.id === "H"} minutes={slot.minutes} />
          {slot.id === "H" && <TrapBarLast heavy={heavy} />}
        </Fragment>
      ))}
    </div>
  );
}

function DayTile({
  day,
  index,
  heavy,
  latest,
}: {
  day: WeekDay;
  index: number;
  heavy: HeavyExtras;
  latest: LatestMap;
}) {
  if (day.slots.length === 0) {
    return (
      <li className="flex items-center gap-3 sm:flex-col sm:items-stretch sm:gap-1.5">
        <span className="arena-eyebrow w-10 shrink-0 sm:w-auto sm:text-center">{day.day}</span>
        <span className="arena-tile-rest flex-1 rounded-xl px-3 py-3 text-sm font-bold sm:flex sm:min-h-32 sm:items-center sm:justify-center">
          Off
        </span>
      </li>
    );
  }
  const lead = leadSlot(day.slots, day.lead)!;
  const piece = pieceById(lead.id);
  const sub = lead.minutes !== undefined ? `${lead.minutes} min` : piece.tile.sub;
  const extras = day.slots
    .filter((s) => s !== lead)
    .map((s) => (s.minutes !== undefined ? `Zone 2 ${s.minutes} min` : pieceById(s.id).short.toLowerCase()));
  return (
    <li style={{ "--i": index } as React.CSSProperties}>
      <details name="week" className="arena-day group">
        <summary className="flex items-center gap-3 sm:h-full sm:flex-col sm:items-stretch sm:gap-1.5">
          <span className="arena-eyebrow w-10 shrink-0 sm:w-auto sm:text-center">{day.day}</span>
          <span className={`arena-day-tile ${TILE[piece.kind]} relative flex flex-1 items-baseline gap-2 rounded-xl px-3 py-2.5 sm:min-h-32 sm:flex-col sm:items-center sm:justify-center sm:gap-0.5 sm:px-1.5 sm:text-center`}>
            <span className="arena-display text-3xl">{piece.tile.big}</span>
            {sub && <span className="text-xs font-bold">{sub}</span>}
            {extras.length > 0 && (
              <span className="text-xs leading-tight opacity-85">+ {extras.join(", ")}</span>
            )}
            {day.note && <span className="text-xs leading-tight opacity-85">{day.note}</span>}
            <span aria-hidden className="ml-auto self-center text-xl font-bold leading-none sm:absolute sm:right-2 sm:top-1.5">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">&minus;</span>
            </span>
          </span>
        </summary>
        <DayPanel day={day} heavy={heavy} latest={latest} />
      </details>
    </li>
  );
}

function Ramp({ title, steps }: { title: string; steps: RampStep[] }) {
  return (
    <div>
      <div className="arena-eyebrow flex items-baseline justify-between gap-3 text-[color:var(--arena-panel-ink-2)]">
        <span>{title}</span>
        <span>plates a side, 60 lb bar</span>
      </div>
      <ul className="tnum mt-1.5 divide-y text-sm">
        {steps.map((r, i) => (
          <li
            key={i}
            className={`flex items-baseline justify-between gap-x-3 py-1.5 ${r.label === "Top set" ? "font-bold" : "text-[color:var(--arena-panel-ink-2)]"}`}
          >
            <span>
              <span className="inline-block w-16">{r.label}</span>
              {r.weight} × {r.reps}
            </span>
            <span>{r.perSide}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Bar({ track }: { track: GoalTrack }) {
  const current = track.current ?? 0;
  const done = current >= track.target;
  const pct = Math.max(4, Math.min(100, (current / track.target) * 100));
  const colour = done
    ? "var(--arena-done-bar)"
    : track.rider
      ? "var(--arena-bench-bar)"
      : "var(--arena-orange-bright)";
  const label = track.unit === "reps" ? track.name : `${track.name} × 5`;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span>{label}</span>
        <span className="tnum">
          {current} / {track.target}
          {done && " ✓"}
        </span>
      </div>
      <div className="h-2 rounded bg-[var(--arena-track)]">
        <div className="h-full rounded" style={{ width: `${pct}%`, background: colour }} />
      </div>
    </div>
  );
}

function Heading({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <h2 className="arena-display text-3xl">{children}</h2>
      {sub && <p className="max-w-prose text-[15px] font-medium leading-relaxed text-[color:var(--arena-ink-2)]">{sub}</p>}
    </div>
  );
}

function Reference({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="arena-details arena-panel" open={open}>
      <summary className="flex items-center justify-between gap-3 px-5 py-4">
        <span className="arena-display text-xl">{title}</span>
        <span aria-hidden className="arena-caret text-xl transition-transform">›</span>
      </summary>
      <div className="border-t px-5 py-4">{children}</div>
    </details>
  );
}

/** A header box: a label, a big figure and the date under it. */
function Stat({ label, value, unit, under }: { label: string; value: string; unit?: string; under: string }) {
  return (
    <div className="arena-stat">
      <span className="arena-eyebrow arena-stat-label text-[color:var(--arena-on-navy-2)]">{label}</span>
      <span className="arena-display tnum text-4xl leading-none text-[color:var(--arena-orange-bright)] sm:text-5xl">
        {value}
      </span>
      {unit && <span className="arena-eyebrow arena-stat-label text-[color:var(--arena-on-navy-2)]">{unit}</span>}
      <span className="arena-stat-label text-[color:var(--arena-on-navy-2)]">{under}</span>
    </div>
  );
}

/** "Sep 5, 2026", from a local date key. */
function shortDay(date: string): string {
  return parseDateKey(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** The heaviest logged set on one press tool, the most reps breaking a tie, the latest date after that. */
function bestPress(sets: WorkoutSet[], names: string[]): WorkoutSet | undefined {
  const keys = new Set(names.map(canonical));
  return sets
    .filter((s) => keys.has(canonical(s.exercise)) && s.weightLbs !== undefined && s.reps !== undefined)
    .sort(
      (a, b) =>
        (a.weightLbs ?? 0) - (b.weightLbs ?? 0) || (a.reps ?? 0) - (b.reps ?? 0) || a.date.localeCompare(b.date),
    )
    .at(-1);
}

export default function NextBlockPage() {
  const today = toDateKey(new Date());
  const workouts = readWorkouts();
  const tracks = goalTracks(readTrainingGoals(), readLastStretch(), workouts, [
    "deadlift",
    "squat",
    "pullups",
    "dips",
    "bench",
  ]);
  const best = bestWeight(workouts, "Trap bar deadlift", 5);
  const heavy: HeavyExtras = {
    ramp: trapBarRampFor(240, 5),
    best:
      best?.weightLbs !== undefined && best.reps !== undefined
        ? { weight: best.weightLbs, reps: best.reps }
        : undefined,
  };
  const latest = latestLoads(workouts);
  const hr = readCheckins()
    .filter((c) => c.restingHrBpm !== undefined && c.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1);
  const jumps = (["approach", "standing"] as const)
    .map((kind) => JUMP_TESTS.filter((j) => j.kind === kind).sort((a, b) => a.date.localeCompare(b.date)).at(-1))
    .filter((j) => j !== undefined);
  const presses = PRESS_TOOLS.map((tool) => ({
    id: tool.id,
    short: tool.short,
    best: bestPress(workouts, tool.log),
  }));
  const phases = blockPhases(readSessions(), workouts, today);

  const otherGoals = GOALS.filter((g) => g.state === "new");

  return (
    <div
      className={`${display.variable} ${body.variable} arena arena-court -mx-4 -mt-6 space-y-10 px-4 pb-10 pt-6 sm:mx-0 sm:mt-0 sm:rounded-2xl sm:p-8`}
    >
      <header className="arena-scoreboard p-5 sm:p-6">
        <div className="space-y-1 text-center">
          <p className="arena-eyebrow text-[color:var(--arena-orange-bright)]">Jan 4 – Jun 27, 2027</p>
          <h1 className="arena-display text-6xl sm:text-7xl">
            Next Block <span className="whitespace-nowrap text-[color:var(--arena-orange-bright)]">(2027)</span>
          </h1>
          <p className="mx-auto max-w-2xl pt-2 text-sm text-[color:var(--arena-on-navy-2)]">
            Cardio comes first in this block: the heart rate, the cut and the run. One heavy day a
            week holds the strength, the chest gets three sessions with arms and shoulders on two
            of them, and the jumps get two. Every lift has a suggested weight from your log.
          </p>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
          <Stat
            label="Resting HR"
            value={hr ? `${hr.restingHrBpm}` : "–"}
            unit={hr ? "bpm" : undefined}
            under={hr ? shortDay(hr.date) : "none logged"}
          />
          <Stat
            label="Dunk needs"
            value={`~${dunkVerticalIn}`}
            unit="in vertical"
            under={
              jumps.length > 0
                ? jumps.map((j) => `${verticalFromAirTime(j.airTimeS).toFixed(1)} in ${j.kind}, ${shortDay(j.date)}`).join(" · ")
                : `Estimate, ${shortDay(DUNK.asOf)}. No jump filmed yet`
            }
          />
          <div className="arena-stat">
            <span className="arena-eyebrow arena-stat-label text-[color:var(--arena-on-navy-2)]">
              Incline press best
            </span>
            <dl className="mt-1 w-full space-y-0.5">
              {presses.map((p) => (
                <div key={p.id} className="flex flex-wrap items-baseline justify-center gap-x-1.5">
                  <dt className="arena-eyebrow arena-stat-label text-[color:var(--arena-on-navy-2)]">{p.short}</dt>
                  <dd className="arena-display tnum text-lg leading-tight text-[color:var(--arena-orange-bright)] sm:text-xl">
                    {p.best ? `${p.best.weightLbs} × ${p.best.reps}` : "–"}
                  </dd>
                  <dd className="arena-stat-label text-[color:var(--arena-on-navy-2)]">
                    {p.best ? shortDay(p.best.date) : "none yet"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </header>

      <section className="space-y-4">
        <Heading sub="Tap a day for its sessions and the weight for each lift. Outlined is planned, filled is logged, faded passed with nothing logged. Orange is the heavy day, navy is gym work, white is cardio. A session can move inside its week, so a day fills when anything is logged on it. No day carries a dated weight, because a lift goes up when its last sets earn it: each card prints the lift's rule under its weight. The cardio is dated, and its steps are on the days.">
          Calendar
        </Heading>
        <Reference title="How it goes up" open>
          <dl className="grid gap-x-8 gap-y-3 text-sm md:grid-cols-2">
            {PROGRESSION.map((r) => (
              <div key={r.what}>
                <dt className="font-semibold">{r.what}</dt>
                <dd className="leading-snug text-[color:var(--arena-panel-ink-2)]">{r.rule}</dd>
              </div>
            ))}
          </dl>
        </Reference>
        <NextBlockCalendar phases={phases} latest={latest} today={today} />
      </section>

      <section className="space-y-4">
        <Heading sub="Four fixed sessions and one that floats. The heavy day is Monday, when the machines are free, and chest and arms follows on Thursday. The weekend is fasted, so it gets the jumps and the cardio, with a paused press and arms after Saturday's jumps. No run of days is longer than three.">
          A normal week
        </Heading>
        <div className="arena-lines relative overflow-hidden rounded-md p-3 sm:p-4">
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto hidden h-44 w-full sm:block"
            viewBox="0 0 680 176"
            preserveAspectRatio="xMidYMax meet"
          >
            <path d="M250 176 L250 70 L430 70 L430 176" fill="none" stroke="var(--arena-line)" strokeWidth="4" />
            <circle cx="340" cy="70" r="56" fill="none" stroke="var(--arena-line)" strokeWidth="4" />
          </svg>
          <ol className="arena-week relative grid gap-2 sm:grid-cols-7">
            {NORMAL_WEEK.map((d, i) => (
              <DayTile key={d.day} day={d} index={i} heavy={heavy} latest={latest} />
            ))}
          </ol>
        </div>
        <div className="space-y-2 text-sm font-semibold text-[color:var(--arena-ink-2)]">
          <p>
            Tap a day to open its sessions. Orange is the heavy day, navy is gym work, white is
            cardio. No gym day runs past 70 minutes. About 2 hours of Zone 2 a week to start, plus the intervals, with
            Sunday&apos;s growing to 75 minutes in Block 2 and 90 from Block 3. Wednesday&apos;s
            Zone 2 floats to whichever weekday is free, and its minutes go on the weekend when
            none is.
          </p>
          <p>
            If Monday is gone, the heavy day moves to Tuesday and nothing else changes. If it
            can&apos;t go until Wednesday or later, chest and arms takes the paused press&apos;s
            place after Saturday&apos;s jumps, and the intervals and short jumps sit that week out.
          </p>
          <p>
            Every press is on an incline, at about 30°, on the bar, the machine or dumbbells,
            whichever is free. Each keeps its own numbers, and the ones printed are first guesses
            until Dec 29 and the first sessions in January find the real ones.
          </p>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="arena-panel space-y-4 p-5">
          <h2 className="arena-display text-3xl">Rules</h2>
          <ol className="space-y-3">
            {RULES.map((r, i) => (
              <li key={r.rule} className="grid grid-cols-[2rem_1fr] gap-2">
                <span className="arena-display text-2xl text-[color:var(--arena-orange-text)]">{i + 1}</span>
                <span className="text-[15px] leading-snug">
                  <span className="font-semibold">{r.rule}</span>{" "}
                  <span className="text-[color:var(--arena-panel-ink-2)]">{r.detail}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="space-y-2 border-t pt-4">
            <p className="text-sm text-[color:var(--arena-panel-ink-2)]">
              Within one visit, fast work first and easy work last. A short warmup on the bike or
              sled is the only exception.
            </p>
            <ol className="flex flex-wrap items-center gap-1.5 text-sm font-semibold">
              {VISIT_ORDER.map((step, i) => (
                <li key={step} className="flex items-center gap-1.5">
                  <span className="rounded-md border px-2 py-1">{step}</span>
                  {i < VISIT_ORDER.length - 1 && <span aria-hidden>→</span>}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="arena-scoreboard space-y-4 p-5">
          <h2 className="arena-display text-3xl">Progress</h2>
          <div className="space-y-3">
            {tracks.map((t) => (
              <Bar key={t.id} track={t} />
            ))}
          </div>
          <ul className="arena-rule-navy space-y-2 pt-4 text-sm">
            {otherGoals.map((g) => (
              <li key={g.name}>
                <span className="font-semibold">{g.name}:</span>{" "}
                <span className="text-[color:var(--arena-on-navy-2)]">{g.target}. {g.plan}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="space-y-4">
        <Heading sub="The weekend always happens, so a short week is a question of how many weekdays are free. Four heavy days in a month hold the goals; a month of cardio is what moves the heart rate. Sunday's 75 minutes here gives way to the block's own figure once that is longer.">
          Short weeks
        </Heading>
        <div className="arena-panel overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="arena-eyebrow border-b text-left text-[color:var(--arena-panel-ink-2)]">
                <th className="px-5 py-3 font-bold">Free weekdays</th>
                <th className="px-2 py-3 font-bold">Weekdays</th>
                <th className="px-2 py-3 font-bold">Saturday</th>
                <th className="px-5 py-3 pl-2 font-bold">Sunday</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {SHORT_WEEKS.map((w) => (
                <tr key={w.free} className="align-top">
                  <td className="arena-display px-5 py-3 text-3xl text-[color:var(--arena-orange-text)]">{w.free}</td>
                  <td className="px-2 py-3">
                    {w.weekdays.length === 0 ? (
                      <span className="font-semibold">None</span>
                    ) : (
                      <span className="flex flex-wrap items-center gap-1.5">
                        {w.weekdays.map((day, i) => (
                          <span key={i} className="flex items-center gap-1.5">
                            {i > 0 && <span aria-hidden>·</span>}
                            <Chips slots={day} />
                          </span>
                        ))}
                      </span>
                    )}
                    {w.note && (
                      <p className="mt-1.5 max-w-xs text-xs leading-snug text-[color:var(--arena-panel-ink-2)]">{w.note}</p>
                    )}
                  </td>
                  <td className="px-2 py-3">
                    <Chips slots={w.saturday} />
                  </td>
                  <td className="px-5 py-3 pl-2">
                    <Chips slots={w.sunday} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <Heading>Key dates</Heading>
        <ol className="arena-panel divide-y">
          {KEY_DATES.map((c) => (
            <li key={c.when} className="grid gap-x-5 gap-y-0.5 px-5 py-3.5 sm:grid-cols-[11rem_1fr]">
              <span className={`arena-display text-xl ${c.travel ? "text-[color:var(--arena-panel-ink-2)]" : "text-[color:var(--arena-orange-text)]"}`}>
                {c.when}
              </span>
              <span className="text-[15px] leading-snug">
                <span className="font-semibold">{c.what}.</span>{" "}
                <span className="text-[color:var(--arena-panel-ink-2)]">{c.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-3">
        <Heading>Reference</Heading>

        <Reference title="The incline press, three ways">
          <div className="space-y-4 text-sm">
            <p className="max-w-prose leading-relaxed text-[color:var(--arena-panel-ink-2)]">
              Every press is on an incline, by choice on Dec 15. In the one trial that compared
              them, the incline grew the upper chest more than a flat press and the rest of the
              chest the same. Set the bench at about 30°: past 45° the press becomes a shoulder
              press. For size the bar, the machine and dumbbells count the same, so take whichever
              is free and the wrist likes, on any of the three days. Each tool keeps its own
              numbers and goes up a step when its sets reach the top of their range. If a first set
              leaves 3 or more reps, go up a step next time. The flat bench and the 225 number are
              set aside with this, and dips and the fly keep the lower chest worked.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <caption className="arena-eyebrow pb-2 text-left text-[color:var(--arena-panel-ink-2)]">The three tools</caption>
                <thead>
                  <tr className="border-b text-left text-xs text-[color:var(--arena-panel-ink-2)]">
                    <th className="py-2 pr-3 font-semibold">Tool</th>
                    <th className="py-2 pr-3 font-semibold">Set up</th>
                    <th className="py-2 font-semibold">A step</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {PRESS_TOOLS.map((t) => (
                    <tr key={t.id} className="align-top">
                      <td className="py-2 pr-3 font-semibold">{t.name}</td>
                      <td className="py-2 pr-3 text-[color:var(--arena-panel-ink-2)]">{t.setup}</td>
                      <td className="py-2 text-[color:var(--arena-panel-ink-2)]">{t.step}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="overflow-x-auto">
              <table className="tnum w-full min-w-[680px]">
                <caption className="arena-eyebrow pb-2 text-left text-[color:var(--arena-panel-ink-2)]">
                  Every press line, as first guesses
                </caption>
                <thead>
                  <tr className="border-b text-left text-xs text-[color:var(--arena-panel-ink-2)]">
                    <th className="py-2 pr-3 font-semibold">Line</th>
                    <th className="py-2 pr-3 text-right font-semibold">Barbell</th>
                    <th className="py-2 pr-3 text-right font-semibold">Life Fitness press</th>
                    <th className="py-2 pr-3 text-right font-semibold">Dumbbells, a hand</th>
                    <th className="py-2 font-semibold">Goes up a step</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {PRESS_LINES.map((l) => (
                    <tr key={l.id} className="align-top">
                      <td className="py-2 pr-3">
                        {l.line} <span className="text-[color:var(--arena-panel-ink-2)]">{l.reps}</span>
                      </td>
                      <td className="py-2 pr-3 text-right font-semibold">{pressWeight(l.id, "bar")}</td>
                      <td className="py-2 pr-3 text-right font-semibold">{pressWeight(l.id, "machine")}</td>
                      <td className="py-2 pr-3 text-right font-semibold">{pressWeight(l.id, "dumbbell")}</td>
                      <td className="w-[34%] py-2 text-[color:var(--arena-panel-ink-2)]">{l.then}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <p className="arena-eyebrow pb-1.5 text-[color:var(--arena-panel-ink-2)]">Where the first guesses come from</p>
              <ul className="divide-y">
                {PRESS_TOOLS.map((t) => (
                  <li key={t.id} className="py-2">
                    <span className="font-semibold">{t.name}.</span>{" "}
                    <span className="text-[color:var(--arena-panel-ink-2)]">{PRESS_FROM[t.id]}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reference>

        <Reference title="Starting weights, and where each comes from">
          <div className="space-y-4 text-sm">
            <p className="max-w-prose leading-relaxed text-[color:var(--arena-panel-ink-2)]">
              A number for every lift, each from a set in your log. Where the log has never held
              the lift, the number is reasoned from one beside it and marked a guess: the first
              session corrects it. The presses are in the table above. Once a lift is logged in the
              block, its card leads with the last sets in place of the number here. A deload takes
              everything with a weight down 10–15%.
            </p>
            {LOAD_GROUPS.map((group) => (
              <div key={group} className="overflow-x-auto">
                <table className="w-full min-w-[560px]">
                  <caption className="arena-eyebrow pb-1.5 text-left text-[color:var(--arena-orange-text)]">{group}</caption>
                  <tbody className="divide-y">
                    {(Object.keys(LOADS) as LoadId[])
                      .filter((id) => LOADS[id].group === group)
                      .map((id) => {
                        const l = LOADS[id];
                        return (
                          <tr key={id} className="align-top">
                            <td className="w-[24%] py-2 pr-3 font-semibold">{l.name}</td>
                            <td className="tnum w-[46%] py-2 pr-3 text-[color:var(--arena-panel-ink-2)]">
                              <span className="font-bold text-[color:var(--arena-panel-ink)]">
                                {l.start}
                                {l.guess && ", a guess"}
                              </span>
                              . {l.from}
                            </td>
                            <td className="py-2 text-[color:var(--arena-panel-ink-2)]">{l.then}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </Reference>

        <Reference title="What was cut, and why">
          <ul className="divide-y text-sm">
            {CUT.map((c) => (
              <li key={c.what} className="py-2">
                <span className="font-semibold">{c.what}.</span>{" "}
                <span className="text-[color:var(--arena-panel-ink-2)]">{c.why}</span>
              </li>
            ))}
          </ul>
        </Reference>

        <Reference title="Hypermobility">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[color:var(--arena-panel-ink-2)]">
            {HYPERMOBILITY.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </Reference>

        <Reference title="Before Jan 4">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[color:var(--arena-panel-ink-2)]">
            {BEFORE.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Reference>
      </section>

      <footer className="arena-lines-thin flex flex-wrap items-baseline justify-between gap-3 rounded-lg px-5 py-3.5 text-sm font-semibold">
        <span>The dunk: close to a graze before August, and a clean one needs a touch 6–8 inches over the rim.</span>
        <Link
          href="/last-stretch"
          className="underline decoration-2 underline-offset-4 hover:opacity-80"
        >
          Last Stretch (2026) →
        </Link>
      </footer>
    </div>
  );
}
