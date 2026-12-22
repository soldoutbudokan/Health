import {
  dailyDaysIn,
  gymSessionsIn,
  lastDeload,
  trainingDaysIn,
  weekStrip,
  type PlanMarks,
} from "@/lib/training";
import { addDays, dayNumber, parseDateKey } from "@/lib/nutrition";
import { monthDay } from "@/lib/labels";
import {
  CARDIO_SESSIONS,
  GYM_SESSIONS,
  SESSION_SHORT,
  type Session,
  type SessionType,
  type TrainingBreak,
} from "@/lib/trainingTypes";

/** Lifting days a week before there was a plan by date. */
const UNPLANNED = 4;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Seven days as a strip, ending on the day the page is looking at. It ended on
 * the build day whatever the day until December 22, 2026.
 *
 * Two figures head it, because "3 of 4 gym sessions" was one number doing two
 * jobs and getting one of them wrong: the sled bout happened at the gym, so a
 * week with it read as a session short. The first counts days with anything
 * logged but the daily routine. The second counts lifting days against the ones
 * planned in those seven days.
 */
export function WeekStrip({
  sessions,
  breaks,
  plan,
  end,
  today,
}: {
  sessions: Session[];
  breaks: TrainingBreak[];
  plan: PlanMarks;
  /** The last day of the seven. */
  end: string;
  today: string;
}) {
  const from = addDays(end, -6);
  const week = weekStrip(sessions, breaks, end);
  const lifted = gymSessionsIn(sessions, from, end);
  const asked = from < plan.from ? UNPLANNED : plan.lifts.filter((d) => d >= from && d <= end).length;
  const daily = dailyDaysIn(sessions, from, end);
  const off = [...new Set(week.flatMap((d) => (!d.session && d.break ? d.break : [])))];
  const eased = lastDeload(sessions, breaks, end);

  return (
    <section className="strip-week">
      <div className="strip-head">
        <h3>{end === today ? "Last seven days" : `The seven days to ${monthDay(end)}`}</h3>
        <span className="tnum">
          {plural(trainingDaysIn(sessions, from, end), "day")} trained
          {(lifted > 0 || asked > 0) && `, ${lifted <= asked ? `${lifted} of ${asked}` : lifted} lifting`}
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
        {off.length > 0 && `Off: ${off.map((b) => (b.deload ? `${b.label}, a deload` : b.label)).join(", ")}. `}
        {deloadLine(eased, off.some((b) => b.deload), plan, end, today)}
        {daily > 0 && ` Daily routine on ${daily} of the 7 days.`}
      </p>
    </section>
  );
}

/** When the last deload was, unless the line has just named it, and from today on when the next one starts. */
function deloadLine(
  last: { start: string; end: string } | undefined,
  said: boolean,
  plan: PlanMarks,
  date: string,
  today: string,
) {
  const next = date >= today ? plan.deloads.find((d) => d > date) : undefined;
  if (said) return next ? `The next starts ${monthDay(next)}.` : "";
  const ago = last && Math.floor((dayNumber(date) - dayNumber(last.end)) / 7);
  const was =
    last === undefined || ago === undefined
      ? "No deload recorded by then"
      : ago < 0
        ? "This is a deload"
        : ago === 0 || next
          ? `The last deload ended ${monthDay(last.end)}`
          : `${plural(ago, "week")} since the last deload`;
  return next ? `${was}, and the next starts ${monthDay(next)}.` : `${was}.`;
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
