import type { PlannedExercise } from "@/data/program";
import type { PlanDay } from "./lastStretch";
import { benchMaxReps, plannedBackoff, plannedLoad, plannedNumber, plannedReps, prescriptionOn } from "./planLoads";
import { saySets } from "./setUnits";
import { byExercise, comparePlan, planFor, sessionSets, topSet } from "./training";
import type { Session, WorkoutSet } from "./trainingTypes";
import { round } from "./nutrition";

/**
 * One logged session against the day it was meant to be, a line a lift. Today
 * and `/last-stretch` both print this since December 22, 2026: until then each
 * had its own rule, and December 14 read "4 of 6 as planned, 1 extra" on one
 * and "Logged as planned" on the other.
 *
 * The rule: the lifts are compared and the warmup isn't, since a sled bout and
 * ten minutes of pancakes go in the log as one row called "Warmups". An
 * optional lift that was skipped isn't mentioned. Only a line that differs says
 * anything, and it says what.
 */
export interface LiftLine {
  lift: string;
  /** "300 × 5 · 270 × 5". Absent when nothing planned the lift. */
  planned?: string;
  /** "300 × 5 · 270 × 5". Absent when it wasn't done. */
  done?: string;
  /** "RPE 10, 9, 9", a figure a set, where they were given. */
  effort?: string;
  /** "1 set short, 5 lb under". Only where the two differ. */
  differs?: string;
  /** Which way, for the mark: less than planned, more than planned, or left out. */
  way?: "short" | "over" | "missed";
  note?: string;
}

export interface SessionCheck {
  lines: LiftLine[];
  /**
   * "As planned", or "1 not done, 2 short". Absent when no plan covers the
   * session, and when the day was meant for another one: a full daily routine on
   * a heavy upper's day wasn't as planned.
   */
  verdict?: string;
}

/** What was done, or "Done" for a warmup logged with no figures. */
function done(sets: WorkoutSet[]): Pick<LiftLine, "done" | "effort" | "note"> {
  const said = byExercise(sets)
    .map((g) => (g.sets.some((s) => s.weightLbs !== undefined) ? saySets(g.exercise, g.sets) : counted(saySets(g.exercise, g.sets))))
    .filter((t) => !/^—(, —)*$/.test(t))
    .join(" · ");
  const rpe = sets.filter((s) => s.rpe !== undefined).map((s) => s.rpe);
  // "25.5 a side." is already in "25.5 a side × 8, 6".
  const note = sets.find((s) => s.note && !said.includes(s.note.replace(/\.$/, "")))?.note;
  return {
    done: said || "Done",
    effort: rpe.length > 0 ? `RPE ${rpe.join(", ")}` : undefined,
    note,
  };
}

/** "2×4 easy, optional" in the row beats the program's own sets and reps. */
function wanted(e: PlannedExercise, row: PlanDay | undefined): { sets?: number; setsMax?: number; reps?: number } {
  const own = row && /pullups|dips/i.test(e.name) ? plannedLoad(row, e.name) : undefined;
  if (own !== undefined) {
    const m = /^(\d+) ?[x×] ?(\d+)/.exec(own);
    return m ? { sets: Number(m[1]), setsMax: Number(m[1]), reps: Number(m[2]) } : {};
  }
  if (row && /^bench press$/i.test(e.name) && benchMaxReps(row)) return { sets: e.sets, setsMax: e.setsMax };
  return { sets: e.sets, setsMax: e.setsMax ?? e.sets, reps: (row && plannedReps(row, e.name)) ?? e.reps };
}

/** Less in any way counts as short, whatever else went over. */
function differences(
  e: PlannedExercise,
  sets: WorkoutSet[],
  row: PlanDay | undefined,
): Pick<LiftLine, "differs" | "way"> {
  const want = wanted(e, row);
  const out: string[] = [];
  let short = false;
  const say = (text: string, less: boolean) => {
    out.push(text);
    short ||= less;
  };
  const count = (n: number, word: string) => `${n} set${n === 1 ? "" : "s"} ${word}`;
  if (want.sets !== undefined && sets.length < want.sets) say(count(want.sets - sets.length, "short"), true);
  if (want.setsMax !== undefined && sets.length > want.setsMax) say(count(sets.length - want.setsMax, "more"), false);
  const reps = sets.filter((s) => s.reps !== undefined).map((s) => s.reps!);
  const low = Math.min(...reps);
  if (want.reps !== undefined && reps.length > 0 && low < want.reps) say(`${low} of ${want.reps} reps`, true);

  const load = row && plannedNumber(row, e.name);
  const top = topSet(sets, e.name)?.weightLbs;
  // Under a pound is the stack's own steps, not a choice.
  if (load !== undefined && top !== undefined && Math.abs(top - load) >= 1) {
    say(`${round(Math.abs(top - load), 1)} lb ${top > load ? "over" : "under"}`, top < load);
  }
  return out.length > 0 ? { differs: out.join(", "), way: short ? "short" : "over" } : {};
}

/** "2 × 5" with nothing on it, spelled out: beside "300 × 5" the same sign is a weight. */
const counted = (text: string) =>
  text
    .replace(/^(\d+(?:–\d+)?) ?[x×] ?(?=\d)/, (_, n: string) => `${n} ${n === "1" ? "set" : "sets"} of `)
    .replace(/\/side/g, " a side");

/**
 * What was asked for, written the way `saySets()` writes what was done, so the
 * two columns can be read against each other: "300 × 5 · 270 × 5". It said
 * "2 × 5 at 300 lb, back-off 270" until December 22, 2026.
 */
function plannedText(e: PlannedExercise, row: PlanDay | undefined, lift = e.name): string {
  const load = row && plannedLoad(row, e.name);
  const dose = prescriptionOn(row, e);
  // Pullups and dips are written out whole in the row.
  if (load !== undefined && /pullups|dips/i.test(e.name)) return counted(load);
  if (!row || load === undefined) return counted(dose.replace(" @ ", " at "));
  if (/^bench press$/i.test(e.name) && benchMaxReps(row)) return `${row.bench} × max reps`;

  // The curl's row holds two weights, one for each way of doing it.
  const top = /incline/i.test(lift) ? row.curlBackup : plannedNumber(row, e.name);
  const { sets = 1, reps } = wanted(e, row);
  if (top === undefined || reps === undefined) return `${dose} at ${load.replace(/^.* lb, (?=.* a hand$)/, "")}`;
  const after = plannedBackoff(row, e.name) ?? top;
  return saySets(
    lift,
    Array.from({ length: sets }, (_, i) => ({ reps, weightLbs: i === 0 ? top : after }) as WorkoutSet),
  );
}

/** `row` is the session's day in `data/last-stretch.csv`, when it was planned there. */
export function checkSession(session: Session, sets: WorkoutSet[], row?: PlanDay): SessionCheck {
  const mine = sessionSets(sets, session.date, session.type);
  const program = planFor(session);
  if (!program || mine.length === 0) {
    return {
      lines: byExercise(mine).map((g) => ({ lift: g.exercise, ...done(g.sets) })),
    };
  }

  const plan = row?.slot === session.type ? row : undefined;
  const swapped = row !== undefined && plan === undefined;
  const warmups: LiftLine[] = [];
  const lifts: LiftLine[] = [];
  let missing = 0;
  let added = 0;
  let short = 0;
  let over = 0;

  for (const l of comparePlan(program, mine)) {
    const e = l.planned;
    // A warmup isn't graded, and nor is a sled at the end. The fly closes the
    // light upper as a finisher but has a weight on the plan, so it is.
    const loose = e
      ? e.kind === "warmup" || (e.kind === "finisher" && (!plan || plannedNumber(plan, e.name) === undefined))
      : ["warmup", "finisher"].includes(l.sets[0].kind);
    if (l.sets.length === 0) {
      if (loose || l.verdict === "skipped") continue;
      missing++;
      lifts.push({ lift: l.exercise, planned: e && plannedText(e, plan), differs: "Not done", way: "missed" });
      continue;
    }
    const line: LiftLine = { lift: l.exercise, ...done(l.sets) };
    if (loose) {
      (l.sets[0].kind === "warmup" ? warmups : lifts).push(line);
      continue;
    }
    if (!e) {
      added++;
      lifts.push({ ...line, differs: "Not in the plan", way: "over" });
      continue;
    }
    const off = differences(e, l.sets, plan);
    if (off.way === "short") short++;
    if (off.way === "over") over++;
    lifts.push({ ...line, planned: plannedText(e, plan, l.exercise), ...off });
  }

  const parts = [
    missing > 0 && `${missing} not done`,
    short > 0 && `${short} short`,
    over > 0 && `${over} over`,
    added > 0 && `${added} added`,
  ].filter(Boolean);
  return {
    lines: [...warmups, ...lifts],
    verdict: swapped ? undefined : parts.length > 0 ? parts.join(", ") : "As planned",
  };
}
