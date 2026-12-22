import { LOADS, PRESS_TOOLS } from "@/data/nextBlock";
import { sameExercise, setsLine } from "./training";
import type { WorkoutSet } from "./trainingTypes";

/**
 * A day's sets of one lift, written one way everywhere: "50 a hand × 6, 6" on
 * Today, `/last-stretch` and `/next-block` alike. Which lifts are logged by
 * the hand, and that the fly is logged as both handles together, is in `LOADS`
 * and `PRESS_TOOLS`. Those are big, so this is for the build machine only.
 */
export function saySets(exercise: string, sets: WorkoutSet[]): string {
  const load =
    Object.values(LOADS).find((l) => l.unit && l.log?.some((n) => sameExercise(n, exercise))) ??
    PRESS_TOOLS.find((t) => t.unit && t.log.some((n) => sameExercise(n, exercise)));
  const scale = load && "scale" in load ? load.scale : undefined;
  return setsLine(sets, scale, load?.unit);
}
