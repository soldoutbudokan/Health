import type { LiftLine, SessionCheck } from "@/lib/planCompare";
import { typeset } from "@/lib/labels";

const MARK: Record<NonNullable<LiftLine["way"]>, string> = { short: "−", over: "+", missed: "×" };

/** "50 a hand × 6, 6" and "back-off 270" stay whole; a line may turn at the dot between two weights. */
const sets = (text: string) =>
  typeset(text)
    .replace(/(\d) a (hand|side)\b/g, "$1\u00a0a\u00a0$2")
    .replace(/back-(offs?) /g, "back-\u2060$1\u00a0")
    .replace(/, (?=\d)/g, ",\u00a0");

/**
 * A logged session, a line a lift: what was planned, what was done, and a mark
 * only where the two differ. Today and `/last-stretch` print the same one. A
 * session no plan covers has two columns.
 *
 * On a phone the plan drops under the lift's name, so a line still reads across.
 * That lays the rows out as grids, which takes a table's meaning away from a
 * screen reader in some browsers, so the roles are written out.
 */
export function LiftTable({ check }: { check: SessionCheck }) {
  const { lines } = check;
  if (lines.length === 0) return null;
  const planned = lines.some((l) => l.planned);

  return (
    <div className="lifts">
      <table role="table" data-planned={planned ? "" : undefined}>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader">Lift</th>
            {planned && <th role="columnheader">Planned</th>}
            <th role="columnheader">Done</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {lines.map((l, i) => (
            <tr key={`${l.lift}-${i}`} role="row">
              {/* A warmup has no plan beside it, so its note has the room. */}
              <th role="rowheader" colSpan={planned && !l.planned ? 2 : undefined}>
                <span>{l.lift}</span>
                {l.note && <small>{typeset(l.note)}</small>}
              </th>
              {l.planned && (
                <td role="cell" className="lifts-plan">
                  {sets(l.planned)}
                </td>
              )}
              <td role="cell" className="lifts-done tnum">
                {l.done && (l.done === "Done" ? "Done" : <b>{sets(l.done)}</b>)}
                {l.effort && <span>{l.effort}</span>}
                {l.differs && (
                  <span data-way={l.way}>
                    <i aria-hidden="true">{l.way && MARK[l.way]}</i>
                    {l.differs}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
