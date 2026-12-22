import { readLog } from "@/lib/logFile";
import { readGoals } from "@/lib/goalsFile";
import {
  readBreaks,
  readCheckins,
  readSessions,
  readWorkouts,
} from "@/lib/trainingFile";
import { readLastStretch } from "@/lib/lastStretchFile";
import { hitRate, toDateKey } from "@/lib/nutrition";
import { dietBreaks } from "@/lib/training";
import { trainingByDay } from "@/lib/dayTraining";
import { goalTrends } from "@/lib/goalTrends";
import { planMarks } from "@/lib/planMarks";
import { CUT_TARGET } from "@/data/nextBlock";
import { TodayView } from "@/components/TodayView";

/** The month the log starts, so the goals chart opens on the first readings. */
const TRENDS_FROM = "2026-08-01";

/**
 * Server component: reads the log off disk at build time and hands the parsed
 * entries to a client component as plain data.
 *
 * That split is the point of the whole app. `readLog` uses `node:fs`, so it can
 * only ever run on the build machine; what ships to the browser is JSON baked
 * into the HTML. The client half owns nothing but which day you are looking at.
 *
 * "Today" is worked out here rather than in the browser. `hitRate` needs to
 * know which day is unfinished, and anything that reads the clock during render
 * produces one answer while pre-rendering and a different one on hydration.
 *
 * The sessions are laid against their plan here too, so the sets file and the
 * 2026 program stay out of the page.
 */
export default function Page() {
  const entries = readLog();
  const goals = readGoals();
  const breaks = readBreaks();
  const diet = dietBreaks(breaks);
  const sets = readWorkouts();
  const sessions = readSessions();
  const checkins = readCheckins();
  const stretch = readLastStretch();
  const now = new Date();
  const today = toDateKey(now);

  /* Diet and training side by side, because they are equally important and
     neither half should be a page away. TodayView owns the selected day, so
     stepping back a day moves both columns together. */
  return (
    <TodayView
      entries={entries}
      goals={goals}
      builtOn={today}
      builtHour={now.getHours()}
      hits={hitRate(entries, goals, today, diet)}
      training={trainingByDay(sessions, sets, stretch)}
      sessions={sessions.map(({ date, type, deload, bodyweightLbs }) => ({ date, type, deload, bodyweightLbs, flags: [] }))}
      breaks={breaks}
      plan={planMarks(stretch)}
      dietBreaks={diet}
      checkins={checkins}
      trends={goalTrends(checkins, sets, TRENDS_FROM)}
      trendsFrom={TRENDS_FROM}
      weightTarget={CUT_TARGET}
    />
  );
}
