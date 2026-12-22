import type { LogEntry } from "@/lib/types";
import { MEAL_LABELS, MEAL_SLOTS } from "@/lib/types";
import { entryMacros, groupBySlot, round, sumEntries } from "@/lib/nutrition";
import { typeset } from "@/lib/labels";
import { plain, portion, unsaid } from "@/lib/portion";
import { Caret } from "./Marks";
import { sourceSentence } from "./SourceBadge";

/**
 * The day's log, grouped by meal. Read-only: there is nothing to add, remove,
 * re-portion or move, because the only way anything gets in here is a row in
 * `data/log.csv` and a rebuild.
 *
 * One panel since December 22, 2026, not a card a meal. The units are named
 * once at the top and every number under them, an item's, a meal's or the
 * day's, sits in the same two columns. Names wrap instead of being cut.
 *
 * Empty slots are not rendered. A row of four headers with nothing under them
 * was scaffolding for the "+ Add" buttons that used to live in them.
 */
const kcal = (n: number) => round(n).toLocaleString("en-US");

export function MealList({ entries }: { entries: LogEntry[] }) {
  const bySlot = groupBySlot(entries);
  const slots = MEAL_SLOTS.filter((s) => bySlot[s].length > 0);

  if (slots.length === 0) return null;
  const day = sumEntries(entries);

  return (
    <section className="card meals">
      <div className="meals-line meals-head">
        <h2>Meals</h2>
        <span>kcal</span>
        <span>protein, g</span>
      </div>
      {slots.map((slot) => {
        const rows = bySlot[slot];
        const totals = sumEntries(rows);
        return (
          <section key={slot}>
            <div className="meals-line meal-head tnum">
              <h3>{MEAL_LABELS[slot]}</h3>
              {/* One item's total is the item. */}
              {rows.length > 1 && (
                <>
                  <span>{kcal(totals.calories)}</span>
                  <span className="prot">{round(totals.protein)}</span>
                </>
              )}
            </div>
            <ul>
              {rows.map((e) => (
                <EntryRow key={e.id} entry={e} />
              ))}
            </ul>
          </section>
        );
      })}
      <p className="meals-line meals-day tnum">
        <strong>The day</strong>
        <span>{kcal(day.calories)}</span>
        <span className="prot">{round(day.protein)}</span>
      </p>
    </section>
  );
}

/**
 * One thing eaten. The variant says what it was up to its first semicolon and
 * how the numbers were worked out after it, so the second half folds away
 * behind the row with the rest of the label and where the numbers came from.
 */
function EntryRow({ entry }: { entry: LogEntry }) {
  const m = entryMacros(entry);
  const [first, ...rest] = (entry.variant ?? "").split(/;\s*/);
  const amount = portion(entry.servings, entry.per);
  const what = unsaid(first, `${entry.name}, ${entry.per}, ${amount}`);
  const working = rest.join("; ");
  const brand = entry.brand && !plain(entry.name).includes(plain(entry.brand)) ? `, ${entry.brand}` : "";

  return (
    <li>
      <details className="fold">
        <summary className="meals-line tnum">
          <div>
            <p>
              <span className="meal-name">{entry.name}</span>
              {what && <span className="text-ink-2">, {typeset(what)}</span>}
            </p>
            <p className="meal-sub">
              {typeset(amount)}
              {brand}
            </p>
          </div>
          <span>{kcal(m.calories)}</span>
          <span className="prot">{round(m.protein)}</span>
          <Caret className="fold-caret meal-caret" size={12} />
        </summary>
        <div className="meal-more">
          <p className="tnum">
            {[
              `${round(m.carbs)} g carbs`,
              `${round(m.fat)} g fat`,
              m.fiber !== undefined && `${round(m.fiber)} g fiber`,
              m.sodium !== undefined && `${kcal(m.sodium)} mg sodium`,
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
          {working && <p>{working[0].toUpperCase() + typeset(working.slice(1)).replace(/\.$/, "")}.</p>}
          <p>{sourceSentence(entry.source)}</p>
        </div>
      </details>
    </li>
  );
}
