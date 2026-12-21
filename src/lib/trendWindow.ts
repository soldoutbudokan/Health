import type { TrendBreak, TrendPoint } from "@/components/TrendChart";
import { addDays, parseDateKey } from "@/lib/nutrition";

/** At least this many days are drawn one bar each. */
const RECENT_DAYS = 30;

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/**
 * Daily points in, and out come weekly averages for the older ones followed by
 * the recent days. A bar a day was too thin to read on a phone by day 140.
 *
 * The days start on a Monday, so there are 30 to 36 of them and every older
 * week is whole. A week averages as it does on the target calendar: logged days
 * outside the breaks, divided by those days, and a week of only break days
 * averages those. One partly recorded day makes its week's average a floor.
 */
export function recentByDay(
  points: TrendPoint[],
  breaks: TrendBreak[],
  today: string,
): TrendPoint[] {
  const monday = (key: string) => addDays(key, -((parseDateKey(key).getDay() + 6) % 7));
  const from = monday(addDays(today, 1 - RECENT_DAYS));

  const weeks = new Map<string, TrendPoint[]>();
  for (const p of points) {
    if (p.date >= from) continue;
    const key = monday(p.date);
    weeks.set(key, [...(weeks.get(key) ?? []), p]);
  }

  const averages = [...weeks].map(([start, days]): TrendPoint => {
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

  return [...averages, ...points.filter((p) => p.date >= from)];
}
