import {
  JUMP_TESTS,
  LOADS,
  PRESS_TOOLS,
  RESTING_HR,
  RUN_TOP,
  dunkVerticalIn,
  verticalFromAirTime,
} from "@/data/nextBlock";
import { addDays, parseDateKey, round } from "./nutrition";
import { sameExercise } from "./training";
import type { Checkin, WorkoutSet } from "./trainingTypes";

/**
 * The 2027 goals as lines, for the dashboard. They took the place of the trap
 * bar, squat and bench on December 21, 2026: two of those were closed and the
 * third set aside, and `/training` still charts all three.
 *
 * Computed on the build machine, so the block's data file stays out of the
 * dashboard's bundle. Every point is something logged; a goal with nothing
 * logged yet has no points and says so. A goal goes by the name it has on
 * `/next-block`, and what is measured for it stands beside the target.
 */
export interface TrendPoint {
  date: string;
  value: number;
  /** "100 lb × 5", "31 min · 5.1 km". */
  label: string;
}

export interface GoalTrend {
  id: string;
  name: string;
  colour: string;
  target?: number;
  /** "Longest run, target 50 min", printed under the name: what is measured, and how far it has to go. */
  targetLabel?: string;
  /** What a goal with no points says, as `/next-block` says it. */
  none?: string;
  points: TrendPoint[];
}

const monday = (key: string) => addDays(key, -((parseDateKey(key).getDay() + 6) % 7));

/** The best point per key, oldest first. */
function bestBy<T>(rows: T[], key: (r: T) => string, value: (r: T) => number): T[] {
  const best = new Map<string, T>();
  for (const r of rows) {
    const cur = best.get(key(r));
    if (!cur || value(r) > value(cur)) best.set(key(r), r);
  }
  return [...best.values()];
}

export function goalTrends(checkins: Checkin[], sets: WorkoutSet[], from: string): GoalTrend[] {
  const recent = sets.filter((s) => s.date >= from);

  const heart: TrendPoint[] = checkins
    .filter((c) => c.date >= from && c.restingHrBpm !== undefined)
    .map((c) => ({ date: c.date, value: c.restingHrBpm!, label: `${c.restingHrBpm} bpm` }));

  // The week's longest: Wednesday's short run would saw the line in half.
  const runNames = LOADS.runWalk.log ?? [];
  const runs: TrendPoint[] = bestBy(
    recent.filter((s) => s.durationMin !== undefined && runNames.some((n) => sameExercise(s.exercise, n))),
    (s) => monday(s.date),
    (s) => s.durationMin!,
  ).map((s) => ({
    date: s.date,
    value: s.durationMin!,
    label: `${round(s.durationMin!)} min${s.distanceKm !== undefined ? ` · ${round(s.distanceKm, 1)} km` : ""}`,
  }));

  // A tool's numbers mean nothing on another, so each gets its own line. The
  // paused press runs lighter on purpose and stays off.
  const presses: GoalTrend[] = PRESS_TOOLS.map((tool) => {
    const names = tool.log.filter((n) => !/^paused\b/i.test(n));
    const mine = recent.filter(
      (s) =>
        s.kind !== "warmup" &&
        s.weightLbs !== undefined &&
        s.reps !== undefined &&
        names.some((n) => sameExercise(s.exercise, n)),
    );
    return {
      id: `press-${tool.id}`,
      name: `Incline press, ${tool.short.toLowerCase()}`,
      colour: "var(--series-carbs)",
      points: bestBy(mine, (s) => s.date, (s) => s.weightLbs! + s.reps! / 100).map((s) => ({
        date: s.date,
        value: s.weightLbs!,
        label: `${round(s.weightLbs!, 1)} lb × ${s.reps}`,
      })),
    };
  }).filter((t) => t.points.length > 0);

  const jumps: TrendPoint[] = JUMP_TESTS.filter((j) => j.kind === "approach" && j.date >= from).map((j) => {
    const inches = verticalFromAirTime(j.airTimeS);
    return { date: j.date, value: inches, label: `${inches.toFixed(1)} in` };
  });

  const byDate = (t: GoalTrend): GoalTrend => ({
    ...t,
    points: [...t.points].sort((a, b) => a.date.localeCompare(b.date)),
  });

  return [
    {
      id: "heart",
      name: "Resting heart rate",
      colour: "var(--series-conditioning)",
      target: RESTING_HR.max,
      targetLabel: `Target ${RESTING_HR.min}–${RESTING_HR.max} bpm`,
      points: heart,
    },
    {
      id: "run",
      name: "Half marathon",
      colour: "var(--series-protein)",
      target: RUN_TOP,
      targetLabel: `Longest run, target ${RUN_TOP} min`,
      none: "No run logged yet",
      points: runs,
    },
    ...(presses.length > 0
      ? presses
      : [{ id: "press", name: "Incline press", colour: "var(--series-carbs)", points: [] }]),
    {
      id: "jump",
      name: "Dunk",
      colour: "var(--series-fat)",
      target: dunkVerticalIn,
      targetLabel: `Approach jump, target about ${Math.round(dunkVerticalIn)} in`,
      none: "No jump filmed yet",
      points: jumps,
    },
  ].map(byDate);
}
