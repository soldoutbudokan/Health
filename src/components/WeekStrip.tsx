import { formatDay } from "@/lib/labels";
import type { DaySlot } from "@/lib/training";
import { CARDIO_SESSIONS, GYM_SESSIONS, SESSION_SHORT, liftingTarget } from "@/lib/trainingTypes";

/**
 * The last seven days as a strip — orienting, so it sits above the detail
 * wherever it appears. Extracted from the training page so the dashboard's
 * training column can carry the same card.
 */
export function WeekStrip({
  week,
  gymThisWeek,
  daysThisWeek,
  dailyThisWeek,
  sinceDeload,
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
  today: string;
}) {
  return (
    <section className="card px-4 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">Last seven days</h2>
        {/*
          Two figures, because "3 of 4 gym sessions" was one number doing two
          jobs and getting one of them wrong: the sled bout happened at the gym,
          so a week with it read as a session short. The total counts what was
          trained; the second counts only the lifting days the program
          prescribes, which is the number progression actually depends on.
        */}
        <span className="tnum text-xs text-muted">
          {daysThisWeek} day{daysThisWeek === 1 ? "" : "s"} trained ·{" "}
          {gymThisWeek} of {liftingTarget(today)} lifting
        </span>
      </div>
      <ol className="mt-2.5 grid grid-cols-7 gap-1.5">
        {week.map((d) => {
          // The four filled chip states, and the whole of that colour scale: a
          // gym day in slot-1 blue, a cardio day in magenta, a full-body
          // day in purple, a jump or stretch day in teal. Every other day is a neutral
          // surface, so nothing else competes and the four only ever separate
          // from each other — which they do all-pairs in both modes, see
          // globals.css and scripts/validate_palette.js.
          //
          // full-body is tested BEFORE the gym check on purpose: it is a
          // member of GYM_SESSIONS, so the blue branch would otherwise swallow
          // it and the whole point of the purple is that it not read as one of
          // the four program days.
          //
          // Stretch was a neutral chip until August 19, 2026, which put it in
          // the same grey as `other` and `basketball` and read as "some session
          // happened". It is the one non-lifting type the program actually
          // prescribes — the trip ran it three times in six days — so a week of
          // maintenance was rendering as a week of nothing in particular.
          const isFullBody = d.session?.type === "full-body";
          const isGym = d.session ? GYM_SESSIONS.includes(d.session.type) : false;
          const fill = isFullBody
            ? { background: "var(--series-fullbody)", color: "var(--on-fullbody)" }
            : isGym
              ? { background: "var(--series-protein)", color: "#ffffff" }
              : d.session && CARDIO_SESSIONS.includes(d.session.type)
                ? {
                    background: "var(--series-conditioning)",
                    color: "var(--on-conditioning)",
                  }
                : d.session && ["stretch", "daily", "jumps"].includes(d.session.type)
                  ? {
                      background: "var(--series-stretch)",
                      color: "var(--on-stretch)",
                    }
                  : undefined;
          return (
            <li key={d.date} className="text-center">
              <div className="text-[10px] text-muted">
                {formatDay(d.date, today) === "Today"
                  ? "Today"
                  : new Date(`${d.date}T12:00:00`).toLocaleDateString("en-US", {
                      weekday: "narrow",
                    })}
              </div>
              <div
                className={`mt-1 grid h-11 place-items-center rounded-lg px-0.5 text-[10px] font-semibold leading-tight ${
                  fill
                    ? ""
                    : d.session
                      ? "bg-surface-2 text-ink-2"
                      : d.break
                        ? "bg-track text-muted"
                        : "border border-dashed border-hairline text-muted"
                }`}
                style={fill}
                title={d.session ? d.date : (d.break?.label ?? d.date)}
              >
                {d.session
                  ? SESSION_SHORT[d.session.type]
                  : d.break
                    ? "off"
                    : "—"}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-[11px] leading-snug text-muted">
        {sinceDeload === undefined
          ? "No deload week recorded yet. The plan calls for one every 4–5 weeks — mark it in data/sessions.csv or data/breaks.csv when it happens."
          : `${sinceDeload} week${sinceDeload === 1 ? "" : "s"} since the last deload. The plan calls for one every 4–5 weeks.`}{" "}
        {dailyThisWeek > 0 && `Daily routine on ${dailyThisWeek} of the 7 days.`}
      </p>
    </section>
  );
}
