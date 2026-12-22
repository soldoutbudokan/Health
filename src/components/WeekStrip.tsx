import type { DaySlot } from "@/lib/training";
import { addDays, parseDateKey } from "@/lib/nutrition";
import { monthDay } from "@/lib/labels";
import { CARDIO_SESSIONS, GYM_SESSIONS, SESSION_SHORT, liftingTarget, type SessionType } from "@/lib/trainingTypes";

/**
 * Seven days as a strip, ending on the day the page is looking at. It ended on
 * the build day whatever the day until December 22, 2026.
 */
export function WeekStrip({
  week,
  gymThisWeek,
  daysThisWeek,
  dailyThisWeek,
  sinceDeload,
  end,
  today,
}: {
  week: DaySlot[];
  /** Lifting days only, against `liftingTarget()`. */
  gymThisWeek: number;
  /** Days with anything logged, lifting or not, except the daily routine. */
  daysThisWeek: number;
  /** Days with the daily routine logged, out of the seven. */
  dailyThisWeek: number;
  sinceDeload: number | undefined;
  /** The last day of the seven. */
  end: string;
  today: string;
}) {
  return (
    <section className="strip-week">
      <div className="strip-head">
        <h3>{end === today ? "Last seven days" : `The seven days to ${monthDay(end)}`}</h3>
        {/*
          Two figures, because "3 of 4 gym sessions" was one number doing two
          jobs and getting one of them wrong: the sled bout happened at the gym,
          so a week with it read as a session short. The total counts what was
          trained; the second counts only the lifting days the program
          prescribes, which is the number progression actually depends on.
        */}
        <span className="tnum">
          {daysThisWeek} day{daysThisWeek === 1 ? "" : "s"} trained, {gymThisWeek} of {liftingTarget(end)} lifting
        </span>
      </div>
      <ol className="strip">
        {week.map((d) => (
          <li key={d.date} data-end={d.date === end ? "" : undefined}>
            <span>{parseDateKey(d.date).toLocaleDateString("en-US", { weekday: "short" })}</span>
            <div
              data-state={d.session ? (chip(d.session.type) ? "filled" : "other") : d.break ? "break" : "none"}
              style={d.session && chip(d.session.type)}
            >
              {d.session ? (
                // "Heavy" over "lower" at every width, not on one line where it just fits.
                SESSION_SHORT[d.session.type].replace(/ (?=[^\d\s]+$)/, "\n")
              ) : d.break ? (
                "Off"
              ) : (
                <span className="sr-only">Nothing logged</span>
              )}
            </div>
          </li>
        ))}
      </ol>
      <p className="strip-foot">
        {sinceDeload === undefined
          ? "No deload recorded by then. The plan calls for one every 4–5 weeks."
          : sinceDeload === 0
            ? "The last deload ended this week. The next comes in 4–5 weeks."
            : `${sinceDeload} week${sinceDeload === 1 ? "" : "s"} since the last deload. The plan calls for one every 4–5.`}
        {dailyThisWeek > 0 && ` Daily routine on ${dailyThisWeek} of the 7 days.`}
      </p>
    </section>
  );
}

/**
 * The four filled chip states, and the whole of that colour scale: a gym day in
 * slot-1 blue, a cardio day in magenta, a full-body day in purple, a jump or
 * stretch day in teal. Every other day is a neutral surface, so nothing else
 * competes and the four only ever separate from each other, which they do
 * all-pairs in both modes: see globals.css and scripts/validate_palette.js.
 *
 * Full body is tested before the gym check on purpose: it is a member of
 * GYM_SESSIONS, so the blue branch would otherwise swallow it and the whole
 * point of the purple is that it not read as one of the four program days.
 */
function chip(type: SessionType): { background: string; color: string } | undefined {
  if (type === "full-body") return { background: "var(--series-fullbody)", color: "var(--on-fullbody)" };
  if (GYM_SESSIONS.includes(type)) return { background: "var(--chip-gym)", color: "var(--on-gym)" };
  if (CARDIO_SESSIONS.includes(type)) {
    return { background: "var(--series-conditioning)", color: "var(--on-conditioning)" };
  }
  if (["stretch", "daily", "jumps"].includes(type)) {
    return { background: "var(--series-stretch)", color: "var(--on-stretch)" };
  }
  return undefined;
}

/** The first day of the seven, for the counts that go with the strip. */
export const stripStart = (end: string) => addDays(end, -6);
