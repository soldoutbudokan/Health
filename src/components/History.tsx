"use client";

import { useMemo, useState } from "react";
import type { Goals, LogEntry } from "@/lib/types";
import {
  addDays,
  dayNumber,
  goalsOn,
  goalsOver,
  loggedDates,
  parseDateKey,
  round,
  targetStatus,
} from "@/lib/nutrition";
import { breakAt, dayTotals } from "@/lib/foodDays";
import { formatFullDay } from "@/lib/labels";
import { download, toAppleHealthXML, toMarkdown } from "@/lib/export";
import type { TrendBreak } from "@/lib/trendWindow";
import { DayStrip } from "@/components/DayStrip";
import { FoodCharts } from "@/components/FoodCharts";
import { MonthLog } from "@/components/MonthLog";
import { Caret } from "@/components/Marks";

/*
 * `"all"` is the default as of August 19, 2026: the question the page is for is
 * "how has it gone", and the narrower windows are for zooming in.
 */
const RANGES = [7, 14, 30, 90, "all"] as const;
type Range = (typeof RANGES)[number];

/** Past this many days a bar each is too thin for a phone, which gets weekly averages instead. */
const PHONE_DAYS = 36;

interface Props {
  entries: LogEntry[];
  goals: Goals;
  /** Build day. The windows end the day before it, since it isn't over. */
  builtOn: string;
  /** Shaded on the charts and paler on the strip. */
  breaks: TrendBreak[];
}

/**
 * The whole food log. Read-only in the same way the dashboard is: the entries
 * arrive as props from the build, and the only state is how far back to look.
 * The range moves the figures and the charts; the strip and the months always
 * hold every day.
 */
export function History({ entries, goals, builtOn, breaks }: Props) {
  const [range, setRange] = useState<Range>("all");

  const dates = useMemo(() => loggedDates(entries), [entries]);
  const totals = useMemo(() => dayTotals(entries), [entries]);
  const first = dates[dates.length - 1];
  const to = addDays(builtOn, -1);
  const from = range === "all" || !first ? first : [first, addDays(to, 1 - range)].sort()[1];

  const stats = useMemo(() => {
    const days = [...totals].filter(([d]) => from && d >= from && d <= to);
    const n = days.length;
    const mean = (pick: (t: { calories: number; protein: number }) => number) =>
      days.reduce((s, [, t]) => s + pick(t), 0) / n;
    return {
      n,
      span: from ? dayNumber(to) - dayNumber(from) + 1 : 0,
      calories: mean((t) => t.calories),
      protein: mean((t) => t.protein),
      // The average's target is the mean of the logged days' own goals.
      goal: goalsOver(goals, days.map(([d]) => d)).calories,
      // At home is what Today's own share counts.
      home: days.filter(([d]) => !breakAt(breaks, d)).length,
      bothHome: days.filter(([d, t]) => !breakAt(breaks, d) && targetStatus(t, goalsOn(goals, d)) === "both").length,
      fed: days.filter(([, t]) => t.protein >= goals.proteinMin).length,
      both: days.filter(([d, t]) => targetStatus(t, goalsOn(goals, d)) === "both").length,
    };
  }, [totals, from, to, goals, breaks]);

  if (!first || stats.n === 0) {
    return (
      <div className="iron">
        <div className="board">
          <div className="iron-in">
            <h1>History</h1>
            <p className="board-lede">Nothing here yet. A day shows up once it&rsquo;s over.</p>
          </div>
        </div>
      </div>
    );
  }

  const { n, span } = stats;
  const past = round(stats.calories) - round(stats.goal);
  const share = (k: number) => `${Math.round((k / n) * 100)}%`;
  const since = parseDateKey(first).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const chart = { entries, goals, builtOn, breaks, from, to };

  return (
    <div className="iron">
      <div className="board">
        <div className="iron-in">
          <div className="board-top">
            <h1>History</h1>
            <div className="seg" role="group" aria-label="How far back">
              {RANGES.map((r) => (
                <button key={r} type="button" onClick={() => setRange(r)} aria-pressed={range === r}>
                  {r === "all" ? "All" : r}
                  {r !== "all" && <span> days</span>}
                </button>
              ))}
            </div>
          </div>
          <p className="board-lede tnum">
            {range === "all" ? `Every day since ${since}` : `The ${span} days to yesterday`}, trips included
            {n < span && ` and ${n} of them logged`}. Today joins once it&rsquo;s over.
          </p>

          <dl className="figs tnum">
            <Figure
              name="Calories a day"
              value={round(stats.calories).toLocaleString("en-US")}
              under={past === 0 ? "On target" : `${Math.abs(past).toLocaleString("en-US")} ${past > 0 ? "over" : "under"} target`}
            />
            <Figure
              name="Protein a day"
              value={`${round(stats.protein)}`}
              unit="g"
              under={`Target ${goals.proteinMin}–${goals.proteinMax} g`}
            />
            <Figure name="Protein met" value={share(stats.fed)} under={`${stats.fed} of ${n} days`} />
            <Figure
              name="Days on target"
              value={share(stats.both)}
              under={`${stats.both} of ${n}${stats.home > 0 && stats.home < n ? `, ${Math.round((stats.bothHome / stats.home) * 100)}% at home` : " days"}`}
            />
          </dl>

          <DayStrip totals={totals} goals={goals} breaks={breaks} builtOn={builtOn} first={first} from={from} />
        </div>
      </div>

      <div className="floor">
        <div className="iron-in space-y-5 lg:space-y-6">
          {span > PHONE_DAYS ? (
            <>
              <div className="wide-only">
                <FoodCharts {...chart} every />
              </div>
              <div className="narrow-only">
                <FoodCharts {...chart} />
              </div>
            </>
          ) : (
            <FoodCharts {...chart} every />
          )}
          <MonthLog entries={entries} goals={goals} breaks={breaks} builtOn={builtOn} dates={dates} />
          <Export entries={entries} goals={goals} builtOn={builtOn} days={dates.length} />
        </div>
      </div>
    </div>
  );
}

/** One of the board's figures: what it is, the number, and what it's against. */
function Figure({ name, value, unit, under }: { name: string; value: string; unit?: string; under: string }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>
        <span className="fig">
          {value}
          {unit && <small>{unit}</small>}
        </span>
        <span>{under}</span>
      </dd>
    </div>
  );
}

/** Two files made in the browser, and where the page's own numbers live. */
function Export({ entries, goals, builtOn, days }: { entries: LogEntry[]; goals: Goals; builtOn: string; days: number }) {
  const options = [
    {
      title: "Markdown",
      body: "A readable log with a table a day, for notes or a repo.",
      action: () => download(`nutrition-log-${builtOn}.md`, toMarkdown(entries, goals, builtOn), "text/markdown"),
    },
    {
      title: "Apple Health XML",
      body: "Energy, protein, carbs, fat, fiber and sodium in Apple’s export format.",
      action: () => download(`nutrition-apple-health-${builtOn}.xml`, toAppleHealthXML(entries), "application/xml"),
    },
  ];

  return (
    <section className="card export">
      <h2>Export</h2>
      <p className="tnum">
        {entries.length.toLocaleString("en-US")} rows over {days} days. The site is rebuilt from one file,{" "}
        <code>data/log.csv</code>, and nothing here can change it. This copy is from {formatFullDay(builtOn)}.
      </p>
      <div className="export-files">
        {options.map((o) => (
          <button key={o.title} type="button" onClick={o.action}>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
              <path
                d="M10 2.5v10M5.5 8.5l4.5 4.5 4.5-4.5M3 17h14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <b>{o.title}</b>
            <span>{o.body}</span>
          </button>
        ))}
      </div>
      <details className="fold">
        <summary>
          Getting this into a health app
          <Caret className="fold-caret" />
        </summary>
        <p>
          Neither Apple Health nor Health Connect opens a file, so each needs an app in the middle. For Apple Health,
          Health Auto Export, HealthFit and Simple Health Export all read the XML.
        </p>
        <p>
          Health Connect, Google Fit, Cronometer and MyFitnessPal want a CSV, and <code>data/log.csv</code> already is
          one, a row for each thing eaten. Point their importer at that file, so there&rsquo;s no second copy to
          disagree with it.
        </p>
      </details>
    </section>
  );
}
