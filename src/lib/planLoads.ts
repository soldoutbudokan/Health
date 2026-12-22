import { PROGRAM, type PlannedExercise } from "@/data/program";
import type { PlanDay } from "./lastStretch";
import { sameExercise } from "./training";

/**
 * What a row of `data/last-stretch.csv` asks of each lift. Split out of
 * `lastStretch.ts` on December 22, 2026, so the comparison on Today and the one
 * on `/last-stretch` read the same weights (`planCompare.ts`).
 */

/** The curl column holds whichever curl the slot carried on that date. */
const isCurl = (exercise: string) =>
  sameExercise(exercise, "Bayesian cable curl") || sameExercise(exercise, "Preacher curl");

/** Which plan column an exercise on the program reads its load from. */
export function plannedLoad(plan: PlanDay, exercise: string): string | undefined {
  const fmt = (n: number | undefined) => (n === undefined ? undefined : `${n} lb`);
  const withBackoff = (top: number | undefined, backoff: number | undefined) =>
    top !== undefined && backoff !== undefined ? `${top} lb, back-off ${backoff}` : fmt(top);
  if (sameExercise(exercise, "Trap bar deadlift")) return withBackoff(plan.trapBar, plan.trapBarBackoff);
  if (sameExercise(exercise, "Smith machine squat")) return withBackoff(plan.squat, plan.squatBackoff);
  if (sameExercise(exercise, "Bulgarian split squat")) {
    return plan.splitSquat === undefined ? undefined : `${plan.splitSquat} lb a hand`;
  }
  if (sameExercise(exercise, "Lying leg curl")) return fmt(plan.legCurl);
  if (sameExercise(exercise, "Weighted jumps")) {
    return plan.weightedJumps === undefined ? undefined : `${plan.weightedJumps} lb a hand`;
  }
  if (sameExercise(exercise, "Bench press")) {
    if (plan.bench === undefined) return undefined;
    return plan.benchBackoff !== undefined
      ? `${plan.bench} lb, back-offs ${plan.benchBackoff}`
      : `${plan.bench} lb`;
  }
  if (sameExercise(exercise, "Pullups")) return plan.pullups?.replace(/^test \((\d+)\)$/, "Test, aiming for $1");
  if (sameExercise(exercise, "Cable row")) return fmt(plan.cableRow);
  if (sameExercise(exercise, "Lat pulldown")) return fmt(plan.latPulldown);
  if (isCurl(exercise)) {
    if (plan.curl === undefined) return undefined;
    return plan.curlBackup === undefined
      ? `${plan.curl} lb`
      : `${plan.curl} lb, or ${plan.curlBackup} a hand on the incline curl`;
  }
  if (sameExercise(exercise, "Incline dumbbell curl")) return fmt(plan.curlBackup);
  if (sameExercise(exercise, "Seated Y raise")) return fmt(plan.yRaise);
  if (sameExercise(exercise, "Cable fly")) {
    if (plan.cableFly === undefined) return undefined;
    return `${plan.cableFly} lb, ${plan.cableFly / 2} a hand`;
  }
  if (sameExercise(exercise, "Dips")) return plan.dips;
  return undefined;
}

/** The number a logged top set is graded against, if the plan has one. */
export function plannedNumber(plan: PlanDay, exercise: string): number | undefined {
  if (sameExercise(exercise, "Trap bar deadlift")) return plan.trapBar;
  if (sameExercise(exercise, "Smith machine squat")) return plan.squat;
  if (sameExercise(exercise, "Bulgarian split squat")) return plan.splitSquat;
  if (sameExercise(exercise, "Lying leg curl")) return plan.legCurl;
  if (sameExercise(exercise, "Weighted jumps")) return plan.weightedJumps;
  if (sameExercise(exercise, "Bench press")) return plan.bench;
  if (sameExercise(exercise, "Cable row")) return plan.cableRow;
  if (sameExercise(exercise, "Lat pulldown")) return plan.latPulldown;
  if (isCurl(exercise)) return plan.curl;
  if (sameExercise(exercise, "Incline dumbbell curl")) return plan.curlBackup;
  if (sameExercise(exercise, "Seated Y raise")) return plan.yRaise;
  if (sameExercise(exercise, "Cable fly")) return plan.cableFly;
  return undefined;
}

/** The weight of the sets after the top one, where the plan takes some off. */
export function plannedBackoff(plan: PlanDay, exercise: string): number | undefined {
  if (sameExercise(exercise, "Trap bar deadlift")) return plan.trapBarBackoff;
  if (sameExercise(exercise, "Smith machine squat")) return plan.squatBackoff;
  if (sameExercise(exercise, "Bench press")) return plan.benchBackoff;
  return undefined;
}

/** Reps the plan sets for a lift, where it overrides the program's. */
export function plannedReps(plan: PlanDay, exercise: string): number | undefined {
  if (sameExercise(exercise, "Trap bar deadlift")) return plan.trapBarReps;
  if (sameExercise(exercise, "Lying leg curl")) return plan.legCurlReps;
  if (sameExercise(exercise, "Cable row")) return plan.cableRowReps;
  if (sameExercise(exercise, "Lat pulldown")) return plan.latPulldownReps;
  // The split squat steps on reps, so a 2 × 5 at the planned weight is short.
  if (sameExercise(exercise, "Bulgarian split squat") && plan.splitSquat !== undefined) {
    return PROGRAM.find((p) => p.id === plan.slot)?.exercises.find((e) =>
      sameExercise(e.name, exercise),
    )?.reps;
  }
  return undefined;
}

/**
 * From November 20, 2026, by request, every bench day is the planned weight
 * (155) for as many sets as the day has, each to max reps over the full range:
 * the bar to the chest with the blades pinned, no hard lockout. The program's
 * sets × reps no longer describe those days, so the card says this instead.
 */
const BENCH_MAX_REPS_FROM = "2026-11-20";

export function benchMaxReps(plan: PlanDay): boolean {
  return plan.bench !== undefined && plan.date >= BENCH_MAX_REPS_FROM;
}

/** A lift's prescription as the row has it: "2 × 5", or the row's own reps where it sets them. */
export function prescriptionOn(plan: PlanDay | undefined, e: PlannedExercise): string {
  if (!plan) return e.prescription;
  const reps = plannedReps(plan, e.name);
  if (sameExercise(e.name, "Bench press") && benchMaxReps(plan)) return "Sets to max reps, full range";
  if (sameExercise(e.name, "Trap bar deadlift") && reps !== undefined && plan.trapBarBackoff !== undefined) {
    return `Top set of ${reps}, then a back-off of 5`;
  }
  return reps !== undefined && reps !== e.reps && e.sets !== undefined ? `${e.sets} × ${reps}` : e.prescription;
}
