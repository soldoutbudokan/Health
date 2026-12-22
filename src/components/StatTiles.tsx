import type { Food } from "@/lib/types";
import { round } from "@/lib/nutrition";
import { typeset } from "@/lib/labels";
import { foodLabel } from "@/lib/search";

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
 * gap. `suggestGapClosers()` picks them by how much of the remaining protein
 * they bring and how few calories they bring it for; the list then runs from
 * the largest share down, which is what the bars draw.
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
  /** "about 45 g a meal across 2 more" */
  pace: string;
}) {
  if (foods.length === 0) return null;

  return (
    <section className="card gap">
      <h2>Closing the gap</h2>
      <p className="gap-need tnum">
        <b>{round(needProtein)}&nbsp;g of protein to go</b>, {pace}
        {remainingCalories <= 0 && ", and no calories left"}.
      </p>

      <p className="gap-head">
        <span>One serving</span>
        <span>of the {round(needProtein)}&nbsp;g</span>
      </p>
      <ul>
        {[...foods]
          .sort((a, b) => b.macros.protein - a.macros.protein)
          .map((f) => {
            const covers = Math.min(100, (f.macros.protein / needProtein) * 100);
            const fits = remainingCalories <= 0 || f.macros.calories <= remainingCalories;
            return (
              <li key={f.id}>
                <div>
                  <p>{typeset(foodLabel(f))}</p>
                  <p className="tnum">
                    {round(f.macros.protein)}&nbsp;g protein for {round(f.macros.calories)}&nbsp;kcal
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
      <p className="gap-foot">Picked from the catalog for the most protein in the fewest calories.</p>
    </section>
  );
}
