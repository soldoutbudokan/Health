import Link from "next/link";
import { addDays, dayNumber, round, toDateKey } from "@/lib/nutrition";
import { dateRange, dayName, monthDay, typeset } from "@/lib/labels";
import { readBreaks, readCheckins, readSessions, readTrainingGoals, readWorkouts } from "@/lib/trainingFile";
import {
  bodyweightSeries,
  dailyDaysIn,
  goalProgress,
  gymSessionsIn,
  latestSession,
  liftSeries,
  projectionSeries,
  rmSeries,
  sameExercise,
  trainingDaysIn,
  weekStrip,
  weeksSinceDeload,
  type GoalProgress,
} from "@/lib/training";
import type { WorkoutSet } from "@/lib/trainingTypes";
import { trainingByDay } from "@/lib/dayTraining";
import { readLastStretch } from "@/lib/lastStretchFile";
import { BodyweightChart } from "@/components/BodyweightChart";
import { Maxes, TopSets, type LiftRow } from "@/components/LiftHistory";
import { Caret, Check } from "@/components/Marks";
import { SessionCard } from "@/components/SessionCard";
import { WeekStrip } from "@/components/WeekStrip";
import { CUT_TARGET } from "@/data/nextBlock";

/**
 * The 2026 lifting in full: the six goals, every top set since January, the
 * estimates drawn from them, and the weeks off that explain the gaps. Not in
 * the nav; `/program` links here and back.
 *
 * Server component: it reads the training files at build time, and only the
 * charts ship any JavaScript. The build day is worked out here and handed down,
 * so a label can't say one day while pre-rendering and another on hydration.
 */

export const metadata = { title: "Training · Health" };

/** How far before the August baseline the charts start. Seven months puts January's numbers and the layoff in frame. */
const LOOKBACK_DAYS = 212;

const unitOf = (g: GoalProgress["goal"]) => (g.metric === "weight" ? `lb × ${g.reps ?? 5}` : "reps");

/** The sets of `reps` or more that beat every one before them. */
function bests(sets: WorkoutSet[], exercise: string, reps: number) {
  const out: { date: string; value: number; reps: number }[] = [];
  const did = sets
    .filter((s) => sameExercise(s.exercise, exercise) && (s.reps ?? 0) >= reps && s.weightLbs !== undefined)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const s of did) {
    const top = out[out.length - 1];
    if (top && s.weightLbs! <= top.value) continue;
    // Two in one session are one step.
    if (top?.date === s.date) out.pop();
    out.push({ date: s.date, value: s.weightLbs!, reps: s.reps! });
  }
  return out;
}

export default function TrainingPage() {
  const sets = readWorkouts();
  const sessions = readSessions();
  const breaks = readBreaks();
  const goals = readTrainingGoals();
  const today = toDateKey(new Date());
  const from = addDays(goals.baselineOn || today, -LOOKBACK_DAYS);

  const latest = latestSession(sessions);
  const last = latest && trainingByDay([latest], sets, readLastStretch())[latest.date][0];
  const progress = goalProgress(goals, sets, today);
  const bodyweight = bodyweightSeries(readCheckins(), sessions);

  const lifts: LiftRow[] = goals.goals
    .filter((g) => g.metric === "weight")
    .map((g) => ({
      id: g.id,
      name: g.name,
      target: g.target,
      reps: g.reps ?? 5,
      pace: { from: goals.baselineOn, fromValue: g.baseline, to: goals.deadline },
      projection: projectionSeries(goals, g.id),
      bests: bests(sets, g.exercise, g.reps ?? 5),
      sets: liftSeries(sets, g.exercise).map(({ date, value, reps, source }) => ({ date, value, reps, source })),
      maxes: rmSeries(sets, g.exercise),
      note: g.note,
    }));

  const off = [...breaks].filter((b) => b.start <= today).reverse();
  const offDays = off.reduce((s, b) => s + dayNumber(b.end < today ? b.end : today) - dayNumber(b.start) + 1, 0);
  const strip = { from: addDays(today, -6), to: today };

  return (
    <div className="iron">
      <div className="board">
        <div className="iron-in">
          <h1>Training</h1>
          <p className="board-lede">
            The 2026 goals and every top set since January. What each session was checked against is the{" "}
            <Link href="/program">Program</Link>, and what comes next is <Link href="/next-block">Next Block (2027)</Link>.
          </p>
          <ul className="figs figs-6 tnum">
            {progress.map((p) => {
              const { goal } = p;
              if (goal.metric === "skill") {
                return (
                  <li key={goal.id} className="figs-words">
                    <h2>{goal.name}</h2>
                    <p>Counted by milestone and not by a number: a rim grab, a hang, an attempt.</p>
                  </li>
                );
              }
              const hit = p.current !== undefined && p.current >= goal.target;
              return (
                <li key={goal.id}>
                  <h2>{goal.name}</h2>
                  <p className="fig">
                    {p.current ?? "–"}
                    <small>{unitOf(goal)}</small>
                  </p>
                  <p data-hit={hit ? "" : undefined}>
                    {hit ? (
                      <>
                        <Check size={13} /> {goal.baseline >= goal.target ? "Held since August" : `Hit on ${monthDay(p.currentSet!.date)}`}
                      </>
                    ) : (
                      `Of ${goal.target}, on ${p.currentSet ? monthDay(p.currentSet.date) : "no set yet"}`
                    )}
                  </p>
                  {p.projected !== undefined && <p>January&rsquo;s sheet: {round(p.projected)}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="floor">
        <div className="iron-in space-y-5 lg:space-y-6">
          <TopSets lifts={lifts} breaks={breaks} from={from} start={goals.baselineOn} to={goals.deadline} today={today} />
          <Maxes lifts={lifts} breaks={breaks} from={from} start={goals.baselineOn} to={goals.deadline} today={today} />

          <div className="halves">
            <div>
              {last ? (
                <section className="last">
                  <h2 className="floor-head">
                    Last session, <span>{dayName(latest!.date, today)}</span>
                  </h2>
                  <SessionCard session={last} facts={last.facts} />
                </section>
              ) : (
                <p className="card empty">No sessions logged yet.</p>
              )}
            </div>
            <div>
              <div className="card strip-card">
                <WeekStrip
                  week={weekStrip(sessions, breaks, today)}
                  gymThisWeek={gymSessionsIn(sessions, strip.from, strip.to)}
                  daysThisWeek={trainingDaysIn(sessions, strip.from, strip.to)}
                  dailyThisWeek={dailyDaysIn(sessions, strip.from, strip.to)}
                  sinceDeload={weeksSinceDeload(sessions, breaks, today)}
                  end={today}
                  today={today}
                />
              </div>
              {bodyweight.length > 0 && (
                <div className="grows">
                  <BodyweightChart points={bodyweight} target={CUT_TARGET} today={today} />
                </div>
              )}
            </div>
          </div>

          {off.length > 0 && (
            <details className="card fold off">
              <summary>
                <h2>Time off</h2>
                <span className="tnum">
                  {off.length} stretches, {offDays} days
                </span>
                <Caret className="fold-caret" size={16} />
              </summary>
              <ul>
                {off.map((b) => (
                  <li key={b.start}>
                    <h3>{b.label}</h3>
                    <p className="tnum">{dateRange(b.start, b.end)}</p>
                    {b.note && <p>{typeset(b.note)}</p>}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
