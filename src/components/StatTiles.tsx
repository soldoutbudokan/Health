import type { Food } from "@/lib/types";
import { round } from "@/lib/nutrition";
import { typeset } from "@/lib/labels";
import { caloriesPerProteinGram, foodLabel } from "@/lib/search";

/** One cell of the figures under the board: a label, a figure and what it covers. They share one panel, `.tiles`. */
export function StatTile({
  label,
  value,
  unit,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  tone?: "neutral" | "good" | "warn";
}) {
  const color =
    tone === "good"
      ? "var(--success-text)"
      : tone === "warn"
        ? "var(--status-serious)"
        : undefined;

  return (
    <div className="tile">
      <dt>{label}</dt>
      <dd>
        <span className="fig tnum" style={{ color }}>
          {value}
          {unit && <small>{unit}</small>}
        </span>
        {hint && <span className="tile-hint">{typeset(hint)}</span>}
      </dd>
    </div>
  );
}

/**
 * Given what's left in the budget, name specific things that would close the
 * gap. Ranked by how much of the remaining protein they deliver per calorie.
 * Only for today: a day that's over has nothing left to close.
 *
 * This reads the *catalog*, not the log, so it still means something in a
 * read-only app: it answers "what could close this gap", and the answer is a
 * shopping decision rather than a button. Nothing here logs anything — the
 * rows are text, not controls.
 */
export function GapClosers({
  foods,
  needProtein,
  remainingCalories,
  pace,
}: {
  foods: Food[];
  needProtein: number;
  remainingCalories: number;
  /** "About 45 g a meal across 2 more." */
  pace: string;
}) {
  if (foods.length === 0) return null;

  return (
    <section className="card gap">
      <h2>Closing the gap</h2>
      <p className="gap-need tnum">
        <b>{round(needProtein)} g of protein</b> to go,{" "}
        {remainingCalories > 0 ? `${round(remainingCalories).toLocaleString("en-US")} kcal left` : "no calories left"}.{" "}
        {pace}
      </p>

      <ul>
        {foods.map((f) => {
          const covers = Math.min(100, (f.macros.protein / needProtein) * 100);
          const fits = remainingCalories <= 0 || f.macros.calories <= remainingCalories;
          const cost = caloriesPerProteinGram(f.macros);
          return (
            <li key={f.id}>
              <div>
                <p>{typeset(foodLabel(f))}</p>
                <p className="tnum">
                  {round(f.macros.protein)} g protein, {round(f.macros.calories)} kcal
                  {cost !== null && `, ${round(cost, 1)} a gram`}
                </p>
              </div>
              {/* The share is a length and a figure, and what doesn't fit says so. */}
              <div className="tnum" data-over={fits ? undefined : ""}>
                <b>{Math.round(covers)}%</b>
                <i aria-hidden="true">
                  <i style={{ width: `${covers}%` }} />
                </i>
                {!fits && <small>over the calories</small>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="gap-foot">From the catalog, the most protein for the calories first.</p>
    </section>
  );
}
