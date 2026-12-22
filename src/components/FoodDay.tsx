import { useMemo } from "react";
import type { Goals, LogEntry } from "@/lib/types";
import { goalsOn, microTotals, sumEntries } from "@/lib/nutrition";
import { CalorieRing, MacroSplit, Micros, ProteinRing } from "@/components/Meters";

/**
 * The selected day's food, on the left of the board: the two rings, where the
 * calories came from, and the three that are logged less reliably. It was the
 * top of `Dashboard` until December 22, 2026. Every row is there on an empty day
 * too, so stepping from day to day moves the numbers and nothing else.
 */
export function FoodDay({
  entries,
  goals,
  date,
  today,
}: {
  entries: LogEntry[];
  goals: Goals;
  date: string;
  /** Local calendar date of the build. */
  today: string;
}) {
  const totals = useMemo(() => sumEntries(entries), [entries]);
  const micros = useMemo(() => microTotals(entries), [entries]);
  // The selected day's own goal: a dated calorie span applies on its dates only.
  const goal = useMemo(() => goalsOn(goals, date).calories, [goals, date]);

  const state = date >= today ? "open" : entries.length > 0 ? "over" : "blank";

  return (
    <section>
      <h2 className="max-lg:sr-only">Food</h2>
      <div className="dials">
        <CalorieRing consumed={totals.calories} goal={goal} state={state} />
        <ProteinRing consumed={totals.protein} min={goals.proteinMin} max={goals.proteinMax} state={state} />
      </div>
      <MacroSplit protein={totals.protein} carbs={totals.carbs} fat={totals.fat} />
      <Micros fiber={micros.fiber} sugar={micros.sugar} sodium={micros.sodium} fiberGoal={goals.fiber} />
    </section>
  );
}
