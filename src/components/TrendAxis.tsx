import { monthDay } from "@/lib/labels";
import { parseDateKey } from "@/lib/nutrition";
import { weeksIn, type Slot } from "@/lib/trendWindow";

/** The two halves of a chart that averages its older weeks, named over the bars. */
export function TrendParts({
  points,
  slots,
  each = "By day",
}: {
  points: { date: string; end?: string }[];
  slots: Slot[];
  each?: string;
}) {
  const weekly = weeksIn(points);
  if (weekly === 0 || weekly === points.length) return null;
  return (
    <p className="fc-parts" aria-hidden="true">
      <span>
        Weekly<i> averages</i>
      </span>
      <span style={{ left: `${slots[weekly].x}%` }}>{each}</span>
    </p>
  );
}

/** The dates under it: the first, where the days take over, and the last. */
export function TrendDates({
  points,
  slots,
  first,
  last,
}: {
  points: { date: string; end?: string }[];
  slots: Slot[];
  first: string;
  last: string;
}) {
  const weekly = weeksIn(points);
  return (
    <p className="fc-dates" aria-hidden="true">
      <span>{monthDay(first)}</span>
      {weekly > 0 && weekly < points.length && (
        <span style={{ left: `${slots[weekly].x}%` }}>{monthDay(points[weekly].date)}</span>
      )}
      <span>{monthDay(last)}</span>
    </p>
  );
}

/**
 * The dates under a chart of days only: each day up to a fortnight, each Monday
 * up to about a month, and each month after that. A month's name is only printed
 * where it changes.
 */
export function TrendTicks({ points, slots }: { points: { date: string }[]; slots: Slot[] }) {
  const n = points.length;
  const day = (key: string) => Number(key.slice(8));
  const marks = points.flatMap(({ date }, i) => {
    if (n > 45) {
      const room = points.slice(i + 1, i + 13).every((p) => day(p.date) !== 1);
      if (day(date) !== 1 && !(i === 0 && room)) return [];
      return [{ i, label: parseDateKey(date).toLocaleDateString("en-US", { month: "short" }) }];
    }
    if (n > 14 && parseDateKey(date).getDay() !== 1) return [];
    return [{ i, label: monthDay(date) }];
  });
  let month = "";
  return (
    <p className="fc-ticks" aria-hidden="true">
      {marks.map(({ i, label }) => {
        const seen = points[i].date.slice(0, 7) === month;
        month = points[i].date.slice(0, 7);
        return (
          <span key={i} data-months={n > 45 ? "" : undefined} style={{ left: `${slots[i].x + (n > 45 ? 0 : slots[i].w / 2)}%` }}>
            {seen && n <= 45 ? day(points[i].date) : label}
          </span>
        );
      })}
    </p>
  );
}
