import { Fraunces, Public_Sans } from "next/font/google";
import {
  BEFORE,
  BLOCK_END,
  BLOCK_START,
  CUT,
  CUT_TARGET,
  DUNK,
  GOALS,
  HYPERMOBILITY,
  JUMP_TESTS,
  KEY_DATES,
  LOADS,
  LOAD_GROUPS,
  NORMAL_WEEK,
  PRESS_FROM,
  PRESS_LINES,
  PRESS_TOOLS,
  PROGRESSION,
  RESTING_HR,
  RULES,
  RUN_TOP,
  SHORT_WEEKS,
  VISIT_ORDER,
  cellWord,
  deloadOf,
  dunkVerticalIn,
  jumpInches,
  leadSlot,
  pieceById,
  pressWeight,
  type JumpTest,
  type LoadId,
  type Slot,
  type WeekDay,
} from "@/data/nextBlock";
import { NextBlockCalendar } from "@/components/NextBlockCalendar";
import { Caret } from "@/components/Marks";
import { NextBlockSeason } from "@/components/NextBlockSeason";
import { StillFigures } from "@/components/StillFigures";
import { Part, hueOf, type HeavyExtras, type LatestMap } from "@/components/NextBlockSession";
import { typeset } from "@/lib/labels";
import { addDays, parseDateKey, round, toDateKey } from "@/lib/nutrition";
import { bestWeight, bodyweightSeries, canonical, sameExercise, weeklyAverage } from "@/lib/training";
import type { Checkin, WorkoutSet } from "@/lib/trainingTypes";
import { readCheckins, readSessions, readWorkouts } from "@/lib/trainingFile";
import { trapBarRampFor } from "@/lib/lastStretch";
import { blockPhases, blockSeason, latestLoads } from "@/lib/nextBlockCalendar";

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
 * The look, a hardwood court and a navy scoreboard, was picked on November 4,
 * 2026 from four samples, and lives in `arena.css` under `.arena`. It was
 * redrawn to that idea on December 22, 2026: the page fills the window, the
 * floor is boards, and the scoreboard carries the half-year as a chart, so the
 * far blocks of the calendar can start folded. The scoreboard is navy only in
 * the dark since that night, by request. The header's three boxes are
 * the owner's: resting heart rate, the vertical a dunk needs and the best
 * incline press on each tool, each with its date.
 *
 * It was eleven phone screens long that morning and is about four and a half
 * now. Each goal keeps its two numbers in view and folds the how away; one block
 * of the calendar stands open; and what is only looked up, the short weeks, the
 * dates and the finished lifts among it, is under Reference.
 *
 * A day in the week opens to its sessions, asked for on November 29, 2026:
 * each tile is the `<summary>` of a `<details>`, and the seven share a name so
 * one closes when another opens. Reference material sits in closed
 * `<details>` too. Both work without JavaScript, so the snapshot keeps them.
 */

export const metadata = { title: "Next Block (2027) · Health" };

// The site's Fraunces and Public Sans, from December 30, 2026. The tight face
// is Public Sans too, since Fraunces has no condensed cut.
const display = Fraunces({ subsets: ["latin"], axes: ["opsz"], variable: "--font-arena-display" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-arena-body" });
const condensed = Public_Sans({ subsets: ["latin"], variable: "--font-arena-condensed" });

/* ------------------------------------------------------------ the header */

/** "Sep 5", with its year only once that isn't the build's own. */
function shortDay(date: string): string {
  const year = date.slice(0, 4) === toDateKey(new Date()).slice(0, 4) ? undefined : "numeric";
  return typeset(parseDateKey(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year }));
}

/** The best jump of the last day with one: off the run-up, or standing where that is all there is. */
function lastJump(): { inches: string; date: string } | undefined {
  const last = JUMP_TESTS.map((j) => j.date).sort().at(-1);
  if (!last) return undefined;
  const best = (kind: JumpTest["kind"]) =>
    Math.max(0, ...JUMP_TESTS.filter((j) => j.date === last && j.kind === kind).map(jumpInches));
  return { inches: (best("approach") || best("standing")).toFixed(1), date: last };
}

/** A number and what it is. `now` is where something stands, in the goals' orange. */
interface Figure {
  now?: boolean;
  value: string;
  under: string;
}

/**
 * A header box: where the figure stands and where it is meant to get to, in the
 * goals' two colours. Each number has its own caption, so neither can be taken
 * for the other. Only what has been measured is here, since December 22, 2026:
 * a dash apiece for a jump, a machine and dumbbells nobody had logged made half
 * the header blank.
 */
function Stat({ label, figures }: { label: string; figures: Figure[] }) {
  return (
    <div className="nb-stat" data-figures={figures.length}>
      <dt>{label}</dt>
      {figures.map((f) => (
        <dd key={f.under} className={f.now ? "nb-stat-now" : undefined}>
          <b className="tnum">{f.value}</b>
          <span>{f.under}</span>
        </dd>
      ))}
    </div>
  );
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

/* -------------------------------------------------------------- the week */

function WeekTile({
  day,
  index,
  heavy,
  latest,
}: {
  day: WeekDay;
  /** Its place among the days with a session, for the panel to find the row's left edge. */
  index: { all: number; on: number };
  heavy: HeavyExtras;
  latest: LatestMap;
}) {
  if (day.slots.length === 0) {
    return (
      <li className="nb-wk" data-off>
        <span className="nb-wk-day">{day.day}</span>
        <span className="nb-wk-off">Off</span>
      </li>
    );
  }
  const lead = leadSlot(day.slots, day.lead)!;
  const piece = pieceById(lead.id);
  const sub = lead.minutes !== undefined ? `${lead.minutes} min` : piece.tile.sub;
  const extras = day.slots.filter((s) => s !== lead).map((s) => cellWord(s.id));
  return (
    <li className="nb-wk" style={{ "--all": index.all, "--on": index.on } as React.CSSProperties}>
      <details name="week">
        <summary>
          <span className="nb-wk-day">{day.day}</span>
          <span className="nb-wk-tile" data-hue={hueOf(day.slots, day.lead)}>
            <span className="nb-wk-name">{piece.tile.big}</span>
            <span className="nb-wk-more">{[sub, ...extras].filter(Boolean).join(", ")}</span>
            <Caret className="nb-caret" size={14} />
          </span>
        </summary>
        <div className="nb-wk-panel arena-panel">
          {day.slots.map((slot) => (
            <Part key={slot.id} slot={slot} latest={latest} heavy={heavy} />
          ))}
        </div>
      </details>
    </li>
  );
}

/**
 * One day of a short week, as a tile in the calendar's words: the session that
 * leads and what goes with it. The short jumps open Thursday, but the chest is
 * the day.
 */
function ShortDay({ when, slots }: { when: string; slots: Slot[] }) {
  const lead = slots.find((s) => s.id === "B2" && slots[0].id === "J2") ?? slots[0];
  const piece = pieceById(lead.id);
  const with_ = [
    lead.minutes !== undefined ? `${lead.minutes} min` : piece.tile.sub,
    ...slots.filter((s) => s !== lead).map((s) => cellWord(s.id)),
  ];
  return (
    <li data-hue={hueOf([lead])}>
      <span>{when}</span>
      <span className="nb-tile-name">{piece.tile.big}</span>
      <span>{with_.filter(Boolean).join(", ")}</span>
    </li>
  );
}

const ORDINAL = ["1st", "2nd", "3rd"];

/* ------------------------------------------------------------- the goals */

/**
 * The headline resting heart rate: the mean of the readings in the seven days to today, or
 * the last reading with its date when that week has none. The daily readings stay as logged.
 */
function restingHrNow(checkins: Checkin[], today: string): { bpm: number; under: string } | undefined {
  const readings = checkins
    .filter((c) => c.restingHrBpm !== undefined && c.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const from = addDays(today, -6);
  const week = readings.filter((c) => c.date >= from);
  if (week.length > 0) {
    const mean = week.reduce((sum, c) => sum + c.restingHrBpm!, 0) / week.length;
    return { bpm: Math.round(mean), under: week.length === 1 ? shortDay(week[0].date) : "7-day average" };
  }
  const last = readings.at(-1);
  return last && { bpm: last.restingHrBpm!, under: shortDay(last.date) };
}

/** Where each goal stands today, read from the log. A goal nothing has measured yet says so. */
function goalNow(
  checkins: Checkin[],
  sets: WorkoutSet[],
  today: string,
  weight?: { date: string; lbs: number },
) {
  const latest = (pick: (c: Checkin) => number | undefined) =>
    checkins
      .filter((c) => pick(c) !== undefined)
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1);
  const hr = restingHrNow(checkins, today);
  const chest = latest((c) => c.chestIn);
  const jump = JUMP_TESTS.filter((j) => j.kind === "approach").sort((a, b) => jumpInches(a) - jumpInches(b)).at(-1);
  const runNames = LOADS.runWalk.log ?? [];
  const run = sets
    .filter((s) => s.durationMin !== undefined && runNames.some((n) => sameExercise(s.exercise, n)))
    .sort((a, b) => a.durationMin! - b.durationMin!)
    .at(-1);
  /** `what` names the reading where there is room; a phone has the goal's own name beside it. */
  const now: Record<
    string,
    { figure?: string; unit?: string; what?: string; under: string; target: string; targetUnit?: string; targetUnder?: string }
  > = {
    "Resting heart rate": {
      figure: hr ? `${hr.bpm}` : undefined,
      unit: "bpm",
      under: hr ? hr.under : "None logged yet",
      target: `${RESTING_HR.min}–${RESTING_HR.max}`,
      targetUnit: "bpm",
      targetUnder: "on waking",
    },
    Abs: {
      figure: weight ? `${round(weight.lbs, 1)}` : undefined,
      unit: "lb",
      under: weight ? "7-day average" : "No weigh-in yet",
      target: `${CUT_TARGET.min}–${CUT_TARGET.max}`,
      targetUnit: "lb",
      targetUnder: "or when they show",
    },
    Dunk: {
      figure: jump ? jumpInches(jump).toFixed(1) : undefined,
      unit: "in",
      what: jump && "Approach jump, ",
      under: jump ? shortDay(jump.date) : "No jump measured yet",
      target: `~${Math.round(dunkVerticalIn)}`,
      targetUnit: "in",
      targetUnder: "vertical by the first try, May 22",
    },
    "Half marathon": {
      figure: run ? `${round(run.durationMin!)}` : undefined,
      unit: "min",
      what: run && "Longest run, ",
      under: run ? shortDay(run.date) : "No run logged yet",
      target: `${RUN_TOP}`,
      targetUnit: "min",
      targetUnder: "run by Jun 6, then 2 hours on Oct 17",
    },
    "Chest, arms and shoulders": {
      figure: chest ? `${chest.chestIn}` : undefined,
      unit: "in",
      what: chest && "Chest tape, ",
      under: chest ? shortDay(chest.date) : "No tape yet",
      target: "Bigger",
      targetUnder: "by tape and mirror",
    },
  };
  return now;
}

/** The order the owner put them in on November 28, 2026: the heart, the cut, the run, then the lifts and the jump. */
const GOAL_ORDER = ["Resting heart rate", "Abs", "Half marathon", "Dunk", "Chest, arms and shoulders"];

/* --------------------------------------------------------- shared pieces */

function Section({
  id,
  title,
  sub,
  children,
}: {
  id?: string;
  title: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="nb-section">
      <div className="nb-head">
        <h2>{title}</h2>
        {sub && <p>{typeset(sub)}</p>}
      </div>
      {children}
    </section>
  );
}

function Fold({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="nb-fold">
      <summary>
        <span>{title}</span>
        <Caret className="nb-caret" size={18} />
      </summary>
      <div className="nb-fold-body">{children}</div>
    </details>
  );
}

function Facts({ rows }: { rows: { what: string; detail: string }[] }) {
  return (
    <dl className="nb-facts">
      {rows.map((r) => (
        <div key={r.what}>
          <dt>{typeset(r.what)}</dt>
          <dd>{typeset(r.detail)}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function NextBlockPage() {
  const today = toDateKey(new Date());
  const workouts = readWorkouts();
  const sessions = readSessions();
  const checkins = readCheckins().filter((c) => c.date <= today);
  const best = bestWeight(workouts, "Trap bar deadlift", 5);
  const heavy: HeavyExtras = {
    ramp: trapBarRampFor(240, 5),
    light: trapBarRampFor(deloadOf(240, "trapBar"), 5),
    best:
      best?.weightLbs !== undefined && best.reps !== undefined
        ? { weight: best.weightLbs, reps: best.reps }
        : undefined,
  };
  const latest = latestLoads(workouts);
  const hr = restingHrNow(checkins, today);
  const presses = PRESS_TOOLS.flatMap((tool): Figure[] => {
    const best = bestPress(workouts, tool.log);
    return best
      ? [{ now: true, value: typeset(`${best.weightLbs} × ${best.reps}`), under: `${tool.short}, ${shortDay(best.date)}` }]
      : [];
  });
  const jump = lastJump();
  const on = NORMAL_WEEK.filter((d) => d.slots.length > 0);
  const phases = blockPhases(sessions, workouts, today);
  const season = blockSeason(workouts, today);
  const now = goalNow(checkins, workouts, today, weeklyAverage(bodyweightSeries(checkins, sessions)).at(-1));

  const goals = GOAL_ORDER.map((name) => GOALS.find((g) => g.name === name)!);
  const lifts = GOALS.filter((g) => g.state !== "new");
  const before = today < BLOCK_START;
  const inside = !before && today <= BLOCK_END;
  const behind = KEY_DATES.filter((d) => d.until < today);
  const ahead = KEY_DATES.filter((d) => d.until >= today);

  return (
    <div className={`${display.variable} ${body.variable} ${condensed.variable} arena`}>
      <StillFigures />
      <header className="nb-board">
        <div className="nb-in">
          <h1>
            Next Block <span>(2027)</span>
          </h1>
          <p className="nb-dates">January 4 to June 27</p>
          <p className="nb-intro">
            Cardio first: the heart rate, the cut and the run. One heavy day a week holds the strength, the
            chest gets three sessions and the jumps get two.
          </p>
          <ul className="nb-jumps">
            {inside && (
              <li>
                <a href="#today">Today</a>
              </li>
            )}
            {/* A phone has room for four, and the calendar is on its first screen. */}
            {!inside && (
              <li className={before ? "nb-wide" : undefined}>
                <a href="#calendar">Calendar</a>
              </li>
            )}
            {before && (
              <li>
                <a href="#before">
                  Before <span className="nb-wide">January</span>
                  <span className="nb-narrow">Jan</span> 4
                </a>
              </li>
            )}
            <li>
              <a href="#week">The week</a>
            </li>
            <li>
              <a href="#goals">Goals</a>
            </li>
            <li>
              <a href="#reference">Reference</a>
            </li>
          </ul>
          <dl className="nb-stats">
            <Stat
              label="Resting heart rate"
              figures={[
                ...(hr ? [{ now: true, value: `${hr.bpm}`, under: hr.under }] : []),
                { value: `${RESTING_HR.min}–${RESTING_HR.max}`, under: "bpm, the goal" },
              ]}
            />
            <Stat
              label="Dunk vertical"
              figures={[
                ...(jump ? [{ now: true, value: jump.inches, under: shortDay(jump.date) }] : []),
                {
                  value: `~${Math.round(dunkVerticalIn)}`,
                  under: typeset(jump ? "in needed" : `in, on a ${DUNK.reachM} m reach`),
                },
              ]}
            />
            <Stat label="Incline press, lb" figures={presses} />
          </dl>
          <NextBlockSeason season={season} />
        </div>
      </header>

      <div className="nb-floor">
        <div className="nb-in">
          <Section
            id="calendar"
            title="Calendar"
            sub="Tap a day for its sessions and weights."
          >
            <NextBlockCalendar phases={phases} latest={latest} heavy={heavy} today={today} />
          </Section>

          {before && (
            <Section id="before" title="Before January 4">
              <div className="arena-panel nb-dates-panel nb-two">
                <Timeline rows={BEFORE} />
              </div>
            </Section>
          )}

          <Section
            id="week"
            title="The week"
            sub="Four fixed sessions, and Wednesday's floats to any free weekday. Monday is heavy because the machines are free then. The weekend is fasted, so it gets the jumps and the cardio. A week with fewer free days is under Reference."
          >
            <ol className="nb-wks">
              {NORMAL_WEEK.map((d, i) => (
                <WeekTile key={d.day} day={d} index={{ all: i, on: on.indexOf(d) }} heavy={heavy} latest={latest} />
              ))}
            </ol>
          </Section>

          <Section id="goals" title="Goals">
            <div className="nb-goals">
              <ul>
                {goals.map((g) => {
                  const n = now[g.name];
                  return (
                    <li key={g.name}>
                      <details>
                        <summary>
                          <h3>{g.name}</h3>
                          <p className="nb-goal-now">
                            {n.figure && (
                              <b>
                                {n.figure} <small>{n.unit}</small>
                              </b>
                            )}
                            <span>
                              {n.what && <span className="nb-goal-what">{n.what}</span>}
                              {n.under}
                            </span>
                          </p>
                          <p className="nb-goal-to">
                            <b>
                              {n.target} {n.targetUnit && <small>{n.targetUnit}</small>}
                            </b>
                            <span>{n.targetUnder && typeset(n.targetUnder)}</span>
                          </p>
                          <Caret className="nb-caret" size={16} />
                        </summary>
                        <p className="nb-goal-plan">{typeset(g.plan)}</p>
                      </details>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Section>

          <Section id="reference" title="Reference">
            <div className="arena-panel nb-folds">
              <Fold title="How it goes up">
                <p className="nb-lede">
                  No day carries a dated weight, because a lift goes up when its last sets earn it.
                  Each card prints the lift&rsquo;s rule under its weight. The cardio is dated, and
                  its steps are on the days.
                </p>
                <Facts rows={PROGRESSION.map((r) => ({ what: r.what, detail: r.rule }))} />
              </Fold>

              <Fold title="The rules for moving a session">
                <Facts rows={RULES.map((r) => ({ what: r.rule, detail: r.detail }))} />
                <div className="nb-order">
                  <p>
                    Within one visit, fast work first and easy work last. A short warmup on the bike or
                    sled is the only exception.
                  </p>
                  <ol>
                    {VISIT_ORDER.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </Fold>

              <Fold title="When fewer weekdays are free">
                <p className="nb-lede">
                  Four heavy days in a month hold the goals; a month of cardio is what moves the heart rate.
                  Sunday&rsquo;s 75 minutes gives way to the block&rsquo;s own figure once that is longer.
                </p>
                {SHORT_WEEKS.filter((w) => w.weekdays.length < 3).map((w) => (
                  <div key={w.free} className="nb-short">
                    <p className="nb-short-free">
                      <span className="nb-fig">{w.free}</span> free
                    </p>
                    <ol className="nb-short-days">
                      {ORDINAL.map((nth, i) =>
                        w.weekdays[i] ? (
                          <ShortDay key={nth} when={nth} slots={w.weekdays[i]} />
                        ) : (
                          <li key={nth} aria-hidden="true" />
                        ),
                      )}
                      <ShortDay when="Sat" slots={w.saturday} />
                      <ShortDay when="Sun" slots={w.sunday} />
                    </ol>
                    {w.note && <p className="nb-short-note">{typeset(w.note)}</p>}
                  </div>
                ))}
              </Fold>

              <Fold title="The incline press, three ways">
                <p className="nb-lede">
                  Every press is on an incline, by choice on Dec 15. In the one trial that compared
                  them, the incline grew the upper chest more than a flat press and the rest of the
                  chest the same. Set the bench at about 30°: past 45° the press becomes a shoulder
                  press. For size the bar, the machine and dumbbells count the same, so take whichever
                  is free and the wrist likes, on any of the three days. Each tool keeps its own
                  numbers and goes up a step when its sets reach the top of their range. If a first set
                  leaves 3 or more reps, go up a step next time. The flat bench and the 225 number are
                  set aside with this, and dips and the fly keep the lower chest worked.
                </p>
                <table className="nb-table tnum">
                  <caption>Every press line, as first guesses until Dec 29 and January find the real ones</caption>
                  <thead>
                    <tr>
                      <th scope="col">Line</th>
                      {PRESS_TOOLS.map((t) => (
                        <th key={t.id} scope="col">
                          {t.short}
                          {t.unit && <small>{t.unit}</small>}
                        </th>
                      ))}
                      <th scope="col">Goes up a step</th>
                    </tr>
                  </thead>
                  <tbody>
                    {PRESS_LINES.map((l) => (
                      <tr key={l.id}>
                        <th scope="row">
                          {typeset(l.line)} <small>{typeset(l.reps)}</small>
                        </th>
                        {PRESS_TOOLS.map((t) => (
                          <td key={t.id}>{pressWeight(l.id, t.id)}</td>
                        ))}
                        <td>{typeset(l.then)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Facts
                  rows={PRESS_TOOLS.map((t) => ({
                    what: t.name,
                    detail: `${t.setup}. A step is ${t.step[0].toLowerCase()}${t.step.slice(1)}. The first guess: ${PRESS_FROM[t.id]}`,
                  }))}
                />
              </Fold>

              <Fold title="Starting weights, and where each comes from">
                <p className="nb-lede">
                  A number for every lift, each from a set in your log. Where the log has never held
                  the lift, the number is reasoned from one beside it and marked a guess: the first
                  session corrects it. The presses are in the table above. Once a lift is logged in the
                  block, its card leads with the last sets in place of the number here. A deload takes
                  everything with a weight down 10–15%.
                </p>
                {LOAD_GROUPS.map((group) => (
                  <div key={group} className="nb-loads">
                    <h4>{group}</h4>
                    <ul>
                      {(Object.keys(LOADS) as LoadId[])
                        .filter((id) => LOADS[id].group === group)
                        .map((id) => {
                          const l = LOADS[id];
                          return (
                            <li key={id}>
                              <p>
                                <strong>{l.name}</strong>
                                <b className="tnum">
                                  {l.start}
                                  {l.guess && <small> a guess</small>}
                                </b>
                              </p>
                              <p>{typeset(l.from)}</p>
                              <p>{typeset(l.then)}.</p>
                            </li>
                          );
                        })}
                    </ul>
                  </div>
                ))}
              </Fold>

              <Fold title="The 2026 lifts, and what holds them">
                <Facts rows={lifts.map((g) => ({ what: `${g.name}, ${g.target}`, detail: g.plan }))} />
              </Fold>

              <Fold title="What was cut, and why">
                <Facts rows={CUT.map((c) => ({ what: c.what, detail: c.why }))} />
              </Fold>

              <Fold title="Hypermobility">
                <ul className="nb-bullets">
                  {HYPERMOBILITY.map((h) => (
                    <li key={h}>{typeset(h)}</li>
                  ))}
                </ul>
              </Fold>

              <Fold title="Key dates">
                <Timeline rows={ahead} />
                {behind.length > 0 && (
                  <>
                    <h4 className="nb-behind">Behind you</h4>
                    <Timeline rows={behind} />
                  </>
                )}
              </Fold>

              {!before && (
                <Fold title="Before January 4">
                  <Timeline rows={BEFORE} />
                </Fold>
              )}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

/** When, and what, with the detail a tap away. A date that repeats is said once. */
function Timeline({ rows }: { rows: { when: string; what: string; detail: string; travel?: boolean }[] }) {
  const half = Math.ceil(rows.length / 2);
  return (
    <ol className="nb-timeline" style={{ "--half": half } as React.CSSProperties}>
      {rows.map((c, i) => (
        <li
          key={`${c.when}-${c.what}`}
          data-again={rows[i - 1]?.when === c.when || undefined}
          data-half={i === half || undefined}
        >
          <details>
            <summary>
              <span className="nb-when">{c.when}</span>
              <span className="nb-what">{c.what}</span>
              <Caret className="nb-caret" size={16} />
            </summary>
            <p>{typeset(c.detail)}</p>
          </details>
        </li>
      ))}
    </ol>
  );
}
