"use client";

import { useEffect, useState } from "react";
import {
  BLOCK_END,
  BLOCK_PHASES,
  BLOCK_START,
  DELOAD_NOTE,
  cellWord,
  leadSlot,
  pieceById,
  slotMinutes,
  type Slot,
} from "@/data/nextBlock";
import { dateRange, formatFullDay, typeset } from "@/lib/labels";
import { FATIGUE_LABELS } from "@/lib/trainingTypes";
import { useDrawer } from "@/lib/useDrawer";
import type { BlockDayView, BlockPhaseView, BlockStatus } from "@/lib/nextBlockCalendar";
import { Caret, Check, Cross, Star } from "./Marks";
import { Part, PartLinks, hueOf, type HeavyExtras, type LatestMap } from "./NextBlockSession";

/**
 * The next block's calendar, asked for on December 15, 2026: "a calendar
 * thingy like we have for the Last Stretch". Every value is a prop computed
 * on the build machine, and the only state is which day and which blocks are
 * open. Nothing here reads the clock, and nothing writes anywhere: a filled
 * day is what the log says, not what was tapped.
 *
 * The grammar is `/last-stretch`'s in this page's three colours: a tinted day
 * is planned, a solid one has a session in the log, and one that passed with
 * nothing logged loses its tint. Status is never colour alone; each has a
 * glyph, and the open day says it in words. A day off has no tile at all. The
 * star is the two tries at dunk height, and a dot marks the other key dates.
 *
 * A phase is a `<details>`, so a block folds away without JavaScript and the
 * snapshot keeps it. The one under way and the one after it start open. The
 * rest start folded since December 22, 2026, when the scoreboard's chart took
 * over the half-year at a glance; a folded one says in a line what changes.
 *
 * A day opens as a drawer under its week, on every screen, since the same day:
 * the panel that used to sit beside the calendar was too narrow for a session
 * and had to scroll inside itself. The drawer wears its tile's colour, and its
 * head, with the date and the way out, stays in view while the day scrolls.
 * Today's is open once the block is under way, and before that none is.
 */

const STATUS: Record<BlockStatus, string> = {
  done: "Logged",
  open: "Nothing logged",
  rest: "Off",
  upcoming: "Planned",
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const short = (key: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  new Date(`${key}T12:00:00`).toLocaleDateString("en-US", opts);

function slotName(slot: Slot): string {
  const p = pieceById(slot.id);
  const name = slot.minutes !== undefined ? `${p.name}, ${slot.minutes} min` : p.name;
  // The run rides inside Zone 2; the intervals' dose is the session.
  if (slot.id === "I" && slot.dose) return `${name}, ${slot.dose}`;
  return slot.run !== undefined ? `${name} with a ${slot.run} minute run` : name;
}

/** "4 × 3" with hair spaces: a phone's tile is 48px wide. */
const tight = (t: string) => t.replace(/ × /g, "\u200a×\u200a").replace(/ min$/, "");

/**
 * A tile's two lines: the session that names the day, and what goes with it,
 * the figure that changes from week to week first. `brief` is the phone's,
 * which has room for that figure alone.
 */
function tileWords(day: BlockDayView): { big: string; sub?: string; brief?: string } {
  const lead = leadSlot(day.slots, day.lead);
  if (!lead) return { big: "" };
  const piece = pieceById(lead.id);
  const big = day.tile?.big ?? piece.tile.big;
  if (day.tile) return { big, sub: day.tile.sub, brief: day.tile.brief ?? day.tile.sub };
  const rest = day.slots
    .filter((s) => s !== lead && s.id !== "I")
    // Zone 2 rides second only at the house in BC, where it is the bike.
    .map((s) => (s.minutes !== undefined ? `ride ${s.minutes}` : cellWord(s.id)));
  if (lead.id === "Z") {
    const run = lead.run !== undefined ? `run ${lead.run}` : undefined;
    return {
      big,
      sub: [`${lead.minutes} min`, ...(run ? [run] : rest)].join(", "),
      brief: run ?? `${lead.minutes} min`,
    };
  }
  const intervals = day.slots.find((s) => s.id === "I")?.dose;
  if (intervals) {
    const bike = `bike ${tight(intervals)}`;
    return { big, sub: [...rest, bike].join(", "), brief: bike };
  }
  if (rest.length > 0) return { big, sub: rest.join(", "), brief: rest[0] };
  return { big, sub: piece.tile.sub, brief: piece.tile.sub };
}

function Tile({
  day,
  today,
  selected,
  month,
  onSelect,
}: {
  day: BlockDayView;
  today: string;
  selected: boolean;
  /** The month prints on the first Monday in it and on the 1st. A phone skips it on a block's first day, whose heading has just said it. */
  month: "always" | "wide" | undefined;
  onSelect: (date: string, tile: HTMLElement) => void;
}) {
  const words = tileWords(day);
  const isToday = day.date === today;
  return (
    <button
      type="button"
      onClick={(e) => onSelect(day.date, e.currentTarget)}
      aria-expanded={selected}
      aria-label={`${formatFullDay(day.date)}: ${day.slots.length > 0 ? day.slots.map(slotName).join(", ") : "off"}. ${STATUS[day.status]}.${day.milestone ? ` ${day.milestone}.` : ""}`}
      className="nb-tile"
      data-hue={hueOf(day.slots, day.lead)}
      data-status={day.status}
      data-today={isToday || undefined}
    >
      <span className="nb-tile-top">
        <span className="nb-tile-date tnum">
          {isToday ? (
            "Today"
          ) : (
            <>
              {month && <span className={month === "wide" ? "nb-wide" : undefined}>{short(day.date, { month: "short" })} </span>}
              {Number(day.date.slice(8, 10))}
            </>
          )}
        </span>
        <span className="nb-tile-marks">
          {day.star ? <Star size={15} /> : day.milestone && <i className="nb-dot" />}
          {day.status === "done" && <Check size={12} />}
        </span>
      </span>
      {words.big && (
        <span className="nb-tile-words">
          <span className="nb-tile-name">{words.big}</span>
          {words.sub && <span className="nb-tile-sub nb-wide">{words.sub}</span>}
          {words.brief && <span className="nb-tile-sub nb-narrow">{words.brief}</span>}
        </span>
      )}
    </button>
  );
}

function Logged({ day }: { day: BlockDayView }) {
  return (
    <div className="nb-log">
      <h4>What happened</h4>
      <div className="nb-log-days" data-lone={day.logged.length === 1 || undefined}>
        {day.logged.map((l, i) => {
          const facts = [
            l.durationMin !== undefined && `${Math.round(l.durationMin)} min`,
            l.fatigue !== undefined && (FATIGUE_LABELS[l.fatigue] ?? `fatigue ${l.fatigue}`).toLowerCase(),
          ].filter(Boolean);
          return (
            <section key={`${l.label}-${i}`}>
              <h5>
                {l.label}
                {facts.length > 0 && <span className="tnum">{facts.join(", ")}</span>}
              </h5>
              {l.lifts.length > 0 && (
                <ul className="tnum">
                  {l.lifts.map((x, j) => (
                    <li key={`${x.exercise}-${j}`}>
                      <span>{x.exercise}</span>
                      <b>{x.sets}</b>
                    </li>
                  ))}
                </ul>
              )}
              {l.flags.length > 0 && <p>Flagged: {l.flags.join(", ").replace(/-/g, " ")}.</p>}
              {l.note && <p>{typeset(l.note)}</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** What the head of an open day says beside the date. */
function dayStatus(day: BlockDayView, isToday: boolean): string {
  const now = isToday ? " today" : "";
  if (day.status === "done") return `Logged${now}`;
  if (day.status === "open") return STATUS.open;
  if (day.slots.length === 0) return `Off${now}`;
  const minutes = `${day.slots.reduce((n, s) => n + slotMinutes(s), 0)} min`;
  return isToday ? `Today, ${minutes}` : minutes;
}

function Detail({
  day,
  next,
  latest,
  heavy,
  today,
  onClose,
}: {
  day: BlockDayView;
  /** The next day with a session, for a day off to name. */
  next?: BlockDayView;
  latest: LatestMap;
  heavy: HeavyExtras;
  today: string;
  onClose: () => void;
}) {
  const empty = day.slots.length === 0 && day.logged.length === 0 && !day.milestone && !day.note;
  const over = day.date < today;
  const minutes = day.slots.reduce((n, s) => n + slotMinutes(s), 0);
  // The minutes are the plan's, so once the day is over they fold away with it.
  const links = <PartLinks slots={day.slots} prefix="day" />;
  const parts = day.slots.map((slot, i) => (
    <Part
      key={`${slot.id}-${i}`}
      id={`day-${slot.id}`}
      slot={slot}
      latest={latest}
      heavy={heavy}
      deload={day.deload}
      dated
    />
  ));
  return (
    <section
      className="nb-card"
      data-hue={hueOf(day.slots, day.lead)}
      data-status={day.status}
      aria-label={formatFullDay(day.date)}
    >
      <header className="nb-card-head">
        <h3>
          <span className="nb-narrow">{short(day.date, { weekday: "short", month: "short", day: "numeric" }).replace(",", "")}</span>
          <span className="nb-wide">{short(day.date, { weekday: "long", month: "long", day: "numeric" })}</span>
        </h3>
        <p>
          {day.status === "done" && <Check size={15} />}
          {dayStatus(day, day.date === today)}
        </p>
        <button type="button" className="nb-close" onClick={onClose} aria-label="Close the day">
          <Cross size={18} />
        </button>
      </header>

      <div className="nb-card-body">
        {!over && links}
        {(day.milestone || day.note || (day.deload && day.slots.length > 0)) && (
          <div className="nb-card-notes">
            {day.milestone && (
              <p className="nb-card-star">
                {day.star ? <Star size={18} /> : <i className="nb-dot" />}
                <strong>{day.milestone}.</strong>
              </p>
            )}
            {day.deload && day.slots.length > 0 && <p>{typeset(DELOAD_NOTE)}</p>}
            {day.note && <p>{typeset(day.note)}</p>}
          </div>
        )}
        {empty && (
          <p className="nb-card-notes">
            Nothing planned.
            {next &&
              !over &&
              ` Next is ${next.slots.map(slotName).join(", then ")}, on ${short(next.date, { weekday: "long", month: "long", day: "numeric" })}.`}
          </p>
        )}
        {day.logged.length > 0 && <Logged day={day} />}
        {over && parts.length > 0 ? (
          <details className="nb-planned">
            <summary>
              What was planned, {minutes} min
              <Caret className="nb-caret" size={16} />
            </summary>
            {links}
            {parts}
          </details>
        ) : (
          parts
        )}
      </div>
    </section>
  );
}

/** Three colours, the star and the dot. Once a day can be logged, the line under it says what pale and solid mean. */
function Legend({ inside }: { inside: boolean }) {
  return (
    <div className="nb-key">
      <ul className="nb-legend">
        <li>
          <i data-hue="heavy" /> Heavy
        </li>
        <li>
          <i data-hue="gym" /> Chest and jumps
        </li>
        <li>
          <i data-hue="cardio" /> Cardio
        </li>
        <li>
          <Star size={15} /> Dunk height
        </li>
        <li>
          <b className="nb-dot" /> Key date
        </li>
      </ul>
      {inside && (
        <p>
          Pale is planned, solid with a tick is logged, and an outline is a day that passed with nothing in the log.
        </p>
      )}
    </div>
  );
}

export function NextBlockCalendar({
  phases,
  latest,
  heavy,
  today,
}: {
  phases: BlockPhaseView[];
  latest: LatestMap;
  /** The trap bar's plates and best set, for the heavy day. */
  heavy: HeavyExtras;
  /** Local calendar date of the build. Stands in for "today". */
  today: string;
}) {
  const all = phases.flatMap((p) => p.weeks.flatMap((w) => w.days));
  const inside = today >= BLOCK_START && today <= BLOCK_END;
  const found = phases.findIndex((p) => p.weeks.some((w) => w.days.some((d) => d.date === today)));
  // The block today is in, the first one before it all starts, the last one after.
  const at = found >= 0 ? found : today > BLOCK_END ? phases.length - 1 : 0;
  // Today's drawer starts open when there is something in it.
  const now = all.find((d) => d.date === today);
  const { selected, select, close, onKeyDown } = useDrawer(inside && now && now.slots.length + now.logged.length > 0 ? today : "");
  const [open, setOpen] = useState<string[]>([phases[at].id]);
  const day = all.find((d) => d.date === selected);

  const everything = open.length === phases.length;

  const toggle = (id: string, on: boolean) =>
    setOpen((ids) => (on === ids.includes(id) ? ids : on ? [...ids, id] : ids.filter((x) => x !== id)));

  // The scoreboard links to a block, or to today, by its id. The browser scrolls; this opens the block.
  useEffect(() => {
    const go = () => {
      const id = window.location.hash.slice(1);
      const phase = id === "today" ? phases[at] : phases.find((p) => p.id === id);
      if (phase) toggle(phase.id, true);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [phases, at]);

  return (
    <div className="nb-cal" onKeyDown={onKeyDown}>
      <Legend inside={inside} />

      {phases.map((p) => {
        const phase = BLOCK_PHASES.find((x) => x.id === p.id)!;
        const count = p.due > 0 && `${p.done} of ${p.due} day${p.due === 1 ? "" : "s"} logged`;
        return (
          <details
            key={p.id}
            id={p.id}
            className="nb-phase"
            data-deload={phase.deload || undefined}
            open={open.includes(p.id)}
            onToggle={(e) => toggle(p.id, e.currentTarget.open)}
          >
            <summary>
              <span className="nb-phase-head">
                <span className="nb-phase-name">{phase.label}</span>
                <span className="nb-phase-dates">
                  {dateRange(phase.start, phase.end)}
                  {count && <span className="nb-phase-count">, {count}</span>}
                </span>
              </span>
              {/* Folded, a block to come says what changes and one that has begun how it went. */}
              <span className="nb-phase-gist tnum">{count || phase.gist}</span>
              <span className="nb-phase-note">{typeset(phase.blurb)}</span>
              <Caret className="nb-caret" size={18} />
            </summary>
            <div className="nb-weeks">
              <div className="nb-week nb-weekdays" aria-hidden="true">
                {WEEKDAYS.map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>
              {p.weeks.map((w, wi) => {
                const col = w.days.findIndex((d) => d.date === selected);
                return (
                  <div key={w.start}>
                    <div className="nb-week" id={w.days.some((d) => d.date === today) ? "today" : undefined}>
                      {w.days.map((d, i) => (
                        <Tile
                          key={d.date}
                          day={d}
                          today={today}
                          selected={d.date === selected}
                          month={
                            d.date.endsWith("-01") || (i === 0 && wi > 0 && d.date.slice(8) <= "07")
                              ? "always"
                              : i === 0 && wi === 0
                                ? "wide"
                                : undefined
                          }
                          onSelect={select}
                        />
                      ))}
                    </div>
                    {/* The day opens under the week that was tapped, where the
                        eye already is, and points up at its tile. */}
                    {col >= 0 && day && (
                      <div className="nb-under" data-drawer style={{ "--col": col } as React.CSSProperties}>
                        <Detail
                          day={day}
                          next={all.find((d) => d.date > day.date && d.slots.length > 0)}
                          latest={latest}
                          heavy={heavy}
                          today={today}
                          onClose={close}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}

      <div className="nb-after">
        <button type="button" className="nb-all" onClick={() => setOpen(everything ? [] : phases.map((p) => p.id))}>
          {everything ? "Fold every block" : "Open every block"}
        </button>
      </div>
    </div>
  );
}
