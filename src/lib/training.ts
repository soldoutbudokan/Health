import { addDays, dayNumber, round } from "./nutrition";
import { PROGRAM, exerciseOn, type PlannedExercise, type PlannedSession } from "@/data/program";
import {
  GYM_SESSIONS,
  type Checkin,
  type Session,
  type SessionType,
  type TrainingBreak,
  type TrainingGoal,
  type TrainingGoals,
  type TrainingSource,
  type WorkoutSet,
} from "./trainingTypes";

/**
 * Everything computed about training. Pure functions over the parsed files,
 * so both the server components and the tests can call them.
 *
 * The one rule that runs through all of it: an absent number is absent, not
 * zero. A session with no bodyweight recorded is not a session at 0 lbs, and
 * a week with no sessions logged is not a week of no training — it might be a
 * week nobody wrote down. `data/breaks.csv` exists to tell those two apart.
 */

/* ------------------------------------------------------------------ names */

/**
 * The same lift gets written a dozen ways across a spreadsheet, a handoff
 * document and whatever gets typed on a given evening: "Pullups", "Pull ups",
 * "pull-ups". Comparison against the plan is worthless if "Cable row" and
 * "Seated row" read as different exercises, so everything is folded to a
 * canonical key before it is matched.
 */
const ALIASES: Record<string, string> = {
  pullup: "pullups",
  pullups: "pullups",
  chinup: "pullups",
  chinups: "pullups",
  bench: "bench press",
  benchpress: "bench press",
  flatbenchpress: "bench press",
  inclinebench: "incline bench press",
  inclinebenchpress: "incline bench press",
  seatedrow: "cable row",
  cablerow: "cable row",
  row: "cable row",
  latpull: "lat pulldown",
  latpulldown: "lat pulldown",
  preachercurl: "preacher curl",
  preachercurls: "preacher curl",
  bayesiancurl: "bayesian cable curl",
  bayesiancurls: "bayesian cable curl",
  bayesiancablecurl: "bayesian cable curl",
  bayesiancablecurls: "bayesian cable curl",
  inclinecurl: "incline dumbbell curl",
  inclinecurls: "incline dumbbell curl",
  inclinedbcurl: "incline dumbbell curl",
  inclinedbcurls: "incline dumbbell curl",
  inclinedumbbellcurl: "incline dumbbell curl",
  inclinedumbbellcurls: "incline dumbbell curl",
  seatedyraise: "seated y raise",
  yraise: "seated y raise",
  dip: "dips",
  dips: "dips",
  deadlift: "trap bar deadlift",
  trapbardeadlift: "trap bar deadlift",
  smithsquat: "smith machine squat",
  smithmachinesquat: "smith machine squat",
  squat: "smith machine squat",
  legcurl: "lying leg curl",
  lyinglegcurl: "lying leg curl",
  lyinghamstringcurl: "lying leg curl",
  hamstringcurl: "lying leg curl",
  jump: "jumps",
  jumps: "jumps",
  maxjumps: "jumps",
  sled: "sled",
  sledpushpull: "sled",
  shoulderwarmup: "shoulder warmup",
  shoulderwarmups: "shoulder warmup",
  pushup: "pushups",
  pushups: "pushups",
};
// Substitutes are deliberately left unaliased so the slot they stood in for
// reads as unfilled: Bulgarian split squat (Smith squat, until it took the
// light lower's slot on Dec 5, 2026), cable lateral raise
// (seated Y raise), lying chest press machine (bench — stack lbs aren't barbell
// lbs, and the bench goal grades real top sets only), and the backwards
// treadmill walk and elliptical (sled).

export function canonical(name: string): string {
  const stripped = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return ALIASES[stripped] ?? name.trim().toLowerCase();
}

export const sameExercise = (a: string, b: string) => canonical(a) === canonical(b);

/* --------------------------------------------------------------- sessions */

export function setsOn(sets: WorkoutSet[], date: string): WorkoutSet[] {
  return sets.filter((s) => s.date === date);
}

/**
 * Every session logged on a date, a lifting day first and otherwise in file
 * order. Two on one day used to be rare (Aug 22 carried a light upper and
 * basketball); since November 11, 2026 the daily routine runs every day, gym
 * days included, so a gym day usually has two.
 */
export function sessionsOn(sessions: Session[], date: string): Session[] {
  const onDay = sessions.filter((s) => s.date === date);
  return [
    ...onDay.filter((s) => GYM_SESSIONS.includes(s.type)),
    ...onDay.filter((s) => !GYM_SESSIONS.includes(s.type)),
  ];
}

/** The session that stands for a date: the lifting day, if there was one. */
export function sessionOn(sessions: Session[], date: string): Session | undefined {
  return sessionsOn(sessions, date)[0];
}

/** The most recent session that was actually logged, if there is one. */
export function latestSession(sessions: Session[]): Session | undefined {
  return sessions.length ? sessions[sessions.length - 1] : undefined;
}

/**
 * Sets belonging to a real session, in the order they were performed. Pass the
 * session type when the day had more than one, so the daily routine's bird
 * dogs don't land on the heavy lower's card.
 */
export function sessionSets(sets: WorkoutSet[], date: string, type?: SessionType): WorkoutSet[] {
  return setsOn(sets, date)
    .filter((s) => s.session && (type === undefined || s.session === type))
    .sort((a, b) => a.order - b.order);
}

/** Distinct exercises in a session, each with its sets, in performed order. */
export function byExercise(sets: WorkoutSet[]): { exercise: string; sets: WorkoutSet[] }[] {
  const out: { exercise: string; sets: WorkoutSet[] }[] = [];
  for (const s of sets) {
    // Matched on the *raw* name, not the canonical one: the sled appears twice
    // in a session as warmup and finisher, and those are two entries, not one.
    const last = out[out.length - 1];
    if (last && last.exercise === s.exercise && last.sets[0].kind === s.kind) {
      last.sets.push(s);
    } else {
      out.push({ exercise: s.exercise, sets: [s] });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ bests */

/**
 * Heaviest weight moved for at least `reps` reps, on or before `asOf`.
 *
 * "At least" rather than "exactly" because a set of 155×6 is strictly better
 * evidence of a 155×5 than a set of 155×5 is, and refusing to count it would
 * hide progress behind a rep-scheme technicality.
 */
export function bestWeight(
  sets: WorkoutSet[],
  exercise: string,
  reps: number,
  asOf?: string,
): WorkoutSet | undefined {
  let best: WorkoutSet | undefined;
  for (const s of sets) {
    if (!sameExercise(s.exercise, exercise)) continue;
    if (s.weightLbs === undefined || s.reps === undefined) continue;
    if (s.reps < reps) continue;
    if (asOf && s.date > asOf) continue;
    if (!best || s.weightLbs > best.weightLbs!) best = s;
  }
  return best;
}

/** Most reps in a single bodyweight set, on or before `asOf`. */
export function bestReps(
  sets: WorkoutSet[],
  exercise: string,
  asOf?: string,
): WorkoutSet | undefined {
  let best: WorkoutSet | undefined;
  for (const s of sets) {
    if (!sameExercise(s.exercise, exercise)) continue;
    if (s.reps === undefined || s.weightLbs !== undefined) continue;
    if (asOf && s.date > asOf) continue;
    if (!best || s.reps > best.reps!) best = s;
  }
  return best;
}

/** The heaviest set of an exercise within one session. */
export function topSet(sets: WorkoutSet[], exercise: string): WorkoutSet | undefined {
  let best: WorkoutSet | undefined;
  for (const s of sets) {
    if (!sameExercise(s.exercise, exercise)) continue;
    if (s.weightLbs === undefined) continue;
    if (!best || s.weightLbs > best.weightLbs!) best = s;
  }
  return best;
}

/**
 * Epley one-rep-max estimate. Exists to compare sets at *different* rep
 * counts — 165×5 against 145×8 — never to overwrite a raw weight with a
 * dressed-up one. The estimated-max chart is its one consumer, and it keeps
 * that rule arithmetically: restating a set at its own rep count is the
 * identity, so an e5RM drawn from a 5-rep set *is* the raw weight. The formula
 * itself breaks that at one rep, where it adds a thirtieth to a weight that was
 * really lifted once, so a single stands as it was.
 *
 * Unrounded, because `rmSeries` derives the 3- and 5-rep figures from this
 * one and rounding belongs at the display edge, not in the middle of a chain.
 */
export function estimated1RM(weightLbs: number, reps: number): number {
  return reps === 1 ? weightLbs : weightLbs * (1 + reps / 30);
}

export interface RmPoint {
  date: string;
  /** The set the day's estimate came from — provenance, shown on hover. */
  weightLbs: number;
  reps: number;
  source: TrainingSource;
  /** The same best set restated at 1, 3 and 5 reps. Unrounded. */
  e1: number;
  e3: number;
  e5: number;
}

/**
 * One point per day for an exercise: the day's best *estimated* single,
 * with the 3- and 5-rep restatements of the same set alongside.
 *
 * Best by estimated max rather than by weight, because that is the question
 * this series answers — 135×8 is a better single than 145×2 even though 145
 * is heavier. The three curves are one estimate at three rep counts, not
 * three measurements, which is why they only ever move together.
 *
 * Nothing here feeds `goalProgress` or the lift charts: the goals are graded
 * on real top sets only, and an estimate that crept into the grading would be
 * the same mistake as the calories-burned figure this site already removed.
 */
export function rmSeries(sets: WorkoutSet[], exercise: string): RmPoint[] {
  const best = new Map<string, { set: WorkoutSet; e1: number }>();
  for (const s of sets) {
    if (!sameExercise(s.exercise, exercise)) continue;
    if (s.weightLbs === undefined || s.reps === undefined) continue;
    const e1 = estimated1RM(s.weightLbs, s.reps);
    const cur = best.get(s.date);
    if (!cur || e1 > cur.e1) best.set(s.date, { set: s, e1 });
  }
  return [...best.values()]
    .sort((a, b) => a.set.date.localeCompare(b.set.date))
    .map(({ set: s, e1 }) => ({
      date: s.date,
      weightLbs: s.weightLbs!,
      reps: s.reps!,
      source: s.source,
      e1,
      e3: e1 / (1 + 3 / 30),
      e5: e1 / (1 + 5 / 30),
    }));
}

/**
 * One point per day for an exercise: that day's heaviest set.
 *
 * Heaviest rather than every set, because a chart of every set draws the
 * back-off sets as a sawtooth and buries the trend the chart exists to show.
 * The top set is the number progression is decided on, so it is the number
 * plotted.
 */
export function liftSeries(
  sets: WorkoutSet[],
  exercise: string,
): { date: string; value: number; reps?: number; source: WorkoutSet["source"]; note?: string }[] {
  const best = new Map<string, WorkoutSet>();
  for (const s of sets) {
    if (!sameExercise(s.exercise, exercise)) continue;
    if (s.weightLbs === undefined) continue;
    const cur = best.get(s.date);
    if (!cur || s.weightLbs > cur.weightLbs!) best.set(s.date, s);
  }
  return [...best.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((s) => ({
      date: s.date,
      value: s.weightLbs!,
      reps: s.reps,
      source: s.source,
      note: s.note,
    }));
}

/* ------------------------------------------------------------------- pace */

export interface GoalProgress {
  goal: TrainingGoal;
  /** Best to date. Undefined when nothing relevant has been logged yet. */
  current?: number;
  /** The set the current best came from, for provenance. */
  currentSet?: WorkoutSet;
  /** Where a straight line from baseline to target says you should be today. */
  pace?: number;
  /** current − pace. Positive is ahead. Undefined when either is unknown. */
  delta?: number;
  /** 0–1 along the baseline → target road. Clamped, so it never overshoots. */
  fraction: number;
  /** What January's spreadsheet projected for the current month. */
  projected?: number;
}

/** Fraction of the run from baseline day to deadline that has elapsed. */
function elapsed(goals: TrainingGoals, today: string): number {
  if (!goals.baselineOn || !goals.deadline) return 0;
  const start = dayNumber(goals.baselineOn);
  const end = dayNumber(goals.deadline);
  const now = dayNumber(today);
  if (end <= start) return 1;
  return Math.min(1, Math.max(0, (now - start) / (end - start)));
}

export function goalProgress(
  goals: TrainingGoals,
  sets: WorkoutSet[],
  today: string,
): GoalProgress[] {
  const t = elapsed(goals, today);
  const month = today.slice(0, 7);
  const projectionRow = goals.projection.find((p) => p.month === month);

  return goals.goals.map((goal) => {
    const projected = projectionRow?.values[goal.id];

    if (goal.metric === "skill") {
      return { goal, fraction: 0, projected };
    }

    const set =
      goal.metric === "weight"
        ? bestWeight(sets, goal.exercise, goal.reps ?? 5, today)
        : bestReps(sets, goal.exercise, today);

    const current =
      goal.metric === "weight" ? set?.weightLbs : set?.reps;

    // A target equal to the baseline ("hold 10 dips") has no road to travel,
    // so the fraction is 1 once the baseline is met rather than 0/0.
    const span = goal.target - goal.baseline;
    const pace = span === 0 ? goal.target : goal.baseline + span * t;
    const fraction =
      span === 0
        ? current !== undefined && current >= goal.target
          ? 1
          : 0
        : Math.min(1, Math.max(0, ((current ?? goal.baseline) - goal.baseline) / span));

    return {
      goal,
      current,
      currentSet: set,
      pace: round(pace),
      delta: current === undefined ? undefined : round(current - pace),
      fraction,
      projected,
    };
  });
}

/**
 * The January spreadsheet's projection for one goal, as chartable points.
 *
 * A projection row's month means "during this month" — `goalProgress` reads
 * the current month's row as where January said you'd be by now — so each
 * value is pinned to the middle of its month rather than to either edge.
 * Drawn on the lift charts so the distance between this line and the logged
 * one is visible for what it is: the layoff, not a slump.
 */
export function projectionSeries(
  goals: TrainingGoals,
  goalId: string,
): { date: string; value: number }[] {
  return goals.projection
    .filter((p) => p.values[goalId] !== undefined)
    .map((p) => ({ date: `${p.month}-15`, value: p.values[goalId] }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/* ------------------------------------------------------------- compliance */

export interface DaySlot {
  date: string;
  session?: Session;
  /** The break covering this day, when the log is silent because of one. */
  break?: TrainingBreak;
}

export function breakOn(breaks: TrainingBreak[], date: string): TrainingBreak | undefined {
  return breaks.find((b) => date >= b.start && date <= b.end);
}

/**
 * The subset of breaks worth shading on the FOOD charts.
 *
 * `data/breaks.csv` is a training file — one row per stretch of not training —
 * and most of what is in it says nothing about eating. The August 6–7 lower
 * back strain is the case that makes the point: no gym for two days, and both
 * days fully logged at target. Shading them on a calorie chart would claim the
 * food log stopped, which is exactly the false reading the file exists to
 * prevent, just pointed at the other half of the site.
 *
 * `travel` and `illness` are the two kinds that actually disrupt eating — you
 * are away from your own kitchen, or you are not keeping anything down.
 * `deload` and `other` are training-side by construction and are dropped.
 * Kind is doing real work here rather than being decoration, so if a fifth kind
 * is ever added, decide which side of this line it falls on.
 */
export function dietBreaks(
  breaks: TrainingBreak[],
): { start: string; end: string; label: string }[] {
  return breaks
    .filter((b) => b.kind === "travel" || b.kind === "illness")
    .map(({ start, end, label }) => ({ start, end, label }));
}

/** The seven days ending on `today`, oldest first. */
export function weekStrip(
  sessions: Session[],
  breaks: TrainingBreak[],
  today: string,
): DaySlot[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, session: sessionOn(sessions, date), break: breakOn(breaks, date) };
  });
}

export function gymSessionsIn(sessions: Session[], from: string, to: string): number {
  return sessions.filter(
    (s) => s.date >= from && s.date <= to && GYM_SESSIONS.includes(s.type),
  ).length;
}

/**
 * Days in the window with anything logged but the daily routine, which
 * `dailyDaysIn()` reports. Reported beside `gymSessionsIn()` because a cardio
 * day is training and isn't a lifting day. It counted sessions until December
 * 21, 2026; a visit in the 2027 block is up to three of those.
 */
export function trainingDaysIn(sessions: Session[], from: string, to: string): number {
  return new Set(
    sessions.filter((s) => s.date >= from && s.date <= to && s.type !== "daily").map((s) => s.date),
  ).size;
}

/** Days in the range with the daily routine logged, added November 11, 2026. */
export function dailyDaysIn(sessions: Session[], from: string, to: string): number {
  return new Set(
    sessions.filter((s) => s.date >= from && s.date <= to && s.type === "daily").map((s) => s.date),
  ).size;
}

/** What the plans ask for by date, worked out on the build machine by `planMarks()`. */
export interface PlanMarks {
  /** The first day a plan covers. */
  from: string;
  /** Days with a lifting session planned. */
  lifts: string[];
  /** The first day of each planned deload. */
  deloads: string[];
}

/**
 * The last deload begun by `date`, or undefined if none has been recorded: a
 * log that starts today has not gone a long time without one, and has no
 * opinion yet.
 *
 * A deload is either a session flagged as one or a stretch in
 * `data/breaks.csv` flagged as one, since a week off has no session to carry
 * the flag.
 */
export function lastDeload(
  sessions: Session[],
  breaks: TrainingBreak[],
  date: string,
): { start: string; end: string } | undefined {
  return [
    ...sessions.filter((s) => s.deload).map((s) => ({ start: s.date, end: s.date })),
    ...breaks.filter((b) => b.deload).map(({ start, end }) => ({ start, end })),
  ]
    .filter((d) => d.start <= date)
    .sort((a, b) => a.end.localeCompare(b.end))
    .at(-1);
}

/* ------------------------------------------------------------- bodyweight */

export interface BodyweightPoint {
  date: string;
  lbs: number;
}

/**
 * Every bodyweight reading, one per day, oldest first. Check-ins are the
 * primary record; a weight noted on a session row still counts, but when both
 * exist for a day the morning check-in wins — it's the more standardised
 * reading (same time, same conditions) and the one the file format is for.
 */
export function bodyweightSeries(
  checkins: Checkin[],
  sessions: Session[],
): BodyweightPoint[] {
  const byDate = new Map<string, number>();
  for (const s of sessions) {
    if (s.bodyweightLbs !== undefined) byDate.set(s.date, s.bodyweightLbs);
  }
  for (const c of checkins) {
    if (c.bodyweightLbs !== undefined) byDate.set(c.date, c.bodyweightLbs);
  }
  return [...byDate.entries()]
    .map(([date, lbs]) => ({ date, lbs }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * The mean of the readings in the seven days ending on each reading. One
 * morning swings about a pound either way, which is more than a week of the
 * cut, so this is the line to read. Averages what was weighed, never seven.
 */
export function weeklyAverage(points: BodyweightPoint[]): BodyweightPoint[] {
  return points.map((p) => {
    const from = addDays(p.date, -6);
    const near = points.filter((q) => q.date >= from && q.date <= p.date);
    return { date: p.date, lbs: near.reduce((sum, q) => sum + q.lbs, 0) / near.length };
  });
}

/* ------------------------------------------------ comparison with the plan */

export type PlanVerdict = "met" | "short" | "over" | "missing" | "extra" | "skipped";

export interface PlanLine {
  /** Absent on an `extra` line — something done that the plan never listed. */
  planned?: PlannedExercise;
  exercise: string;
  /** Empty on a `missing` line. */
  sets: WorkoutSet[];
  verdict: PlanVerdict;
  detail: string;
}

/**
 * Line up a logged session against the day it was supposed to be.
 *
 * This is the whole reason the program lives in code. A log that records what
 * you did is a record; one that knows what you were *meant* to do is feedback,
 * and feedback is what makes a plan stick. Deviations are reported flatly —
 * an extra exercise and a missing one are both just facts about the session.
 */
export function comparePlan(plan: PlannedSession, sets: WorkoutSet[]): PlanLine[] {
  const done = byExercise(sets);
  const claimed = new Set<number>();
  const lines: PlanLine[] = [];

  const date = sets[0]?.date;
  const slots = date ? plan.exercises.map((e) => exerciseOn(e, date)) : plan.exercises;
  for (const planned of slots) {
    // A slot with a set-count prescription pools every unclaimed exercise that
    // answers to it — the named lift or its alternative — because a volume
    // prescription is about the slot's total sets, not one exercise name:
    // incline pressed beside flat bench counts toward the bench 3–4.
    // Slots without a set count (the sled's "5–10 min") take one match only,
    // so a second sled bout at the end of a session stays visible as its own
    // line instead of vanishing into the warmup's. A slot is read as it stood
    // on the session's date (`exerciseOn`): up to a swap it is the lift it
    // replaced, and after it the new one, so a split squat done on a day the
    // plan said Smith still reads as the substitute it was.
    const pools = planned.sets !== undefined;
    const matches: number[] = [];
    for (const [i, d] of done.entries()) {
      if (claimed.has(i)) continue;
      if (matches.length > 0 && !pools) break;
      if (
        sameExercise(d.exercise, planned.name) ||
        (planned.alternative !== undefined &&
          sameExercise(d.exercise, planned.alternative))
      ) {
        matches.push(i);
      }
    }

    if (matches.length === 0) {
      lines.push({
        planned,
        exercise: planned.name,
        sets: [],
        verdict: planned.optional ? "skipped" : "missing",
        detail: planned.optional ? "Optional — fine to skip" : planned.prescription,
      });
      continue;
    }

    for (const i of matches) claimed.add(i);
    const actual = matches.flatMap((i) => done[i].sets);
    lines.push({
      planned,
      exercise: matches.map((i) => done[i].exercise).join(" + "),
      sets: actual,
      ...judge(planned, actual),
    });
  }

  for (const [i, d] of done.entries()) {
    if (claimed.has(i)) continue;
    lines.push({
      exercise: d.exercise,
      sets: d.sets,
      verdict: "extra",
      detail: "Not in the plan for this day",
    });
  }

  return lines;
}

function judge(
  planned: PlannedExercise,
  actual: WorkoutSet[],
): { verdict: PlanVerdict; detail: string } {
  const min = planned.sets;
  const max = planned.setsMax ?? planned.sets;

  if (min !== undefined && actual.length < min) {
    const gap = min - actual.length;
    return {
      verdict: "short",
      detail: `${gap} set${gap === 1 ? "" : "s"} short of ${planned.prescription}`,
    };
  }
  if (max !== undefined && actual.length > max) {
    return { verdict: "over", detail: `${actual.length} sets against ${planned.prescription}` };
  }

  // Sets are right; check the reps. Only counted where the plan states a rep
  // target — "2 sets" with no number is satisfied by two sets of anything.
  if (planned.reps !== undefined) {
    const shortSets = actual.filter(
      (s) => s.reps !== undefined && s.reps < planned.reps!,
    );
    if (shortSets.length) {
      const lowest = Math.min(...shortSets.map((s) => s.reps!));
      return {
        verdict: "short",
        detail: `${lowest} reps against ${planned.prescription}`,
      };
    }
  }

  return { verdict: "met", detail: planned.prescription };
}

/** The planned session for a logged one, when it maps to a program day. */
export function planFor(session: Session | undefined): PlannedSession | undefined {
  if (!session) return undefined;
  return PROGRAM.find((p) => p.id === session.type);
}

/* ---------------------------------------------------------------- display */

/**
 * "155 × 5", "5 reps", "6 min" — one set rendered as a person would say it.
 * Weight-and-reps, bodyweight reps, and time are genuinely different shapes,
 * and forcing them into one column of numbers makes all three harder to read.
 */
export function setLabel(s: WorkoutSet): string {
  if (s.weightLbs !== undefined && s.reps !== undefined) {
    return `${round(s.weightLbs, 1)} × ${s.reps}`;
  }
  if (s.durationMin !== undefined || s.distanceKm !== undefined) {
    return [
      s.distanceKm !== undefined ? `${round(s.distanceKm, 2)} km` : undefined,
      s.durationMin === undefined
        ? undefined
        : s.durationMin < 1
          ? `${round(s.durationMin * 60)} sec`
          : `${round(s.durationMin, 1)} min`,
      s.level !== undefined
        ? /walk|treadmill/i.test(s.exercise)
          ? `${round(s.level, 1)}%`
          : `level ${round(s.level, 1)}`
        : undefined,
      s.avgHrBpm !== undefined ? `${round(s.avgHrBpm)} bpm` : undefined,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (s.reps !== undefined) return `${s.reps} rep${s.reps === 1 ? "" : "s"}`;
  if (s.weightLbs !== undefined) return `${round(s.weightLbs, 1)} lb`;
  return "—";
}

/** "130 × 6 · 115 × 9, 8": a day's sets, the ones at one weight sharing it. */
export function setsLine(sets: WorkoutSet[], scale = 1, unit = ""): string {
  const groups: { weight?: number; sets: WorkoutSet[] }[] = [];
  for (const s of sets) {
    const last = groups[groups.length - 1];
    if (last && last.weight === s.weightLbs) last.sets.push(s);
    else groups.push({ weight: s.weightLbs, sets: [s] });
  }
  return groups
    .map((g) => {
      const reps = g.sets.filter((s) => s.reps !== undefined).map((s) => s.reps!);
      if (g.weight !== undefined && reps.length === g.sets.length) {
        return `${round(g.weight * scale, 1)}${unit}\u00a0×\u00a0${reps.join(", ")}`;
      }
      if (g.weight === undefined && reps.length === g.sets.length) {
        return reps.every((r) => r === reps[0]) && reps.length > 1
          ? `${reps.length} × ${reps[0]}`
          : `${reps.join(", ")} rep${reps.length === 1 && reps[0] === 1 ? "" : "s"}`;
      }
      // "2 × 30 sec", the way the plan writes a hold.
      const said = g.sets.map(setLabel);
      return said.length > 1 && said[0] !== "—" && said.every((t) => t === said[0])
        ? `${said.length} × ${said[0]}`
        : said.join(", ");
    })
    .join(" · ");
}

export function workingSets(sets: WorkoutSet[]): WorkoutSet[] {
  return sets.filter((s) => !["warmup", "cardio", "finisher"].includes(s.kind));
}
