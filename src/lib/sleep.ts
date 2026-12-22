import { addDays, dayNumber } from "@/lib/nutrition";
import type { Checkin } from "@/lib/trainingTypes";
import { weeksThenDays } from "@/lib/trendWindow";

/**
 * Nights, from the check-ins. A night belongs to the morning it ended on, as
 * `data/checkins.csv` files it, and its two ends are minutes after noon the day
 * before, so 11 pm is 660, 7 am is 1140 and a bedtime past midnight is later
 * than one before it.
 */
export interface Night {
  date: string;
  bed: number;
  wake: number;
}

/** A place on the chart: a night, a week's average of them, or a morning with no times. */
export interface SleepPoint {
  date: string;
  /** The last day of the week, when this is an average. */
  end?: string;
  night?: { bed: number; wake: number };
}

const DAY = 24 * 60;
const NOON = DAY / 2;

function afterNoon(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h * 60 + m + NOON) % DAY;
}

/** The night a check-in recorded, when it has both ends. */
export function nightOf(c: Checkin): Night | undefined {
  if (!c.sleepStart || !c.sleepEnd) return undefined;
  const bed = afterNoon(c.sleepStart);
  const wake = afterNoon(c.sleepEnd);
  return { date: c.date, bed, wake: wake > bed ? wake : wake + DAY };
}

/** Every night on file, oldest first. */
export const nightsIn = (checkins: Checkin[]): Night[] =>
  checkins
    .flatMap((c) => nightOf(c) ?? [])
    .sort((a, b) => a.date.localeCompare(b.date));

/** Minutes after noon as a clock: 660 is "11:00 pm". Neither this nor a length breaks across lines. */
export function clockAt(min: number): string {
  const t = (Math.round(min) + NOON) % DAY;
  const hour = Math.floor(t / 60) % 12 || 12;
  return `${hour}:${String(t % 60).padStart(2, "0")}\u00a0${t < NOON ? "am" : "pm"}`;
}

/** "8 h 35 m". */
export function hoursAsleep({ bed, wake }: { bed: number; wake: number }): string {
  const min = Math.round(wake - bed);
  return min % 60 === 0 ? `${min / 60}\u00a0h` : `${Math.floor(min / 60)}\u00a0h\u00a0${min % 60}\u00a0m`;
}

/** The mean bedtime and the mean waking, and so the mean night between them. */
export function averageNight(nights: Night[]): { bed: number; wake: number } | undefined {
  if (nights.length === 0) return undefined;
  const mean = (key: "bed" | "wake") => nights.reduce((sum, n) => sum + n[key], 0) / nights.length;
  return { bed: mean("bed"), wake: mean("wake") };
}

/** The nights in the seven days ending on a date. */
export const weekTo = (nights: Night[], date: string) =>
  nights.filter((n) => n.date <= date && dayNumber(date) - dayNumber(n.date) < 7);

/**
 * The chart's points: a week's average for each older week, then a night each,
 * on the same days as the food charts. Nothing is left out of an average, since
 * a trip moves the food and is no reason to drop a night.
 */
export function sleepPoints(nights: Night[], today: string): SleepPoint[] {
  if (nights.length === 0) return [];
  const on = new Map(nights.map((n) => [n.date, n]));
  const days: SleepPoint[] = [];
  for (let d = nights[0].date; d <= today; d = addDays(d, 1)) days.push({ date: d, night: on.get(d) });
  const { weeks, recent } = weeksThenDays(days, today);
  return [
    ...weeks.map(
      ([monday, week]): SleepPoint => ({
        date: monday,
        end: addDays(monday, 6),
        night: averageNight(week.flatMap((p) => on.get(p.date) ?? [])),
      }),
    ),
    ...recent,
  ];
}
