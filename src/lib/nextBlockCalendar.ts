import {
  BC_ENDS,
  BC_WEEK,
  BLOCK_END,
  BLOCK_PHASES,
  BLOCK_START,
  CUT_DATES,
  DAY_OVERRIDES,
  LOADS,
  MILESTONES,
  NORMAL_WEEK,
  PRESS_TOOLS,
  RUN_WALK,
  RUN_WALK_FROM,
  MIDWEEK_RUN_FROM,
  MIDWEEK_RUN_NOTE,
  RUN_WALK_NOTE,
  intervalDose,
  midweekRun,
  type BlockDay,
  type LatestKey,
  type LoadId,
} from "@/data/nextBlock";
import { addDays, dayNumber, parseDateKey, round } from "./nutrition";
import { challengeFor } from "./cardioChallenge";
import { dateRange } from "./labels";
import { saySets } from "./setUnits";
import { byExercise, sameExercise, sessionSets, sessionsOn, setsLine } from "./training";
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
    const house = date <= BC_ENDS || undefined;

    // A deload keeps its sessions and drops the intervals.
    let slots = over?.slots ?? template.slots;
    if (deload) slots = slots.filter((s) => s.id !== "I");
    slots = slots.map((s) => {
      if (s.id === "I") {
        const dose = s.dose ?? intervalDose(date);
        return { ...s, dose, house };
      }
      if (s.id !== "Z") return s;
      if (sunday && !house) {
        const minutes = phase.sunday ?? s.minutes;
        return run ? { ...s, minutes, dose: run.how, run: run.run, runNote: RUN_WALK_NOTE } : { ...s, minutes };
      }
      if (!sunday && date >= MIDWEEK_RUN_FROM) {
        return { ...s, dose: "Easy", run: midweekRun(date, deload), runNote: MIDWEEK_RUN_NOTE };
      }
      return { ...s, house };
    });

    const notes = [over?.note ?? template.detail, mark?.note].filter(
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
      star: mark?.jump === "dunk" || undefined,
      tile: mark?.tile,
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
  durationMin?: number;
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
    durationMin: s.durationMin,
    fatigue: s.fatigue,
    flags: s.flags,
    note: s.note,
    lifts: byExercise(sessionSets(sets, day.date, s.type))
      .filter((g) => g.sets[0].kind !== "warmup")
      .map((g) => ({ exercise: g.exercise, sets: saySets(g.exercise, g.sets) })),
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

/* -------------------------------------------------------- the half-year */

/**
 * The block laid out for the chart at the scoreboard's foot, on December 22,
 * 2026: the blocks and their deloads, the cut, Sunday's run and the jump
 * days. The calendar has every one of these on its tiles; the chart is the
 * six months at a glance, which the calendar used to give by standing fully
 * open. A place is a share of the block's days, 0 at January 4 and 1 at the
 * end of June 27.
 */
export interface Season {
  weeks: number;
  months: { label: string; at: number }[];
  phases: { id: string; label: string; deload: boolean; from: number; to: number; now: boolean; dates: string }[];
  cut: { from: number; likely: number; limit: number };
  /** One a Sunday from the first run. `done` is that week's longest run in the log, once it has one. */
  runs: { day: string; week: number; planned: number; done?: number }[];
  marks: { at: number; kind: "film" | "dunk"; day: string }[];
  /** Where today falls, inside the block only. */
  today?: number;
}

export function blockSeason(sets: WorkoutSet[], today: string): Season {
  const nth = (date: string) => dayNumber(date) - dayNumber(BLOCK_START);
  const total = nth(BLOCK_END) + 1;
  const at = (date: string) => nth(date) / total;
  const day = (date: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
    parseDateKey(date).toLocaleDateString("en-US", opts);

  const runNames = LOADS.runWalk.log ?? [];
  const isRun = (s: WorkoutSet) =>
    s.durationMin !== undefined && runNames.some((n) => sameExercise(s.exercise, n));

  return {
    weeks: total / 7,
    months: ["2027-01", "2027-02", "2027-03", "2027-04", "2027-05", "2027-06"].map((m, i) => ({
      label: day(`${m}-01`, { month: "short" }),
      at: i === 0 ? 0 : at(`${m}-01`),
    })),
    phases: BLOCK_PHASES.map((p) => ({
      id: p.id,
      label: p.id === "bc" ? "BC" : p.label,
      deload: p.deload === true,
      from: at(p.start),
      to: at(addDays(p.end, 1)),
      now: p.start <= today && today <= p.end,
      dates: dateRange(p.start, p.end),
    })),
    cut: { from: at(CUT_DATES.start), likely: at(CUT_DATES.likely), limit: at(addDays(CUT_DATES.limit, 1)) },
    runs: RUN_WALK.map((r, i) => {
      const date = addDays(RUN_WALK_FROM, i * 7);
      const mine = sets.filter((s) => isRun(s) && s.date > addDays(date, -7) && s.date <= date);
      return {
        day: day(date),
        week: Math.floor(nth(date) / 7),
        planned: r.run,
        done: mine.length > 0 ? Math.max(...mine.map((s) => s.durationMin!)) : undefined,
      };
    }),
    marks: Object.entries(MILESTONES)
      .filter(([, m]) => m.jump !== undefined)
      .map(([date, m]) => ({ at: at(date), kind: m.jump!, day: day(date) }))
      .sort((a, b) => a.at - b.at),
    today: today >= BLOCK_START && today <= BLOCK_END ? at(today) : undefined,
  };
}

/* --------------------------------------------------------- the last sets */

/** What the log last holds for a lift. */
export interface Latest {
  /** The work sets of the lift's last day in the log: "150 × 5, 5". */
  sets: string;
  /** The heaviest of them, as the card's big figure: "150". Blank where nothing was loaded. */
  top?: string;
  /** "Nov 19". */
  on: string;
  /** Logged inside the block, so the card leads with it in place of the suggested start. */
  inBlock: boolean;
  /** Every set reached the top of its range: the cue to go up a step. */
  stepDue: boolean;
  /** A ride logged with its level, which the pace challenge needs. */
  level: boolean;
}

const shortDay = (key: string) =>
  parseDateKey(key).toLocaleDateString("en-US", { month: "short", day: "numeric" });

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

  const heaviest = Math.max(0, ...onDay.map((s) => s.weightLbs ?? 0));

  return {
    sets: setsLine(onDay, opts.scale, opts.unit),
    top: heaviest > 0 ? `${round(heaviest * (opts.scale ?? 1), 1)}` : undefined,
    on: shortDay(date),
    inBlock: date >= BLOCK_START,
    stepDue: stepDue && date >= BLOCK_START,
    level: onDay.some((s) => s.level !== undefined),
  };
}

/**
 * Every lift's last logged sets, and each press tool's, keyed as the cards ask
 * for them. A deload week's don't count where the deload took weight off: the
 * week after one picks up from the last full weight, not the light one.
 */
export function latestLoads(all: WorkoutSet[]): Partial<Record<LatestKey, Latest>> {
  const out: Partial<Record<LatestKey, Latest>> = {};
  const deloads = BLOCK_PHASES.filter((p) => p.deload);
  const sets = all.filter((s) => !deloads.some((p) => s.date >= p.start && s.date <= p.end));
  for (const id of Object.keys(LOADS) as LoadId[]) {
    const load = LOADS[id];
    if (!load.log) continue;
    const latest = latestOf(load.kit ? sets : all, load.log, load);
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
