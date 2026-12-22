import { addDays } from "@/lib/nutrition";
import { breakAt, mondayOf } from "@/lib/foodDays";

export interface TrendPoint {
  date: string;
  value: number;
  /** False for days with no entries at all. Drawn as an empty slot. */
  logged: boolean;
  /**
   * The day's total is a floor: some rows record this field and some leave it
   * blank, and a blank is "not recorded" and not zero. Drawn pale and read out
   * as "at least", or a day whose sodium came from two rows of nine would draw a
   * short bar and look like a light day.
   */
  partial?: boolean;
  /**
   * The day's own target, where it can change from day to day: the calorie
   * goal under a dated span in goals.json. When any point carries one, the
   * reference line steps with it instead of reading the flat `goal`.
   */
  goal?: number;
  /**
   * Set on a weekly average: the week's Sunday, `date` being its Monday. These
   * come first, from `recentByDay()`, and a slot's gap parts them from the days.
   */
  end?: string;
}

/** A stretch of not logging, with its reason. Shaded, so a gap reads as a trip. */
export interface TrendBreak {
  start: string;
  end: string;
  label: string;
}

/** At least this many days are drawn one bar each. */
const RECENT_DAYS = 30;

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/**
 * Daily points in, and out come the older ones by the Monday they fall under,
 * then the recent ones. A bar a day was too thin to read on a phone by day 140.
 * The recent days start on a Monday, so there are 30 to 36 of them and every
 * older week is whole.
 */
export function weeksThenDays<T extends { date: string }>(
  points: T[],
  today: string,
): { weeks: [string, T[]][]; recent: T[] } {
  const from = mondayOf(addDays(today, 1 - RECENT_DAYS));
  const weeks = new Map<string, T[]>();
  for (const p of points) {
    if (p.date >= from) continue;
    const key = mondayOf(p.date);
    weeks.set(key, [...(weeks.get(key) ?? []), p]);
  }
  return { weeks: [...weeks], recent: points.filter((p) => p.date >= from) };
}

/**
 * The food's points, averaged. A week averages as it does on the target
 * calendar: logged days outside the breaks, divided by those days, and a week of
 * only break days averages those. One partly recorded day makes its week's
 * average a floor.
 */
export function recentByDay(
  points: TrendPoint[],
  breaks: TrendBreak[],
  today: string,
): TrendPoint[] {
  const { weeks, recent } = weeksThenDays(points, today);
  const averages = weeks.map(([start, days]): TrendPoint => {
    const logged = days.filter((p) => p.logged);
    const home = logged.filter((p) => !breaks.some((b) => p.date >= b.start && p.date <= b.end));
    const counted = home.length > 0 ? home : logged;
    const goals = counted.flatMap((p) => (p.goal === undefined ? [] : [p.goal]));
    return {
      date: start,
      end: addDays(start, 6),
      value: counted.length > 0 ? mean(counted.map((p) => p.value)) : 0,
      logged: counted.length > 0,
      partial: counted.some((p) => p.partial),
      goal: goals.length > 0 ? mean(goals) : undefined,
    };
  });

  return [...averages, ...recent];
}

/** How many days wide a week's bar is, and the gap where the days take over. */
const WEEK_W = 1.6;
const SPLIT_W = 1.5;

/** Where a bar stands across its plot, in percent. */
export interface Slot {
  x: number;
  w: number;
}

type Spot = Pick<TrendPoint, "date" | "end">;

/** How many of the points are a week's average. They come first. */
export const weeksIn = (points: Spot[]) => points.filter((p) => p.end !== undefined).length;

/** One slot a point, wider for a week than for a day, with a gap where the days start. */
export function slotsFor(points: Spot[]): Slot[] {
  const weekly = weeksIn(points);
  const split = weekly > 0 && weekly < points.length ? SPLIT_W : 0;
  const total = weekly * WEEK_W + split + (points.length - weekly);
  let at = 0;
  return points.map((p, i) => {
    if (i === weekly) at += split;
    const w = p.end ? WEEK_W : 1;
    const slot = { x: (at / total) * 100, w: (w / total) * 100 };
    at += w;
    return slot;
  });
}

/** The break a point falls in. A week counts when all of it was away. */
export const awayAt = (breaks: TrendBreak[], p: Spot) =>
  breaks.find((b) => p.date >= b.start && (p.end ?? p.date) <= b.end) ?? (p.end ? undefined : breakAt(breaks, p.date));

/** The stretches away, a run of slots to a band, to shade behind the bars. */
export function awayBands(points: Spot[], slots: Slot[], breaks: TrendBreak[]): Slot[] {
  const bands: Slot[] = [];
  points.forEach((p, i) => {
    const b = awayAt(breaks, p);
    if (!b) return;
    const last = bands[bands.length - 1];
    if (i > 0 && awayAt(breaks, points[i - 1]) === b && last) last.w = slots[i].x + slots[i].w - last.x;
    else bands.push({ ...slots[i] });
  });
  return bands;
}
