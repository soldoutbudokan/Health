"use client";

import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Goals, LogEntry, MealSlot } from "@/lib/types";
import {
  addDays,
  goalsOn,
  parseDateKey,
  round,
  targetStatus,
  type HitRate,
  type TargetStatus,
} from "@/lib/nutrition";
import {
  breakAt,
  dayTotals,
  metTargets,
  mondayOf,
  weekTotals,
  type DayTotals,
  type WeekTotals,
} from "@/lib/foodDays";
import { dateRange, formatDay, formatFullDay, monthDay } from "@/lib/labels";
import { Caret } from "@/components/Marks";
import type { TrendBreak } from "@/components/TrendChart";

/**
 * Every day since the log began, a row a week, each coloured by which targets
 * it met. Asked for on October 20, 2026. It was a small calendar a month until
 * December 22, 2026: on a phone the days came out 14 px wide and a week that
 * crossed two months was split between them.
 *
 * Two yes/no readings make four states, so it wears the status scale rather
 * than a ramp: green for both, yellow for protein alone (calories went over),
 * orange for calories alone (protein came up short), red for neither. The two
 * marks in the foot of a cell say the same without the colour, calories then
 * protein, solid where the target was met. A diet-break day follows the same
 * rule, paler, because the tiles leave it out. A day nobody logged is a dashed
 * outline, missing data rather than a miss, and the build day stays unfilled
 * until it's over, as it does in the tiles.
 *
 * Each week ends in its two averages, calories then protein, underlined green
 * where they met the target and red where they missed. Asked for on November 9,
 * 2026. The average is the tile's: logged days outside the breaks, divided by
 * those days, never by seven. A week of only break days averages those.
 *
 * Standing, like the charts: the weeks don't move with the selected day. It is
 * outlined, and any day since the log began can be picked. A day in the folded
 * weeks is named on the fold, which stays as it was left. The line under the
 * heading reads the day, since on a phone the rings are a screen away, and a
 * mouse or the keyboard also gets a card with the day's meters and its meals.
 */

const STATUS: Record<TargetStatus, { color: string; label: string; detail: string }> = {
  both: { color: "var(--status-good)", label: "Both met", detail: "Both targets met" },
  protein: { color: "var(--status-warning)", label: "Protein only", detail: "Protein met, calories over" },
  calories: { color: "var(--status-serious)", label: "Calories only", detail: "Calories met, protein short" },
  neither: { color: "var(--status-critical)", label: "Neither", detail: "Calories over, protein short" },
};

const SLOTS: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** The hover card's width, so it can be kept inside the panel. */
const CARD_W = 256;

/** Weeks that stand open. The ones before them fold, so a phone's meals don't start lower every week. */
const OPEN_WEEKS = 8;

const kcal = (n: number) => round(n).toLocaleString("en-US");
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

interface Props {
  entries: LogEntry[];
  goals: Goals;
  /** Build day: unfinished, so never scored. Nothing after it is drawn. */
  builtOn: string;
  /** The diet breaks, paler rather than left out. */
  breaks: TrendBreak[];
  /** Days and weeks on target, without the breaks and with them. */
  hits: Record<"home" | "all", { days: HitRate; weeks: HitRate }>;
  selected: string;
  onSelect: (date: string) => void;
}

interface Spot {
  /** A day, or a week's Monday when `week` is set. */
  date: string;
  week: boolean;
}

export function TargetCalendar({ entries, goals, builtOn, breaks, hits, selected, onSelect }: Props) {
  const section = useRef<HTMLElement>(null);
  /** What the line under the heading reads, while it isn't the selected day. */
  const [spot, setSpot] = useState<Spot | null>(null);
  /** Where the card goes. Never set by a finger. */
  const [card, setCard] = useState<{ x: number; top: number; bottom: number; width: number } | null>(null);
  /** The day the arrow keys are on. */
  const [cursor, setCursor] = useState<string | null>(null);
  const [unfolded, setUnfolded] = useState(false);

  const totals = useMemo(() => dayTotals(entries), [entries]);
  const weeks = useMemo(() => weekTotals(totals, goals, breaks, builtOn), [totals, goals, breaks, builtOn]);
  const first = useMemo(() => [...totals.keys()].sort()[0] ?? builtOn, [totals, builtOn]);

  const mondays: string[] = [];
  for (let m = mondayOf(first); m <= builtOn; m = addDays(m, 7)) mondays.push(m);
  const openFrom = mondays[Math.max(0, mondays.length - OPEN_WEEKS)];

  if (entries.length === 0) return null;

  const show = (next: Spot, el: HTMLElement) => {
    const box = section.current?.getBoundingClientRect();
    if (!box) return;
    const r = el.getBoundingClientRect();
    setSpot(next);
    setCard({
      x: r.left + r.width / 2 - box.left,
      top: r.top - box.top,
      bottom: r.bottom - box.top,
      width: box.width,
    });
  };
  const hide = () => {
    setSpot(null);
    setCard(null);
  };
  const hover = (next: Spot) => ({
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") show(next, e.currentTarget);
    },
  });

  /** One tab stop for the whole grid, and the arrow keys from there. */
  const keys = (e: KeyboardEvent, date: string) => {
    const col = (parseDateKey(date).getDay() + 6) % 7;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -col, End: 6 - col, PageUp: -28, PageDown: 28 }[
      e.key
    ];
    if (by === undefined) return;
    e.preventDefault();
    const moved = addDays(date, by);
    const to = moved < first ? first : moved > builtOn ? builtOn : moved;
    if (to < openFrom) setUnfolded(true);
    setCursor(to);
    // After the fold has opened, if it had to.
    requestAnimationFrame(() =>
      section.current?.querySelector<HTMLElement>(`[data-date="${to}"]`)?.focus({ preventScroll: false }),
    );
  };
  const wanted = cursor ?? selected;
  const stop = wanted >= first && wanted <= builtOn && (unfolded || wanted >= openFrom) ? wanted : builtOn;

  const cell = (date: string, topRow: boolean) => {
    const day = Number(date.slice(8));
    const monday = mondayOf(date) === date;
    // The line between two months steps through the grid.
    const line = { "data-top": !topRow && day <= 7 ? "" : undefined, "data-left": day === 1 && !monday ? "" : undefined };

    if (date < first || date > builtOn) {
      return (
        <span key={date} className="cal-cell tnum" data-state="out" {...line}>
          {day}
        </span>
      );
    }

    const t = totals.get(date);
    const away = breakAt(breaks, date);
    const goal = goalsOn(goals, date);
    const status = t && date < builtOn ? targetStatus(t, goal) : undefined;
    const met = t && metTargets(t, goal);

    return (
      <button
        key={date}
        type="button"
        data-date={date}
        data-state={status ?? (t ? "open" : "blank")}
        data-away={away ? "" : undefined}
        aria-pressed={date === selected}
        tabIndex={date === stop ? 0 : -1}
        aria-label={[
          formatFullDay(date),
          t ? `${kcal(t.calories)} kcal, ${round(t.protein)} g protein` : "nothing logged",
          status ? STATUS[status].detail.toLowerCase() : t && "in progress",
          away?.label,
        ]
          .filter(Boolean)
          .join(", ")}
        className="cal-cell tnum"
        onClick={() => {
          setCursor(null);
          onSelect(date);
        }}
        onKeyDown={(e) => keys(e, date)}
        onFocus={(e) => {
          setCursor(date);
          if (e.currentTarget.matches(":focus-visible")) show({ date, week: false }, e.currentTarget);
        }}
        onBlur={hide}
        {...hover({ date, week: false })}
        {...line}
      >
        {day}
        {met && (
          <span aria-hidden="true">
            <i data-met={met.calories ? "" : undefined} />
            <i data-met={met.protein ? "" : undefined} />
          </span>
        )}
      </button>
    );
  };

  const average = (monday: string) => {
    const w = weeks.get(monday);
    const done = addDays(monday, 6) < builtOn;
    const met = w && done ? metTargets(w, w.goals) : undefined;
    const one = (which: "calories" | "protein") => {
      const says = w ? (which === "calories" ? kcal(w.calories) : `${round(w.protein)}`) : "";
      return (
        <span data-met={met ? (met[which] ? "yes" : "no") : undefined}>
          {says}
          {met && (
            <span className="sr-only">{met[which] ? " met" : which === "calories" ? " over" : " short"}</span>
          )}
        </span>
      );
    };
    return (
      <div
        key={`week-${monday}`}
        className="cal-week tnum"
        data-away={w?.breakOnly ? "" : undefined}
        data-open={done ? undefined : ""}
        // A tap reads the week in the line above; the card needs a mouse.
        onClick={() => setSpot({ date: monday, week: true })}
        {...hover({ date: monday, week: true })}
      >
        {one("calories")}
        {one("protein")}
      </div>
    );
  };

  const grid = (shown: string[], standing = false) => (
    <div className={standing ? "cal-grid cal-weeks" : "cal-grid"}>
      {shown.flatMap((monday, i) => {
        const days = Array.from({ length: 7 }, (_, k) => addDays(monday, k));
        // Named on the row its first falls in, and on the top row whatever that holds.
        const named = days.find((d) => d.endsWith("-01")) ?? (i === 0 ? monday : undefined);
        return [
          <span key={`month-${monday}`} className="cal-month">
            {named && parseDateKey(named).toLocaleDateString("en-US", { month: "short" })}
          </span>,
          ...days.map((d) => cell(d, i === 0)),
          average(monday),
        ];
      })}
    </div>
  );

  const heads = (
    <div className="cal-grid cal-heads" aria-hidden="true">
      <span />
      {WEEKDAYS.map((w, i) => (
        <span key={i}>{w}</span>
      ))}
      <div className="cal-week">
        <span>kcal</span>
        <span>prot.</span>
      </div>
    </div>
  );

  const older = mondays.filter((m) => m < openFrom);
  const place: CSSProperties | undefined = card
    ? {
        width: CARD_W,
        left: Math.max(4, Math.min(card.x - CARD_W / 2, card.width - CARD_W - 4)),
        // Above the cell when there's room, which keeps the pointer off it.
        ...(card.top > 220 ? { top: card.top - 8, transform: "translateY(-100%)" } : { top: card.bottom + 8 }),
      }
    : undefined;
  const { home, all } = hits;

  return (
    <section ref={section} id="calendar" className="card cal" onMouseLeave={hide}>
      <h2>Calendar</h2>
      <Readout
        spot={spot ?? { date: selected, week: false }}
        totals={totals}
        weeks={weeks}
        goals={goals}
        breaks={breaks}
        builtOn={builtOn}
      />

      {older.length > 0 && (
        <details
          className="fold cal-older"
          open={unfolded}
          onToggle={(e) => setUnfolded(e.currentTarget.open)}
        >
          <summary>
            {plural(older.length, "earlier week")}
            <span>from {parseDateKey(first).toLocaleDateString("en-US", { month: "long", day: "numeric" })}</span>
            {selected < openFrom && !unfolded && (
              <b className="tnum" title="The selected day is in these weeks">
                {monthDay(selected)}
              </b>
            )}
            <Caret className="fold-caret" />
          </summary>
          {heads}
          {grid(older)}
        </details>
      )}
      {heads}
      {grid(mondays.filter((m) => m >= openFrom), true)}

      <ul className="cal-key">
        {(Object.keys(STATUS) as TargetStatus[]).map((s) => (
          <li key={s}>
            <span className="cal-cell" data-state={s} aria-hidden="true">
              <span>
                <i data-met={s === "both" || s === "calories" ? "" : undefined} />
                <i data-met={s === "both" || s === "protein" ? "" : undefined} />
              </span>
            </span>
            {STATUS[s].label}
          </li>
        ))}
        <li>
          <span className="cal-cell" data-state="both" data-away="" aria-hidden="true" />
          Away
        </li>
        <li>
          <span className="cal-cell" data-state="blank" aria-hidden="true" />
          Not logged
        </li>
      </ul>
      <p className="cal-foot tnum">
        On target at home: {home.days.hit} of {home.days.of} days and {home.weeks.hit} of {home.weeks.of} weeks.
        Counting trips: {all.days.hit} of {all.days.of} and {all.weeks.hit} of {all.weeks.of}.
      </p>

      {card && spot?.week && (
        <WeekCard monday={spot.date} w={weeks.get(spot.date)} done={addDays(spot.date, 6) < builtOn} style={place!} />
      )}
      {card && spot && !spot.week && (
        <DayCard
          date={spot.date}
          t={totals.get(spot.date)}
          goals={goalsOn(goals, spot.date)}
          builtOn={builtOn}
          brk={breakAt(breaks, spot.date)}
          style={place!}
        />
      )}
    </section>
  );
}

/** The day or the week being pointed at, or else the selected day, in two short lines. */
function Readout({
  spot,
  totals,
  weeks,
  goals,
  breaks,
  builtOn,
}: {
  spot: Spot;
  totals: Map<string, DayTotals>;
  weeks: Map<string, WeekTotals>;
  goals: Goals;
  breaks: TrendBreak[];
  builtOn: string;
}) {
  const t = spot.week ? weeks.get(spot.date) : totals.get(spot.date);
  const running = spot.week ? addDays(spot.date, 6) >= builtOn : spot.date >= builtOn;
  const goal = spot.week ? weeks.get(spot.date)?.goals : goalsOn(goals, spot.date);
  const away = spot.week ? undefined : breakAt(breaks, spot.date);

  return (
    <div className="cal-read tnum">
      <p>
        <b>{spot.week ? dateRange(spot.date, addDays(spot.date, 6)) : formatDay(spot.date, builtOn)}</b>
        {spot.week ? ", averaged" : away && `, ${away.label}`}
        {!spot.week && <a href="#day">See the day</a>}
      </p>
      <p>
        <span>{t ? `${kcal(t.calories)} kcal, ${round(t.protein)} g protein` : "Nothing logged"}</span>{" "}
        {t && goal && <span>{running ? "Still going" : STATUS[targetStatus(t, goal)].detail}</span>}
      </p>
    </div>
  );
}

function DayCard({
  date,
  t,
  goals,
  builtOn,
  brk,
  style,
}: {
  date: string;
  t: DayTotals | undefined;
  goals: Goals;
  builtOn: string;
  brk: TrendBreak | undefined;
  style: CSSProperties;
}) {
  const status = t && date !== builtOn ? STATUS[targetStatus(t, goals)] : undefined;
  const meals = t ? SLOTS.filter((s) => t.meals[s] > 0) : [];

  return (
    <div aria-hidden className="card absolute cal-card" style={style}>
      <p>
        <b>{formatDay(date, builtOn)}</b>
        <span>{brk?.label}</span>
      </p>
      {t === undefined ? (
        <p>Nothing logged.</p>
      ) : (
        <>
          <p>
            <i style={status && { background: status.color }} />
            {status ? status.detail : "Still going"}
          </p>
          <Meter
            label="Calories"
            value={`${kcal(t.calories)} of ${kcal(goals.calories)}`}
            amount={t.calories}
            scale={Math.max(goals.calories, t.calories) * 1.08}
            color="var(--series-carbs)"
            ticks={[goals.calories]}
          />
          <Meter
            label="Protein"
            value={`${round(t.protein)} of ${goals.proteinMin}–${goals.proteinMax} g`}
            amount={t.protein}
            scale={Math.max(goals.proteinMax, t.protein) * 1.08}
            color="var(--series-protein)"
            ticks={[goals.proteinMin, goals.proteinMax]}
          />
          {meals.length > 0 && (
            <dl className="tnum">
              {meals.map((s) => (
                <div key={s}>
                  <dt>{s[0].toUpperCase() + s.slice(1)}</dt>
                  <dd>{kcal(t.meals[s])}</dd>
                </div>
              ))}
            </dl>
          )}
          <p className="tnum">
            <span className="truncate">Biggest: {t.top.name}</span>
            <span className="shrink-0">{kcal(t.top.calories)}</span>
          </p>
        </>
      )}
    </div>
  );
}

/** The week's two averages against their targets, for the figures after a Sunday. */
function WeekCard({
  monday,
  w,
  done,
  style,
}: {
  monday: string;
  w: WeekTotals | undefined;
  done: boolean;
  style: CSSProperties;
}) {
  const status = w && done ? STATUS[targetStatus(w, w.goals)] : undefined;

  return (
    <div aria-hidden className="card absolute cal-card" style={style}>
      <p>
        <b>{dateRange(monday, addDays(monday, 6))}</b>
        <span>Week’s average</span>
      </p>
      {w === undefined ? (
        <p>{done ? "Nothing logged." : "No finished days yet."}</p>
      ) : (
        <>
          <p>
            <i style={status && { background: status.color }} />
            {status ? status.detail : "Still going"}
          </p>
          <Meter
            label="Calories"
            value={`${kcal(w.calories)} of ${kcal(w.goals.calories)}`}
            amount={w.calories}
            scale={Math.max(w.goals.calories, w.calories) * 1.08}
            color="var(--series-carbs)"
            ticks={[w.goals.calories]}
          />
          <Meter
            label="Protein"
            value={`${round(w.protein)} of ${w.goals.proteinMin}–${w.goals.proteinMax} g`}
            amount={w.protein}
            scale={Math.max(w.goals.proteinMax, w.protein) * 1.08}
            color="var(--series-protein)"
            ticks={[w.goals.proteinMin, w.goals.proteinMax]}
          />
          <p>
            Over {plural(w.days, "logged day")}
            {w.breakOnly ? ", all of them away" : w.skipped > 0 ? `, leaving out ${w.skipped} away` : ""}
          </p>
        </>
      )}
    </div>
  );
}

/** A thin bar against its target, with a tick at the goal or at both ends of a band. */
function Meter({
  label,
  value,
  amount,
  scale,
  color,
  ticks,
}: {
  label: string;
  value: string;
  amount: number;
  scale: number;
  color: string;
  ticks: number[];
}) {
  const pct = (n: number) => `${Math.min(100, (n / scale) * 100)}%`;
  return (
    <div className="cal-meter tnum">
      <p>
        <span>{label}</span>
        <span>{value}</span>
      </p>
      <div>
        <i style={{ width: pct(amount), background: color }} />
        {ticks.map((v) => (
          <u key={v} style={{ left: pct(v) }} />
        ))}
      </div>
    </div>
  );
}
