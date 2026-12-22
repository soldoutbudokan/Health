"use client";

import { addDays, parseDateKey } from "@/lib/nutrition";
import { formatDay } from "@/lib/labels";

/**
 * Which day the page is looking at, and the only controls on it: a day back, a
 * day forward, and a jump down to the calendar, since stepping is no way to
 * cross a gap. Navigation only. Nothing here changes the log.
 *
 * The buttons keep to the right edge so they don't move with the length of the
 * day's name. The jump was a native list of 140 dates behind a calendar icon
 * until December 22, 2026, with the calendar itself further down the page.
 */
export function DayBar({
  date,
  builtOn,
  horizon,
  onDateChange,
}: {
  date: string;
  /** Local calendar date of the build. Stands in for "today". */
  builtOn: string;
  /** The last day worth stepping to. */
  horizon: string;
  onDateChange: (date: string) => void;
}) {
  const near = formatDay(date, builtOn);
  const relative = near === "Today" || near === "Yesterday";
  const say = (opts: Intl.DateTimeFormatOptions) => parseDateKey(date).toLocaleDateString("en-US", opts);
  const away = date !== builtOn;

  return (
    <div className="daybar">
      <div className="daybar-title">
        <h1>{relative ? near : say({ weekday: "long" })}</h1>
        <p>
          {/* The way back shares a phone's line, so the date shortens there. */}
          <span className={away ? "max-sm:hidden" : undefined}>
            {say({ weekday: relative ? "long" : undefined, month: "long", day: "numeric" })}
          </span>
          {away && (
            <span className="sm:hidden" aria-hidden="true">
              {say({ weekday: relative ? "short" : undefined, month: "short", day: "numeric" })}
            </span>
          )}
          {away && (
            <button type="button" className="daybar-back" onClick={() => onDateChange(builtOn)}>
              Back to today
            </button>
          )}
        </p>
      </div>

      <button type="button" className="daybtn" onClick={() => onDateChange(addDays(date, -1))} aria-label="Previous day">
        <Chevron d="M12.5 4l-6 6 6 6" />
      </button>
      <button
        type="button"
        className="daybtn"
        onClick={() => onDateChange(addDays(date, 1))}
        disabled={date >= horizon}
        aria-label="Next day"
      >
        <Chevron d="M7.5 4l6 6-6 6" />
      </button>
      <a className="daybtn daybtn-jump" href="#calendar" aria-label="Pick a day on the calendar">
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
            strokeLinecap="round"
            d="M3 5.5h14v11H3zM3 9h14M6.8 3v3.4M13.2 3v3.4"
          />
        </svg>
        <span className="max-sm:hidden" aria-hidden="true">
          Pick a day
        </span>
      </a>
    </div>
  );
}

function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}
