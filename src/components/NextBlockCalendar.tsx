"use client";

import { useState } from "react";
import {
  BLOCK_END,
  BLOCK_PHASES,
  BLOCK_START,
  DELOAD_NOTE,
  leadSlot,
  pieceById,
  type PieceKind,
  type Slot,
} from "@/data/nextBlock";
import { formatFullDay } from "@/lib/labels";
import type { BlockDayView, BlockPhaseView, BlockStatus } from "@/lib/nextBlockCalendar";
import { SessionItems, type LatestMap } from "./NextBlockSession";

/**
 * The next block's calendar, asked for on December 15, 2026: "a calendar
 * thingy like we have for the Last Stretch". Every value is a prop computed
 * on the build machine, and the only state is which day is open. Nothing here
 * reads the clock, and nothing writes anywhere: a filled day is what the log
 * says, not what was tapped.
 *
 * The grammar is `/last-stretch`'s in this page's three colours: an outlined
 * cell is planned, a filled one has a session in the log, and a faded one
 * passed with nothing logged. Status is never colour alone; each has a glyph,
 * and the open day says it in words.
 *
 * A phase is a `<details>`, so a block folds away without JavaScript and the
 * snapshot keeps it. Before the block starts every phase is open, for the
 * half-year at a glance; once it is under way only the phase that holds today
 * is, so today's week sits near the top of the page.
 */

const STATUS: Record<BlockStatus, { glyph: string; word: string }> = {
  done: { glyph: "✓", word: "Logged" },
  open: { glyph: "–", word: "Nothing logged" },
  rest: { glyph: "", word: "Off" },
  upcoming: { glyph: "", word: "Upcoming" },
};

const CELL: Record<PieceKind, string> = {
  heavy: "arena-cal-heavy",
  bench: "arena-cal-gym",
  jump: "arena-cal-gym",
  cardio: "arena-cal-cardio",
  joint: "arena-cal-cardio",
};

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

const short = (key: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${key}T12:00:00`).toLocaleDateString("en-US", opts);

function slotName(slot: Slot): string {
  const p = pieceById(slot.id);
  const name = slot.minutes !== undefined ? `${p.name} ${slot.minutes} min` : p.name;
  // The run-walk rides inside Sunday's Zone 2; the intervals' dose is the session.
  return slot.dose === undefined ? name : slot.id === "Z" ? `${name}, with the run` : `${name} ${slot.dose}`;
}

function Cell({
  day,
  today,
  selected,
  labelMonth,
  onSelect,
}: {
  day: BlockDayView;
  today: string;
  selected: boolean;
  /** Mondays and the first of a month carry the month: "Jan 4". */
  labelMonth: boolean;
  onSelect: (date: string) => void;
}) {
  const lead = leadSlot(day.slots, day.lead);
  const piece = lead ? pieceById(lead.id) : undefined;
  const s = STATUS[day.status];
  const extras = day.slots.filter((x) => x !== lead);
  const sub = lead?.minutes !== undefined ? `${lead.minutes} min` : piece?.tile.sub;
  const label = labelMonth
    ? short(day.date, { month: "short", day: "numeric" })
    : String(Number(day.date.slice(8, 10)));

  return (
    <button
      type="button"
      onClick={() => onSelect(day.date)}
      aria-pressed={selected}
      aria-label={`${formatFullDay(day.date)}: ${day.slots.length > 0 ? day.slots.map(slotName).join(", ") : "off"}. ${s.word}.`}
      data-status={day.status}
      className={`arena-cal ${piece ? CELL[piece.kind] : "arena-cal-rest"} relative flex min-h-[4.75rem] w-full flex-col items-stretch px-0.5 pb-1 pt-0.5 text-left sm:min-h-[5.5rem] sm:px-1.5`}
    >
      {/* A phone cell is about 46px wide: the glyphs drop under "Jan 18" there instead of clipping it. */}
      <span className="flex flex-wrap items-baseline justify-between text-[10px] leading-tight">
        <span className={`tnum ${day.date === today ? "font-bold underline underline-offset-2" : "opacity-80"}`}>
          {label}
        </span>
        <span aria-hidden className="ml-auto font-bold">
          {s.glyph}
          {day.milestone && <span title={day.milestone}> ★</span>}
        </span>
      </span>
      <span className="mt-auto truncate text-[10px] font-bold leading-tight sm:text-xs">
        {piece ? piece.tile.big : "Off"}
      </span>
      {sub && <span className="truncate text-[9px] leading-tight opacity-90 sm:text-[10px]">{sub}</span>}
      {lead?.tag && <span className="truncate text-[9px] leading-tight opacity-90 sm:text-[10px]">{lead.tag}</span>}
      {extras.length > 0 && (
        <span className="truncate text-[9px] leading-tight opacity-90 sm:hidden">+{extras.length}</span>
      )}
      {/* A dated step, the intervals' length, gets its own line: a cell is too narrow to carry it beside the name. */}
      {extras
        .filter((x) => x.tag)
        .map((x) => (
          <span key={`tag-${x.id}`} className="truncate text-[9px] leading-tight opacity-90 sm:hidden">
            {x.tag}
          </span>
        ))}
      <span className="hidden sm:block">
        {extras.map((x, i) => (
          <span key={`${x.id}-${i}`} className="block truncate text-[10px] leading-tight opacity-90">
            + {x.minutes !== undefined ? `Zone 2 ${x.minutes}` : (pieceById(x.id).cell ?? pieceById(x.id).short.toLowerCase())}
            {x.tag && <span className="block truncate pl-2">{x.tag}</span>}
          </span>
        ))}
      </span>
    </button>
  );
}

function Detail({ day, latest, today }: { day: BlockDayView; latest: LatestMap; today: string }) {
  const phase = BLOCK_PHASES.find((p) => p.id === day.phase);
  const s = STATUS[day.status];
  return (
    <section className="arena-panel overflow-hidden">
      <header className="space-y-1.5 border-b px-4 py-3.5">
        <p className="arena-eyebrow text-[color:var(--arena-orange-text)]">
          {phase?.label}
          {day.date === today && " · today"}
        </p>
        <h3 className="arena-display text-2xl">{formatFullDay(day.date)}</h3>
        <p className="text-[15px] font-semibold leading-snug">
          {day.slots.length > 0 ? day.slots.map(slotName).join(" · ") : "Off"}
          <span className="ml-2 text-xs font-bold text-[color:var(--arena-panel-ink-2)]">
            {s.glyph && <span aria-hidden>{s.glyph} </span>}
            {s.word}
          </span>
        </p>
        {day.milestone && <p className="text-sm font-semibold">★ {day.milestone}</p>}
        {day.deload && day.slots.length > 0 && (
          <p className="text-sm font-semibold text-[color:var(--arena-orange-text)]">{DELOAD_NOTE}</p>
        )}
        {day.note && <p className="text-sm leading-snug text-[color:var(--arena-panel-ink-2)]">{day.note}</p>}
      </header>

      {day.slots.map((slot, i) => {
        const piece = pieceById(slot.id);
        return (
          <div key={`${slot.id}-${i}`} className="border-b px-4 py-3 last:border-b-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h4 className="arena-display text-xl">{piece.name}</h4>
              <span className="arena-eyebrow text-[color:var(--arena-panel-ink-2)]">
                {slot.minutes !== undefined ? `${slot.minutes} min` : piece.time}
              </span>
            </div>
            {slot.challenge && (
              <div
                className="mt-2 mb-2 border-l-4 pl-3 text-sm leading-snug"
                style={{ borderLeftColor: "var(--arena-orange-text)" }}
              >
                <p className="arena-eyebrow text-[color:var(--arena-orange-text)]">Pace challenge</p>
                {slot.challenge.map((line) => (
                  <p key={line} className="mt-0.5">
                    {line}
                  </p>
                ))}
              </div>
            )}
            <SessionItems piece={piece} latest={latest} dose={slot.dose} />
          </div>
        );
      })}

      {day.logged.length > 0 && (
        <div className="border-t px-4 py-3">
          <h4 className="arena-eyebrow text-[color:var(--arena-panel-ink-2)]">What happened</h4>
          {day.logged.map((l, i) => (
            <div key={`${l.label}-${i}`} className="mt-1.5">
              <p className="text-sm font-semibold">
                {l.label}
                {l.fatigue !== undefined && (
                  <span className="font-normal text-[color:var(--arena-panel-ink-2)]"> · fatigue {l.fatigue}/5</span>
                )}
                {l.flags.length > 0 && (
                  <span className="font-normal text-[color:var(--arena-panel-ink-2)]"> · {l.flags.join(", ")}</span>
                )}
              </p>
              {l.lifts.length > 0 && (
                <ul className="mt-1 divide-y">
                  {l.lifts.map((x, j) => (
                    <li key={`${x.exercise}-${j}`} className="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5 text-sm">
                      <span>{x.exercise}</span>
                      <span className="tnum">{x.sets}</span>
                    </li>
                  ))}
                </ul>
              )}
              {l.note && <p className="mt-1 text-xs leading-snug text-[color:var(--arena-panel-ink-2)]">{l.note}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function NextBlockCalendar({
  phases,
  latest,
  today,
}: {
  phases: BlockPhaseView[];
  latest: LatestMap;
  /** Local calendar date of the build. Stands in for "today". */
  today: string;
}) {
  const all = phases.flatMap((p) => p.weeks.flatMap((w) => w.days));
  const initial =
    all.find((d) => d.date === today)?.date ??
    all.find((d) => d.date > today)?.date ??
    all[all.length - 1]?.date ??
    "";
  const [selected, setSelected] = useState(initial);
  const open = all.find((d) => d.date === selected);
  const outside = today < BLOCK_START || today > BLOCK_END;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div className="space-y-3">
        <div className="grid grid-cols-7 gap-0.5 sm:gap-1.5">
          {WEEKDAYS.map((w, i) => (
            <span key={`${w}-${i}`} className="arena-eyebrow text-center text-[color:var(--arena-ink-2)]">
              {w}
            </span>
          ))}
        </div>

        {phases.map((p) => {
          const phase = BLOCK_PHASES.find((x) => x.id === p.id)!;
          const dates = `${short(phase.start, { month: "short", day: "numeric" })} – ${short(phase.end, { month: "short", day: "numeric" })}`;
          return (
            <details
              key={p.id}
              className="arena-details arena-cal-phase"
              open={outside || (phase.start <= today && today <= phase.end)}
            >
              <summary className="flex items-baseline justify-between gap-3 py-1.5">
                <span className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="arena-display text-xl">{phase.label}</span>
                  <span className="arena-eyebrow text-[color:var(--arena-ink-2)]">
                    {dates}
                    {p.due > 0 && ` · ${p.done} of ${p.due} days logged`}
                  </span>
                </span>
                <span aria-hidden className="arena-caret text-xl transition-transform">
                  ›
                </span>
              </summary>
              <p className="pb-2 text-[13px] font-medium leading-snug text-[color:var(--arena-ink-2)]">{phase.blurb}</p>
              <div className="space-y-0.5 sm:space-y-1.5">
                {p.weeks.map((w) => {
                  const holdsOpen = w.days.some((d) => d.date === selected);
                  return (
                    <div key={w.start}>
                      <div className="grid grid-cols-7 gap-0.5 sm:gap-1.5">
                        {w.days.map((d, i) => (
                          <Cell
                            key={d.date}
                            day={d}
                            today={today}
                            selected={d.date === selected}
                            labelMonth={i === 0 || d.date.endsWith("-01")}
                            onSelect={setSelected}
                          />
                        ))}
                      </div>
                      {/* On a phone the day opens under the week that was tapped,
                          where the eye already is. Wide screens use the side panel. */}
                      {holdsOpen && open && (
                        <div className="mb-3 mt-2 lg:hidden">
                          <Detail day={open} latest={latest} today={today} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>

      <div className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-xl lg:pb-2">
        {open && <Detail day={open} latest={latest} today={today} />}
      </div>
    </div>
  );
}
