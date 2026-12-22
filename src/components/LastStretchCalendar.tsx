"use client";

import type { ReactNode } from "react";
import { LiftTable } from "@/components/LiftTable";
import type { DaySession } from "@/lib/dayTraining";
import { PHASES, tally, type DayStatus, type DayView, type PlannedLift, type WeekView } from "@/lib/lastStretch";
import { dateRange, formatFullDay, monthDay, typeset } from "@/lib/labels";
import { parseDateKey, round } from "@/lib/nutrition";
import { GYM_SESSIONS, SESSION_LABELS, SESSION_SHORT } from "@/lib/trainingTypes";
import { useDrawer } from "@/lib/useDrawer";
import { Caret, Check, Cross, Star, Swap } from "./Marks";
import { TrapBarSetup } from "./TrapBarSetup";

/**
 * The Last Stretch calendar. Every value is a prop computed on the build
 * machine; the only state is which day is open. Nothing here reads the
 * clock, `today` arrives from the server component, and nothing here writes
 * anywhere: a tick is what the log says, not what was clicked.
 *
 * Consecutive weeks of one phase fold together, and a finished stretch starts
 * shut, so a phone opens on this week and not on September. Each folded one
 * shows a mark a day, so the fifteen weeks still read at a glance. The marks
 * and the tiles share their hues and the one key above them; a tile adds the
 * session's name and a tick, a swap or the word "missed", so colour never stands
 * alone. A session keeps its hue from the plan to the log and only fills in.
 *
 * The days a goal closed are the only solid green tiles. Every finished lift
 * was one until December 22, 2026, and thirty of them outshouted the four
 * results at the top of the page.
 */

const STATUS: Record<DayStatus, { mark?: ReactNode; word: string }> = {
  done: { mark: <Check size={11} />, word: "Done" },
  swapped: { mark: <Swap size={12} />, word: "Something else was done" },
  missed: { word: "Missed" },
  skipped: { word: "Skipped, it was optional" },
  rest: { word: "Nothing planned" },
  upcoming: { word: "Planned" },
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** What a tile and a mark are filled for. The last three are still to come. */
type Look = "lifted" | "rode" | "other" | "missed" | "skipped" | "rest" | "to-lift" | "to-ride" | "to-do";

/**
 * A finished lifting session is green, whichever gym day it turned out to be,
 * asked for on September 7, 2026. A ride or the old daily routine is teal: it
 * counts, but it isn't the thing being chased. A ride in BC is `conditioning`,
 * which took the daily routine's days and its colour on December 15, 2026.
 */
function lookOf({ plan, status, lead }: DayView): Look {
  const lift = plan.slot !== "rest" && GYM_SESSIONS.includes(plan.slot);
  const ride = plan.slot === "stretch" || plan.slot === "daily" || plan.slot === "conditioning";
  if (status === "rest") return "rest";
  if (status === "missed" || status === "skipped") return status;
  if (status === "upcoming") return lift ? "to-lift" : ride ? "to-ride" : "to-do";
  if (lead && GYM_SESSIONS.includes(lead)) return "lifted";
  return ride && status === "done" ? "rode" : "other";
}

/** A day in words: what its tile says, "Ride 45 and pushups", or the session's full name. */
function called({ plan, big, summary }: DayView): string {
  if (plan.slot === "rest") return big ? [big, ...summary].join(" ") : "Rest";
  return big ? [big, ...summary].join(" and ") : SESSION_LABELS[plan.slot];
}

/** A phone tile is about 45px wide: "270 / 185" takes two lines there, and "max reps" one word. */
const narrow = (lines: string[]) =>
  lines.flatMap((l) => (l === "pullup test" ? ["test"] : l.replace(" max reps", " max").split(" / ")));

function Tile({
  view,
  today,
  selected,
  goal,
  onSelect,
}: {
  view: DayView;
  today: string;
  selected: boolean;
  /** "Trap bar deadlift 300 × 5", on the day it closed. */
  goal?: string;
  onSelect: (date: string, tile: HTMLElement) => void;
}) {
  const { plan, status, lead } = view;
  const s = STATUS[status];
  const first = plan.date.endsWith("-01");
  // Something done on a day off is named for what it was.
  const name = plan.slot !== "rest" ? (view.big ?? SESSION_SHORT[plan.slot]) : lead ? SESSION_SHORT[lead] : view.big;
  const light = plan.deload && plan.slot !== "rest" && GYM_SESSIONS.includes(plan.slot);
  // What a day that didn't happen was planned at is a tap away.
  const lines = status === "missed" ? ["missed"] : status === "skipped" ? [] : view.summary;

  return (
    <button
      type="button"
      onClick={(e) => onSelect(plan.date, e.currentTarget)}
      aria-expanded={selected}
      aria-label={`${formatFullDay(plan.date)}: ${called(view)}. ${s.word}.${goal ? ` Goal closed: ${goal}.` : ""}`}
      className="ls-tile"
      data-look={lookOf(view)}
      data-goal={goal && ""}
      data-today={plan.date === today ? "" : undefined}
    >
      <span className="ls-tile-top tnum">
        <span className="ls-tile-date">
          {plan.date === today ? (
            "Today"
          ) : (
            <>
              {(first || parseDateKey(plan.date).getDay() === 1) && (
                <span data-first={first ? "" : undefined}>{monthDay(plan.date).slice(0, 3)} </span>
              )}
              {Number(plan.date.slice(8))}
            </>
          )}
        </span>
        <span className="ls-tile-mark" aria-hidden="true">
          {goal ? <Star size={12} /> : s.mark}
        </span>
      </span>
      {name && (
        <span className="ls-tile-words tnum">
          <span className="ls-tile-name">{typeset(name)}</span>
          {light && status !== "missed" && <span>deload</span>}
          {lines.map((l) => (
            <span key={l} className="ls-wide">
              {typeset(l)}
            </span>
          ))}
          {narrow(lines).map((l, i) => (
            <span key={`${l}-${i}`} className="ls-narrow" data-word={/\d/.test(l) ? undefined : ""}>
              {l.replace(/ ?× ?/, "\u200a×\u200a")}
            </span>
          ))}
          {lines.length === 0 && plan.optional && <span data-word="">optional</span>}
        </span>
      )}
    </button>
  );
}

/** One logged session against its plan: the same table as Today's. */
function Logged({ session: s, named }: { session: DaySession; named: boolean }) {
  const { verdict, lines } = s.check;
  // One line of the table says what a ride was.
  const facts = lines.length === 1 ? s.feel : s.facts;
  return (
    <section>
      <header>
        <h4>{named ? s.label : "What happened"}</h4>
        {verdict && (
          <p className="tnum" data-good={verdict === "As planned" ? "" : undefined}>
            {verdict}
          </p>
        )}
        {facts && <p className="tnum ls-facts">{facts}</p>}
      </header>
      <LiftTable check={s.check} />
    </section>
  );
}

/** What the log and the plan each said about the day, in sentences. */
function Words({ view }: { view: DayView }) {
  const { plan, logged } = view;
  const said = logged.filter((s) => s.note || s.flags.length > 0 || s.sweat || s.bodyweightLbs !== undefined);
  return (
    <>
      {said.map((s, i) => {
        const about = [s.sweat, s.bodyweightLbs !== undefined && `Bodyweight ${round(s.bodyweightLbs, 1)} lb`]
          .filter(Boolean)
          .join(". ");
        return (
          <section key={i}>
            <h4>{logged.length > 1 ? `${s.label}, the log` : "From the log"}</h4>
            {(about || s.flags.length > 0) && (
              <p className="tnum">
                {about && <span>{about}</span>}
                {s.flags.map((f) => (
                  <span key={f} className="flag">
                    {f.replace(/-/g, " ")}
                  </span>
                ))}
              </p>
            )}
            {s.note && <p>{typeset(s.note)}</p>}
          </section>
        );
      })}
      {plan.note && (
        <section>
          <h4>From the plan</h4>
          <p>{typeset(plan.note)}</p>
        </section>
      )}
    </>
  );
}

/** One lift as it was written, with its weight and the last time it was done. */
function Written({ l }: { l: PlannedLift }) {
  const dose = l.planned ?? l.prescription;
  const small = [l.planned && l.prescription, l.last && `Last: ${l.last}`].filter(Boolean).join(". ");
  return (
    <li className="ls-lift">
      <strong>
        {l.exercise}
        {l.optional && <small>, optional</small>}
      </strong>
      <b className="tnum">{typeset(l.optional ? dose.replace(/, optional$/, "") : dose)}</b>
      {small && <span className="tnum">{typeset(small)}</span>}
      {l.ramp && (
        <div className="ls-ramp tnum">
          <p>
            <span>The ramp</span>
            <span>Plates a side, 60 lb bar</span>
          </p>
          <ul>
            {l.ramp.map((r, j) => (
              <li key={j} data-top={r.label === "Top set" ? "" : undefined}>
                <span>{r.label}</span>
                <span>
                  {r.weight} × {r.reps}
                </span>
                <span>{r.perSide}</span>
              </li>
            ))}
          </ul>
          <p>
            A minute after the first two, 2&ndash;3 after the double, 4&ndash;5 after the single and again before the
            back-off. One try at the top set.
          </p>
        </div>
      )}
    </li>
  );
}

/** The plan's own list in two halves, or whole beside the trap bar's checklist on a day that has one. */
function PlanBody({ view: { lifts } }: { view: DayView }) {
  const setup = lifts.find((l) => l.setup)?.setup;
  const half = setup ? lifts.length : Math.ceil(lifts.length / 2);
  return (
    <div className="ls-day-body" data-plan={setup ? "beside" : "halves"}>
      <ol>
        {lifts.slice(0, half).map((l, i) => (
          <Written key={`${l.exercise}-${i}`} l={l} />
        ))}
      </ol>
      {half < lifts.length && (
        <ol start={half + 1}>
          {lifts.slice(half).map((l, i) => (
            <Written key={`${l.exercise}-${i}`} l={l} />
          ))}
        </ol>
      )}
      {setup && <TrapBarSetup setup={setup} />}
    </div>
  );
}

/**
 * The opened day. One that was trained has each lift's plan beside what was done,
 * then what was said about it, and folds the plan as it was written. One with
 * nothing logged is the plan: its note, then its list.
 */
function Detail({
  view,
  today,
  goal,
  onClose,
}: {
  view: DayView;
  today: string;
  goal?: string;
  onClose: () => void;
}) {
  const { plan, status, lifts, logged } = view;
  const s = STATUS[status];
  const trained = logged.length > 0;

  return (
    <section className="slab ls-day" aria-label={formatFullDay(plan.date)}>
      <header>
        <div className="ls-day-meta">
          <span>
            {PHASES[plan.phase]?.label ?? "Outside the plan"}
            {plan.deload && ", deload"}
            {plan.date === today && ", today"}
          </span>
          <span data-status={status}>
            {s.mark && <span aria-hidden="true">{s.mark}</span>}
            {s.word}
          </span>
          <button type="button" className="ls-close" onClick={onClose} aria-label="Close the day">
            <Cross size={16} />
          </button>
        </div>
        <h3>
          {/* "December 30" stays on one line. */}
          {parseDateKey(plan.date)
            .toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
            .replace(/ (?=\d)/, "\u00a0")}
        </h3>
        <p className="ls-day-name">
          {plan.slot === "rest" ? "Rest" : typeset(called(view))}
          {plan.optional && ", optional"}
        </p>
        {goal ? (
          <p className="ls-day-goal">
            <Star size={16} />
            <strong>Goal closed: {typeset(goal)}</strong>
          </p>
        ) : (
          plan.milestone && (
            <p className="ls-day-goal">
              <strong>{typeset(plan.milestone.replace(/ — .*$/, ""))}</strong>
            </p>
          )
        )}
        {!trained && plan.note && <p className="ls-day-note">{typeset(plan.note)}</p>}
      </header>

      {!trained && lifts.length > 0 && <PlanBody view={view} />}
      {trained && (
        <div className="ls-day-body">
          <div className="ls-logged">
            {logged.map((l, i) => (
              <Logged key={`${l.type}-${i}`} session={l} named={logged.length > 1 || l.type !== plan.slot} />
            ))}
          </div>
          <div className="ls-words">
            <Words view={view} />
          </div>
        </div>
      )}
      {trained && lifts.length > 0 && (
        <details className="fold ls-plan">
          <summary>
            <h4>The plan as it was written</h4>
            <Caret className="fold-caret" size={16} />
          </summary>
          <PlanBody view={view} />
        </details>
      )}
    </section>
  );
}

/** The marks' key, at the marks' own size. The tiles share its colours and carry their names. */
function Legend({ goals, planned }: { goals: boolean; planned: boolean }) {
  const keys: [Look, string][] = [
    ["lifted", "Lifted"],
    ["rode", "Ride or daily routine"],
    ["other", "Something else"],
    ["missed", "Missed"],
    ["rest", "Rest or optional"],
  ];
  return (
    <ul className="legend ls-legend">
      {keys.map(([look, word]) => (
        <li key={look}>
          <i className="ls-mark" data-look={look} />
          {word}
        </li>
      ))}
      {goals && (
        <li>
          <Star size={12} /> Goal closed
        </li>
      )}
      {planned && (
        <li>
          <span>
            <i className="ls-mark" data-look="to-lift" />
            <i className="ls-mark" data-look="to-ride" />
          </span>
          Still to come
        </li>
      )}
    </ul>
  );
}

export function LastStretchCalendar({
  weeks,
  today,
  goals,
}: {
  weeks: WeekView[];
  /** Local calendar date of the build. Stands in for "today". */
  today: string;
  /** The goals that closed, by the day they did. */
  goals: Record<string, string>;
}) {
  const all = weeks.flatMap((w) => w.days);
  // Today's opens by itself when it holds a session. A day off says all it has on its tile.
  const now = all.find((d) => d.plan.date === today);
  const { selected, select, close, onKeyDown } = useDrawer(now && now.lifts.length + now.logged.length > 0 ? today : "");
  const open = all.find((d) => d.plan.date === selected);
  const { done, due } = tally(all, today);
  const lifts = tally(
    all.filter((d) => d.plan.slot !== "rest" && GYM_SESSIONS.includes(d.plan.slot)),
    today,
  );

  const stretches: { phase: string; weeks: WeekView[] }[] = [];
  for (const w of weeks) {
    const run = stretches[stretches.length - 1];
    if (run && run.phase === w.phase) run.weeks.push(w);
    else stretches.push({ phase: w.phase, weeks: [w] });
  }

  return (
    <section className="card ls-cal" onKeyDown={onKeyDown}>
      <div className="panel-head">
        <h2>The calendar</h2>
        {due > 0 && (
          <span className="tnum">
            {done} of {due} planned sessions done, {lifts.done} of {lifts.due} lifting
          </span>
        )}
      </div>
      <Legend goals={Object.keys(goals).length > 0} planned={all.some((d) => d.status === "upcoming")} />

      {stretches.map((run, r) => {
        const days = run.weeks.flatMap((w) => w.days);
        const first = days[0].plan.date;
        const last = days[days.length - 1].plan.date;
        const count = tally(days, today);
        const pairs = days.some((d) => d.summary.some((l) => l.includes(" / ")));
        return (
          <details
            key={run.weeks[0].start}
            className="fold ls-phase"
            // The last one stays open once the plan is over.
            open={last >= today}
          >
            <summary>
              <span className="ls-phase-name">
                <strong>
                  {PHASES[run.phase]?.label ?? "Outside the plan"}
                  {stretches.findIndex((x) => x.phase === run.phase) < r && ", continued"}
                </strong>
                <span className="tnum">{dateRange(first, last)}</span>
              </span>
              <span className="ls-marks" aria-hidden="true">
                {run.weeks.map((w) => (
                  <span key={w.start}>
                    {w.days.map((d) => (
                      <i key={d.plan.date} className="ls-mark" data-look={lookOf(d)}>
                        {goals[d.plan.date] && <Star size={10} />}
                      </i>
                    ))}
                  </span>
                ))}
              </span>
              {count.due > 0 && (
                <span className="ls-phase-count tnum">
                  {count.done} of {count.due}
                  <span> done</span>
                  {count.other > 0 && `, ${count.other} other`}
                </span>
              )}
              <Caret className="fold-caret" size={16} />
            </summary>
            {PHASES[run.phase] && <p className="ls-phase-note">{typeset(PHASES[run.phase].blurb)}</p>}
            {pairs && (
              <p className="ls-phase-note ls-phase-key">
                Two weights on a tile: trap bar / squat on a lower day, top set / back-offs on an upper.
              </p>
            )}
            <div className="ls-week ls-weekdays" aria-hidden="true">
              {WEEKDAYS.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            {run.weeks.map((w) => {
              const col = w.days.findIndex((d) => d.plan.date === selected);
              return (
                <div key={w.start}>
                  <div className="ls-week">
                    {w.days.map((d) => (
                      <Tile
                        key={d.plan.date}
                        view={d}
                        today={today}
                        selected={d.plan.date === selected}
                        goal={goals[d.plan.date]}
                        onSelect={select}
                      />
                    ))}
                  </div>
                  {/* The day opens under the week that was tapped, where the eye
                      already is, and points up at its tile. */}
                  {col >= 0 && open && (
                    <div className="ls-under" data-drawer style={{ "--col": col } as React.CSSProperties}>
                      <Detail view={open} today={today} goal={goals[open.plan.date]} onClose={close} />
                    </div>
                  )}
                </div>
              );
            })}
          </details>
        );
      })}
    </section>
  );
}
