import type { TrendBreak } from "@/components/TrendChart";
import {
  addDays,
  entryMacros,
  goalsOver,
  parseDateKey,
  targetStatus,
} from "./nutrition";
import type { Goals, LogEntry, MealSlot } from "./types";

/** A day's food as the calendar shows it. */
export interface DayTotals {
  calories: number;
  protein: number;
  meals: Record<MealSlot, number>;
  /** The single biggest item by calories. */
  top: { name: string; calories: number };
}

export interface WeekTotals {
  /** Averages over the days counted, never divided by seven. */
  calories: number;
  protein: number;
  /** Days in the average. */
  days: number;
  /** Logged break days left out of the average. */
  skipped: number;
  /** Every logged day was a break day, so those are averaged and the week pales. */
  breakOnly: boolean;
  /** The same days' goals, with the calorie goal their mean (`goalsOver`). */
  goals: Goals;
}

export const mondayOf = (key: string) => addDays(key, -((parseDateKey(key).getDay() + 6) % 7));

export const breakAt = (breaks: TrendBreak[], date: string) =>
  breaks.find((b) => date >= b.start && date <= b.end);

export function dayTotals(entries: LogEntry[]): Map<string, DayTotals> {
  const out = new Map<string, DayTotals>();
  for (const e of entries) {
    const m = entryMacros(e);
    const t = out.get(e.date) ?? {
      calories: 0,
      protein: 0,
      meals: { breakfast: 0, lunch: 0, dinner: 0, snack: 0 },
      top: { name: "", calories: -1 },
    };
    t.calories += m.calories;
    t.protein += m.protein;
    t.meals[e.slot] += m.calories;
    if (m.calories > t.top.calories) t.top = { name: e.name, calories: m.calories };
    out.set(e.date, t);
  }
  return out;
}

/** Finished days only, keyed by Monday, as `hitRate()` groups them. */
export function weekTotals(
  days: Map<string, DayTotals>,
  goals: Goals,
  breaks: TrendBreak[],
  builtOn: string,
): Map<string, WeekTotals> {
  type Day = { date: string; t: DayTotals };
  const acc = new Map<string, { home: Day[]; away: Day[] }>();
  for (const [date, t] of days) {
    if (date >= builtOn) continue;
    const monday = mondayOf(date);
    const w = acc.get(monday) ?? { home: [], away: [] };
    (breakAt(breaks, date) ? w.away : w.home).push({ date, t });
    acc.set(monday, w);
  }
  const out = new Map<string, WeekTotals>();
  for (const [monday, { home, away }] of acc) {
    const counted = home.length > 0 ? home : away;
    out.set(monday, {
      calories: counted.reduce((s, d) => s + d.t.calories, 0) / counted.length,
      protein: counted.reduce((s, d) => s + d.t.protein, 0) / counted.length,
      days: counted.length,
      skipped: home.length > 0 ? away.length : 0,
      breakOnly: home.length === 0,
      goals: goalsOver(goals, counted.map((d) => d.date)),
    });
  }
  return out;
}

/** Which of the two targets a total met, from the one definition of each. */
export const metTargets = (t: { calories: number; protein: number }, goals: Goals) => {
  const s = targetStatus(t, goals);
  return { calories: s === "both" || s === "calories", protein: s === "both" || s === "protein" };
};
