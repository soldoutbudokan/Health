import type { PlanDay } from "./lastStretch";
import { round } from "./nutrition";
import { checkSession, type SessionCheck } from "./planCompare";
import { byExercise, sessionSets, sessionsOn, setLabel, workingSets } from "./training";
import { FATIGUE_LABELS, SESSION_LABELS, type Session, type WorkoutSet } from "./trainingTypes";

/**
 * A logged session as Today and `/last-stretch` show it, worked out on the
 * build machine so neither the sets file nor the plan it is compared with ships
 * to the browser.
 */
export interface DaySession {
  type: Session["type"];
  label: string;
  /** "Easy run, 3.38 km, 24 min", or "5 exercises, 8 working sets, 70 min, hard". */
  facts: string;
  /** "hard", the end of the facts, for a table that already says the rest. */
  feel?: string;
  check: SessionCheck;
  sweat?: string;
  bodyweightLbs?: number;
  flags: string[];
  note?: string;
}

const feelOf = (s: Session): string | undefined =>
  s.fatigue === undefined ? undefined : (FATIGUE_LABELS[s.fatigue] ?? `fatigue ${s.fatigue}`).toLowerCase();

function factsOf(s: Session, sets: WorkoutSet[]): string {
  // A warmup is on the table, but it isn't one of the lifts.
  const lifted = sets.filter((x) => x.kind !== "warmup");
  const exercises = byExercise(lifted.length > 0 ? lifted : sets);
  const working = workingSets(sets).length;
  // One ride or run says what it was, not "1 exercise".
  const lone = exercises.length === 1 ? exercises[0] : undefined;
  const ride = lone?.sets.length === 1 && lone.sets[0].kind === "cardio" ? setLabel(lone.sets[0]) : undefined;
  return [
    lone ? lone.exercise : exercises.length > 0 && `${exercises.length} exercises`,
    ride?.replace(/ · /g, ", "),
    working > 0 && `${working} ${lone ? "" : "working "}set${working === 1 ? "" : "s"}`,
    s.durationMin !== undefined &&
      !ride?.includes(`${round(s.durationMin)} min`) &&
      `${round(s.durationMin)} min${ride ? " in all" : ""}`,
    feelOf(s),
    s.deload && "deload week",
  ]
    .filter(Boolean)
    .join(", ");
}

/** `plan` is the day's row in the Last Stretch file, when it has one. */
export function daySession(s: Session, sets: WorkoutSet[], plan?: PlanDay): DaySession {
  return {
    type: s.type,
    label: SESSION_LABELS[s.type],
    facts: factsOf(s, sessionSets(sets, s.date, s.type)),
    feel: feelOf(s),
    check: checkSession(s, sets, plan),
    sweat: s.sweat && s.sweat !== "normal" ? `Sweat ${s.sweat === "high" ? "above" : "below"} normal` : undefined,
    bodyweightLbs: s.bodyweightLbs,
    flags: s.flags,
    note: s.note,
  };
}

export function trainingByDay(
  sessions: Session[],
  sets: WorkoutSet[],
  rows: PlanDay[],
): Record<string, DaySession[]> {
  const plan = new Map(rows.map((r) => [r.date, r]));
  const out: Record<string, DaySession[]> = {};
  for (const date of new Set(sessions.map((s) => s.date))) {
    out[date] = sessionsOn(sessions, date).map((s) => daySession(s, sets, plan.get(date)));
  }
  return out;
}
