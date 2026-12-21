import {
  BC_ENDS,
  BC_WEEK,
  BLOCK_END,
  BLOCK_PHASES,
  BLOCK_START,
  DAY_OVERRIDES,
  LOADS,
  MILESTONES,
  NORMAL_WEEK,
  PRESS_TOOLS,
  RUN_WALK,
  RUN_WALK_FROM,
  MIDWEEK_RUN_FROM,
  intervalDose,
  midweekRun,
  midweekRunNote,
  runWalkNote,
  type BlockDay,
  type LatestKey,
  type LoadId,
} from "@/data/nextBlock";
import { addDays, parseDateKey, round } from "./nutrition";
import { challengeFor } from "./cardioChallenge";
import { byExercise, sameExercise, sessionSets, sessionsOn, setLabel } from "./training";
import { SESSION_LABELS, type Session, type WorkoutSet } from "./trainingTypes";

/**
 * The next block's calendar, January 4 to June 27, 2027, asked for on December
 * 15, 2026. Pure functions, like `lastStretch.ts`: the page computes on the
 * build machine and hands the client calendar plain data.
 *
 * Two things here read the log. A day's tick: a day is done when
 * `data/sessions.csv` carries any session on it, since this block lets a
 * session move inside its week. And a lift's last logged sets, which a card prints beside the
 * suggested weight and leads with once the block is under way. Nothing is
 * clicked and nothing is saved.
 */

/* ---------------------------------------------------------------- the days */

/**
 * Every day of the block, from its week's template. The template gives the
 * sessions; the cardio's dated steps are written on here: the intervals'
 * length for the month, Sunday's Zone 2 for the block, that Sunday's run and,
 * from March, the short one in Wednesday's Zone 2.
 */
export function blockDays(): BlockDay[] {
  const out: BlockDay[] = [];
  let sundays = 0;
  for (let date = BLOCK_START, i = 0; date <= BLOCK_END; date = addDays(date, 1), i++) {
    const phase = BLOCK_PHASES.find((p) => p.start <= date && date <= p.end) ?? BLOCK_PHASES[0];
    const deload = phase.deload === true;
    const template = (date <= BC_ENDS ? BC_WEEK : NORMAL_WEEK)[i % 7];
    const over = DAY_OVERRIDES[date];
    const mark = MILESTONES[date];
    const sunday = i % 7 === 6;
    const run = sunday && date >= RUN_WALK_FROM ? RUN_WALK[sundays++] : undefined;
    let runNote: string | undefined;

    // A deload keeps its sessions and drops the intervals.
    let slots = over?.slots ?? template.slots;
    if (deload) slots = slots.filter((s) => s.id !== "I");
    slots = slots.map((s) => {
      if (s.id === "I") {
        const dose = intervalDose(date);
        return { ...s, dose, tag: dose };
      }
      if (s.id === "Z" && sunday && date > BC_ENDS) {
        const minutes = phase.sunday ?? s.minutes;
        if (!run || minutes === undefined) return { ...s, minutes };
        runNote = runWalkNote(run.dose, minutes);
        return { ...s, minutes, dose: run.dose, tag: `run ${run.run} min` };
      }
      if (s.id === "Z" && !sunday && date >= MIDWEEK_RUN_FROM) {
        const minutes = midweekRun(date, deload);
        runNote = midweekRunNote(minutes);
        return { ...s, dose: `${minutes} min running, easy`, tag: `run ${minutes} min` };
      }
      return s;
    });

    const notes = [over?.note ?? template.detail, mark?.note, runNote].filter(
      (n): n is string => n !== undefined,
    );

    out.push({
      date,
      phase: phase.id,
      deload,
      slots,
      lead: over?.slots ? undefined : template.lead,
      note: notes.length > 0 ? notes.join(" ") : undefined,
      milestone: mark?.what,
    });
  }
  return out;
}

/* ----------------------------------------------------------------- the log */

export type BlockStatus =
  /** A session is in the log on the day. */
  | "done"
  /** Sessions were planned, the day has passed, and nothing is logged. */
  | "open"
  /** Nothing planned and nothing logged. */
  | "rest"
  /** Today or later. */
  | "upcoming";

export interface LoggedSession {
  label: string;
  fatigue?: number;
  flags: string[];
  note?: string;
  lifts: { exercise: string; sets: string }[];
}

export interface BlockDayView extends BlockDay {
  status: BlockStatus;
  logged: LoggedSession[];
}

export interface BlockWeekView {
  /** The Monday. */
  start: string;
  days: BlockDayView[];
}

export interface BlockPhaseView {
  id: string;
  weeks: BlockWeekView[];
  /** Days with sessions planned that have passed, and how many of them have a session logged. */
  due: number;
  done: number;
}

function dayView(day: BlockDay, sessions: Session[], sets: WorkoutSet[], today: string): BlockDayView {
  const logged: LoggedSession[] = sessionsOn(sessions, day.date).map((s) => ({
    label: SESSION_LABELS[s.type],
    fatigue: s.fatigue,
    flags: s.flags,
    note: s.note,
    lifts: byExercise(sessionSets(sets, day.date, s.type))
      .filter((g) => g.sets[0].kind !== "warmup")
      .map((g) => ({ exercise: g.exercise, sets: g.sets.map(setLabel).join("  ") })),
  }));
  const status: BlockStatus =
    logged.length > 0
      ? "done"
      : day.date >= today
        ? "upcoming"
        : day.slots.length > 0
          ? "open"
          : "rest";
  const slots =
    day.date < today
      ? day.slots
      : day.slots.map((s) => ({ ...s, challenge: challengeFor(s, day, sets, today) }));
  return { ...day, slots, status, logged };
}

/** The block as phases of Monday-start weeks, each day checked against the log. */
export function blockPhases(sessions: Session[], sets: WorkoutSet[], today: string): BlockPhaseView[] {
  const days = blockDays().map((d) => dayView(d, sessions, sets, today));
  return BLOCK_PHASES.map((p) => {
    const mine = days.filter((d) => d.phase === p.id);
    const weeks: BlockWeekView[] = [];
    for (let i = 0; i < mine.length; i += 7) weeks.push({ start: mine[i].date, days: mine.slice(i, i + 7) });
    const passed = mine.filter((d) => d.date < today && d.slots.length > 0);
    return {
      id: p.id,
      weeks,
      due: passed.length,
      done: passed.filter((d) => d.status === "done").length,
    };
  });
}

/* --------------------------------------------------------- the last sets */

/** What the log last holds for a lift. */
export interface Latest {
  /** The work sets of the lift's last day in the log: "150 × 5, 5". */
  sets: string;
  /** "Nov 19". */
  on: string;
  /** Logged inside the block, so the card leads with it in place of the suggested start. */
  inBlock: boolean;
  /** Every set reached the top of its range: the cue to go up a step. */
  stepDue: boolean;
}

const shortDay = (key: string) =>
  parseDateKey(key).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "130 × 6 · 115 × 9, 8": a day's sets, the ones at one weight sharing it. */
function setsLine(sets: WorkoutSet[], scale: number, unit: string): string {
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
        return `${round(g.weight * scale, 1)}${unit} × ${reps.join(", ")}`;
      }
      if (g.weight === undefined && reps.length === g.sets.length) {
        return reps.every((r) => r === reps[0]) && reps.length > 1
          ? `${reps.length} × ${reps[0]}`
          : `${reps.join(", ")} rep${reps.length === 1 && reps[0] === 1 ? "" : "s"}`;
      }
      return g.sets.map(setLabel).join(", ");
    })
    .join(" · ");
}

function latestOf(
  sets: WorkoutSet[],
  names: string[],
  opts: { scale?: number; unit?: string; sets?: number; top?: number } = {},
): Latest | undefined {
  const mine = sets.filter(
    (s) => s.kind !== "warmup" && names.some((n) => sameExercise(s.exercise, n)),
  );
  if (mine.length === 0) return undefined;
  const date = mine.reduce((d, s) => (s.date > d ? s.date : d), mine[0].date);
  const onDay = mine.filter((s) => s.date === date).sort((a, b) => a.order - b.order);

  // The cue to go up: the planned number of sets at the day's top weight, each at the top of the range.
  let stepDue = false;
  if (opts.sets !== undefined && opts.top !== undefined) {
    const weights = onDay.map((s) => s.weightLbs ?? 0);
    const top = Math.max(...weights);
    const atTop = onDay.filter((s) => (s.weightLbs ?? 0) === top);
    stepDue = atTop.length >= opts.sets && atTop.every((s) => (s.reps ?? 0) >= opts.top!);
  }

  return {
    sets: setsLine(onDay, opts.scale ?? 1, opts.unit ?? ""),
    on: shortDay(date),
    inBlock: date >= BLOCK_START,
    stepDue: stepDue && date >= BLOCK_START,
  };
}

/** Every lift's last logged sets, and each press tool's, keyed as the cards ask for them. */
export function latestLoads(sets: WorkoutSet[]): Partial<Record<LatestKey, Latest>> {
  const out: Partial<Record<LatestKey, Latest>> = {};
  for (const id of Object.keys(LOADS) as LoadId[]) {
    const load = LOADS[id];
    if (!load.log) continue;
    const latest = latestOf(sets, load.log, load);
    if (latest) out[id] = latest;
  }
  // A press row reads its own kind of set first: the paused press runs lighter
  // than Monday's and Thursday's, so one's last sets say little about the other.
  const isPaused = (name: string) => /^paused\b/i.test(name);
  for (const tool of PRESS_TOOLS) {
    const plain = latestOf(sets, tool.log.filter((n) => !isPaused(n)));
    const paused = latestOf(sets, tool.log.filter(isPaused));
    const forPlain = plain ?? paused;
    const forPaused = paused ?? plain;
    if (forPlain) out[`press-${tool.id}`] = forPlain;
    if (forPaused) out[`press-${tool.id}-paused`] = forPaused;
  }
  return out;
}
