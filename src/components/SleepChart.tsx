"use client";

import { useMemo } from "react";
import { dateRange, formatDay, monthDay } from "@/lib/labels";
import { averageNight, clockAt, hoursAsleep, nightsIn, sleepPoints, weekTo } from "@/lib/sleep";
import type { Checkin } from "@/lib/trainingTypes";
import { useScrub } from "@/lib/useScrub";
import { TrendDates, TrendParts } from "@/components/TrendAxis";
import { awayAt, awayBands, slotsFor, type TrendBreak } from "@/lib/trendWindow";

/**
 * Sleep, asked for on December 22, 2026, and the last thing on the page. A bar
 * runs from bed to waking down a clock, so its length is the night and its place
 * is when: a late bedtime and an early alarm are the same lost hour, and only
 * this tells them apart. A week's average each up to about a month ago and a
 * night each since, on the same days as the food charts.
 *
 * Ink, like bodyweight. Every hue on this page belongs to a food or a session,
 * and a violet here couldn't be told from the protein blue by a colour-blind
 * reader. There is no line to beat either, because no plan sets hours of sleep.
 */

/** How much of a slot its bar fills. */
const FILL = 0.74;

const HOUR = 60;

/** Hours of the clock to rule across, in minutes after noon: midnight, 3, 6 and 9. */
const TICKS = [12, 15, 18, 21].map((h) => ({ at: h * HOUR, label: `${h % 12 || 12} am` }));

export function SleepChart({
  checkins,
  breaks,
  today,
  date,
}: {
  checkins: Checkin[];
  breaks: TrendBreak[];
  today: string;
  /** The page's selected day: the figure starts on the last night up to it. */
  date: string;
}) {
  const nights = useMemo(() => nightsIn(checkins), [checkins]);
  const points = useMemo(() => sleepPoints(nights, today), [nights, today]);
  const slots = useMemo(() => slotsFor(points), [points]);
  const { at, live, bind } = useScrub(
    slots.map((s) => (s.x + s.w / 2) / 100),
    Math.max(0, points.findLastIndex((p) => p.night && p.date <= date)),
    date,
  );
  if (points.length === 0) return null;

  // Whole hours that clear every bar by a little.
  const drawn = points.flatMap((p) => p.night ?? []);
  const from = Math.floor((Math.min(...drawn.map((n) => n.bed)) - 10) / HOUR) * HOUR;
  const to = Math.ceil((Math.max(...drawn.map((n) => n.wake)) + 10) / HOUR) * HOUR;
  const y = (min: number) => ((min - from) / (to - from)) * 100;

  const here = points[at];
  const away = awayAt(breaks, here);
  const bands = awayBands(points, slots, breaks);
  const when = here.end ? `${dateRange(here.date, here.end)}, averaged` : here.date === today ? "Last night" : formatDay(here.date, today);
  const asleep = here.night ? hoursAsleep(here.night) : "not recorded";
  const clock = here.night && `${clockAt(here.night.bed)} to ${clockAt(here.night.wake)}`;

  const week = weekTo(nights, date);
  const recent = averageNight(week);
  const all = averageNight(nights);

  return (
    <section className="card sl">
      <header>
        <h2>Sleep</h2>
        <p className="tnum" data-live={live ? "" : undefined}>
          {when}: <b>{asleep}</b>
          {clock && `, ${clock}`}
        </p>
      </header>

      <div className="sl-plots">
        <TrendParts points={points} slots={slots} each="By night" />
        <div className="sl-plot">
          {TICKS.map((t) => (
            <span key={t.at} className="tnum" style={{ top: `${y(t.at)}%` }} aria-hidden="true">
              {t.label}
            </span>
          ))}
          <svg width="100%" height="100%" aria-hidden="true">
            {bands.map((b) => (
              <rect key={b.x} x={`${b.x}%`} width={`${b.w}%`} height="100%" fill="var(--away)" />
            ))}
            {TICKS.map((t) => (
              <line key={t.at} x1="0" x2="100%" y1={`${y(t.at)}%`} y2={`${y(t.at)}%`} stroke="var(--grid)" />
            ))}
            <line
              className="fc-line"
              data-live={live ? "" : undefined}
              x1={`${slots[at].x + slots[at].w / 2}%`}
              x2={`${slots[at].x + slots[at].w / 2}%`}
              y1="0"
              y2="100%"
            />
            {points.map(
              (p, i) =>
                p.night && (
                  <rect
                    key={p.date}
                    className="sl-bar"
                    data-here={i === at ? "" : undefined}
                    x={`${slots[i].x + (slots[i].w * (1 - FILL)) / 2}%`}
                    width={`${slots[i].w * FILL}%`}
                    y={`${y(p.night.bed)}%`}
                    height={`${y(p.night.wake) - y(p.night.bed)}%`}
                    rx="2"
                  />
                ),
            )}
          </svg>
          <div
            {...bind}
            className="fc-scrub"
            aria-label="Sleep. The arrow keys move a night at a time."
            aria-valuetext={[`${when}: ${asleep}`, clock, away?.label].filter(Boolean).join(", ")}
          />
        </div>
        <TrendDates points={points} slots={slots} first={nights[0].date} last={today} />
      </div>

      <ul className="legend">
        <li>
          <i className="sl-key" />
          Bed to waking
        </li>
        {bands.length > 0 && (
          <li>
            <i className="fc-key-away" />
            Away
          </li>
        )}
        <li>A gap is a night not written down</li>
      </ul>
      {recent && all && (
        <p className="chart-note">
          The week to {monthDay(date)} averages {hoursAsleep(recent)}, against {hoursAsleep(all)} over all{" "}
          {nights.length} nights.
        </p>
      )}
    </section>
  );
}
