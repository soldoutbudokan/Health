import { BC_ENDS, RUN_SPEED, type BlockDay, type Slot } from "@/data/nextBlock";
import { addDays, round } from "./nutrition";
import { sameExercise } from "./training";
import type { WorkoutSet } from "./trainingTypes";

/**
 * A pace to beat for every cardio session, asked for on December 21, 2026. It
 * climbs the way the lifts do: hold the resistance, go about 1% faster than
 * the best at that level, and take the next level once the best is 5% over the
 * level's first go. The numbers come from the log, so a machine never logged
 * has a rule and no figure. Speeds compare on one machine at one level and
 * nowhere else, so the bike in BC keeps its own.
 *
 * A deload week and the day after BC's gym day have no challenge. A ride that
 * names its own `machine`, BC's steady-hard one, is compared only with itself.
 */

const KM_PER_MILE = 1.609344;
const STEP = 1.01;
const LEVEL_UP = 1.05;
/** The incline walk goes by 0.1 mph, and up a percent of incline after three of those. */
const WALK_STEPS = 3;
const MAX_INCLINE = 12;
/** A figure dates quickly, so days further out than this carry the rule instead. */
const DAYS_AHEAD = 7;

interface Machine {
  name: string;
  log: string;
  house?: boolean;
  walk?: boolean;
}

const MACHINES: Record<"Z" | "I", Machine[]> = {
  Z: [
    { name: "Bike", log: "Bike" },
    { name: "Elliptical", log: "Elliptical" },
    { name: "Incline walk", log: "Incline walk", walk: true },
    { name: "Bike at the house", log: "House bike", house: true },
  ],
  I: [
    { name: "Bike", log: "Bike intervals" },
    { name: "Bike at the house", log: "House bike intervals", house: true },
  ],
};

interface Go {
  date: string;
  kmh: number;
  level?: number;
}

/** One entry a day the machine was logged with a time and a distance, oldest first. */
function goes(sets: WorkoutSet[], log: string): Go[] {
  const byDate = new Map<string, { km: number; min: number; level?: number }>();
  for (const s of sets) {
    if (s.kind !== "cardio" || !sameExercise(s.exercise, log)) continue;
    if (!s.distanceKm || !s.durationMin) continue;
    const day = byDate.get(s.date) ?? { km: 0, min: 0 };
    day.km += s.distanceKm;
    day.min += s.durationMin;
    day.level = s.level ?? day.level;
    byDate.set(s.date, day);
  }
  return [...byDate.entries()]
    .map(([date, d]) => ({ date, kmh: d.km / (d.min / 60), level: d.level }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** The next target on one machine, or nothing if it has no pace in the log. */
export function nextTarget(sets: WorkoutSet[], m: Machine, minutes?: number): string | undefined {
  const all = goes(sets, m.log);
  const last = all.at(-1);
  if (!last) return undefined;
  const here = all.filter((g) => g.level === last.level);
  const first = here[0].kmh;
  const best = Math.max(...here.map((g) => g.kmh));

  if (m.walk) {
    const mph = (kmh: number) => Math.round((kmh / KM_PER_MILE) * 10) / 10;
    const at = last.level !== undefined ? ` at ${round(last.level, 1)}%` : "";
    const steps = Math.round((mph(best) - mph(first)) * 10);
    if (last.level !== undefined && last.level < MAX_INCLINE && steps >= WALK_STEPS) {
      return `${m.name}: up to ${round(last.level + 1, 1)}% incline, back at ${mph(first).toFixed(1)} mph.`;
    }
    return `${m.name}: ${(mph(best) + 0.1).toFixed(1)} mph${at}. Your best there is ${mph(best).toFixed(1)}.`;
  }

  const at = last.level !== undefined ? `, level ${round(last.level, 1)}` : "";
  if (last.level !== undefined && best >= first * LEVEL_UP) {
    return `${m.name}: up to level ${round(last.level + 1, 1)}. You're 5% over your first go at level ${round(last.level, 1)}, so this one sets a new number.`;
  }
  const target = best * STEP;
  const far = minutes !== undefined ? `, or ${((target * minutes) / 60).toFixed(1)} km in ${minutes} min` : "";
  return `${m.name}${at}: ${target.toFixed(1)} km/h${far}. Your best there is ${best.toFixed(1)}.`;
}

/** "7:10" a km. */
function pace(mph: number): string {
  const seconds = Math.round(3600 / (mph * KM_PER_MILE));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

const RULE: Record<"Z" | "I", string> = {
  Z: "Bike, elliptical or walk: the same level as last time, about 1% faster. At 5% over your first go there, take the next level.",
  I: "The same level as last time, about 1% faster across the hard efforts. At 5% over your first go there, take the next level.",
};

/** What a day's card prints of it. */
export interface Challenge {
  /** The run's speed, on a day with one. */
  run?: string;
  /** A target a machine, or the rule while the log holds no pace. */
  ride: string[];
}

/** The pace to beat for one of a day's sessions. */
export function challengeFor(slot: Slot, day: BlockDay, sets: WorkoutSet[], today: string): Challenge | undefined {
  if (slot.id !== "Z" && slot.id !== "I") return undefined;
  if (day.deload) return { ride: ["None in a deload week. Go easy."] };
  const house = day.date <= BC_ENDS;
  if (house && slot.recovery) return { ride: ["None the day after the gym. Very easy, or a walk."] };

  const mph = [...RUN_SPEED].reverse().find((s) => s.from <= day.date)?.mph;
  const run =
    slot.run !== undefined && mph !== undefined
      ? `${mph.toFixed(1)} mph at 1% on the treadmill, or ${pace(mph)}\u00a0a\u00a0km outside.`
      : undefined;

  const near = day.date <= addDays(today, DAYS_AHEAD);
  const left = slot.id === "Z" && slot.minutes !== undefined ? slot.minutes - (slot.run ?? 0) : undefined;
  const machines: Machine[] = slot.machine
    ? [{ name: "Bike at the house", log: slot.machine, house: true }]
    : MACHINES[slot.id];
  const targets = near
    ? machines
        .filter((m) => (m.house === true) === house)
        .map((m) => nextTarget(sets, m, left))
        .filter((t) => t !== undefined)
    : [];
  // The house has one machine, so its rule doesn't list three.
  const rule = house ? RULE[slot.id].replace("Bike, elliptical or walk: the", "The") : RULE[slot.id];
  const ride = targets.length > 0 ? targets : [rule];
  if (slot.id === "Z") ride.push("It only counts if you can still talk in full sentences. If not, slow down and repeat it next time.");
  return { run, ride };
}
