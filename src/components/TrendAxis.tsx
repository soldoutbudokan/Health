import { monthDay } from "@/lib/labels";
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
