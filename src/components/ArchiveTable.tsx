import type { ArchiveChange, ArchiveRoutineRow, GripReading } from "@/lib/trainingFile";
import { parseDateKey } from "@/lib/nutrition";

/**
 * The old spreadsheet, on the Program page, as a record and not as data. Its
 * settings mix pounds with machine pin numbers ("6 Reps at 13" is a pin, "5 Reps
 * at 145 lbs" is a weight), so it is printed word for word and nothing computes
 * on it. Guessing the units would invent numbers.
 */

const day = (key: string) =>
  parseDateKey(key).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function ArchiveRoutine({ rows }: { rows: ArchiveRoutineRow[] }) {
  return (
    <>
      <p>
        A five-day split, kept in a spreadsheet and shown here as it stood at the end. The settings mix pounds with machine
        pin numbers, so nothing on the site adds them up. The rows with a clear unit were copied into the log by hand. The
        file itself is <code>docs/irl-cdtw.xlsx</code>.
      </p>
      <div className="old">
        {[...new Set(rows.map((r) => r.day))].map((name) => (
          <div key={name}>
            <h4>{name}</h4>
            <ul>
              {rows
                .filter((r) => r.day === name)
                .map((r, i) => (
                  <li key={`${r.exercise}-${i}`}>
                    <span>{r.exercise}</span>
                    <span className="tnum">{r.setting || "not set"}</span>
                    <small>{r.focus}</small>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

export function ArchiveChanges({ rows }: { rows: ArchiveChange[] }) {
  return (
    <table className="old-table tnum">
      <thead>
        <tr>
          <th scope="col">Date</th>
          <th scope="col">Exercise</th>
          <th scope="col">Day</th>
          <th scope="col">New setting</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((c, i) => (
          <tr key={`${c.date}-${c.exercise}-${i}`}>
            <td>{day(c.date)}</td>
            <td>{c.exercise}</td>
            <td>{c.day}</td>
            <td>{c.setting}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GripReadings({ rows }: { rows: GripReading[] }) {
  return (
    <>
      <h4>Grip</h4>
      <p>The spreadsheet never recorded a unit for these, so none is shown.</p>
      <table className="old-table old-grip tnum">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Left</th>
            <th scope="col">Right</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.date}>
              <td>{day(g.date)}</td>
              <td>{g.left ?? "none"}</td>
              <td>{g.right ?? "none"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
