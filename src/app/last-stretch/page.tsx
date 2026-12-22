import Link from "next/link";
import { BLOCK_START } from "@/data/nextBlock";
import { toDateKey } from "@/lib/nutrition";
import { readSessions, readTrainingGoals, readWorkouts } from "@/lib/trainingFile";
import { readLastStretch } from "@/lib/lastStretchFile";
import { goalTracks, weeks } from "@/lib/lastStretch";
import { GoalClimb } from "@/components/GoalClimb";
import { LastStretchCalendar } from "@/components/LastStretchCalendar";
import { Caret } from "@/components/Marks";

/**
 * THE LAST STRETCH — the calendar from September 7, 2026 to the day the three
 * remaining strength goals close, on the line where every session goes well.
 *
 * Server component: reads the plan and the training files at build time,
 * computes every day's status against the log, and hands the client calendar
 * plain data. This is the one page on the site that says what to do on a
 * date; the dashboard still only records, and that rule is not relaxed here —
 * it is worked around on a page whose whole purpose is the plan.
 */

const WORDS = ["None", "One", "Two", "Three"];

export const metadata = { title: "Last Stretch (2026) · Health" };

export default function LastStretchPage() {
  const plans = readLastStretch();
  const sets = readWorkouts();
  const sessions = readSessions();
  const goals = readTrainingGoals();
  const today = toDateKey(new Date());
  const over = today >= BLOCK_START;

  const tracks = goalTracks(goals, plans, sets);
  const closed = tracks.filter((g) => g.hitOn !== undefined);
  const byDay: Record<string, string> = {};
  for (const g of closed) {
    const what = g.reps === undefined ? `${g.target} ${g.name.toLowerCase()}` : `${g.name} ${g.target} × ${g.reps}`;
    byDay[g.hitOn!] = byDay[g.hitOn!] ? `${byDay[g.hitOn!]} and ${what}` : what;
  }

  return (
    <div className="iron">
      <div className="board">
        <div className="iron-in">
          <h1>Last Stretch (2026)</h1>
          <p className="board-lede">
            Four lifts, planned a day at a time from September 7.{" "}
            {closed.length === tracks.length ? "All four" : (WORDS[closed.length] ?? closed.length)} reached their
            target, and the days left {over ? "were" : "are"} buffer before{" "}
            <Link href="/next-block">Next Block (2027)</Link>.
          </p>
          <ul className="climbs">
            {tracks.map((g) => (
              <GoalClimb key={g.id} g={g} today={today} />
            ))}
          </ul>
        </div>
      </div>

      <div className="floor">
        <div className="iron-in space-y-5 lg:space-y-6">
          {plans.length > 0 ? (
            <LastStretchCalendar weeks={weeks(plans, sessions, sets, today)} today={today} goals={byDay} />
          ) : (
            <p className="card empty">
              No plan file. Write <code>data/last-stretch.csv</code> and rebuild.
            </p>
          )}

          <details className="card fold notes">
            <summary>
              <h2>How to read it</h2>
              <Caret className="fold-caret" size={16} />
            </summary>
            <dl>
              <div>
                <dt>A tick is the log, not a click</dt>
                <dd>
                  A day is done when a session of the planned type is logged on it. There&rsquo;s
                  nothing to click here on purpose: the log file is the only record, and a
                  checkbox saved in the browser would be a second copy. Log the session and
                  the box ticks on the next build. The plan is <code>data/last-stretch.csv</code> and
                  the ticks come from <code>data/sessions.csv</code>.
                </dd>
              </div>
              <div>
                <dt>The loads are the plan if the session before went well</dt>
                <dd>
                  Each heavy day is 5 lb more than the last. If a session doesn&rsquo;t go well,
                  the next one repeats the weight and every later row moves back a week. Past
                  rows never change. One exception: the belt jump on Sep 22, a single 10 lb
                  step, only if Sep 14 went well and the back was quiet for the two mornings
                  after.
                </dd>
              </div>
              <div>
                <dt>The trap bar ramps in eleven reps</dt>
                <dd>
                  From Nov 17 a heavy lower&rsquo;s card lists the trap bar warmups with the plates
                  for each side: 5 near half the top weight, 3 near 70%, 2 near 83%, then a single
                  near 93%. The single is a check, not work. If it&rsquo;s slow or the back talks, I
                  find out there and not at the top weight. Then one try at the top set and the
                  back-off, never a second go at the top.
                </dd>
              </div>
              <div>
                <dt>The accessories are rules, not targets</dt>
                <dd>
                  From Sep 21 the upper days also have numbers for the row, pulldown, curl, Y
                  raise, fly and dips. None of these builds a bench; they keep the shoulders
                  balanced and the elbows happy while the main lifts go up. The row goes up
                  with the bench and stays near 83% of it, the pulldown goes up each light
                  upper toward bodyweight, the curl goes up once a block, and the Y raise, fly
                  and dips stay put. If a set isn&rsquo;t clean, repeat the number, same as the main
                  lifts. The cable row, pulldown and leg curl machines go up in 10s, so a 5 lb step shows
                  as the lower weight for 6 reps: 120 &times; 6 stands in for 125 &times; 5. The curl
                  and the fly share a cable stack that reads per handle, 2.5 up in 5s, with two
                  1.5 lb add-ons. The curl&rsquo;s number is a side; the fly&rsquo;s is both hands
                  together, with the hand figure beside it.
                </dd>
              </div>
              <div>
                <dt>The weighted jump holds at 20</dt>
                <dd>
                  From Oct 3 the light lower days have a number for it too, and it stays put:
                  20 lb a hand, 15 on a deload. The jump is about speed off the floor, and 40
                  lb at a 186 lb bodyweight is already about a fifth; any more and it starts
                  costing the speed it&rsquo;s there to train. Every other jump is bodyweight on
                  purpose.
                </dd>
              </div>
              <div>
                <dt>Where it ends</dt>
                <dd>
                  The ten pullups came early, on Oct 25. Mexico takes Nov 21&ndash;29, and the same
                  week picks up after it: 290 and 220 on Dec 1, 295 and the squat&rsquo;s 225 &times; 5
                  on Dec 9, then the trap bar&rsquo;s 300 &times; 5 on Dec 14. After that it&rsquo;s buffer.
                  I took the rest of that week off, and the trap bar stays at 240 or under from
                  here: one easy set, last in the session. The Smith squat has given way to split
                  squats. I skipped Dec 21 for the wrist, so Dec 29, at a gym in BC, is the first try
                  at the next block&rsquo;s heavy day. BC is one gym day a week; the other days are
                  jumps, pushups, a 25 lb dumbbell and the bike at home. The next block starts Jan 4 whatever the
                  bench is doing. The deadline is still Dec 31. There&rsquo;s no deload on the calendar before
                  then; I took them off on Sep 30.
                </dd>
              </div>
              <div>
                <dt>The shape of a week</dt>
                <dd>
                  Weekends are the likeliest training days and they&rsquo;re fasted, so they get the
                  light days: light lower Saturday, light upper Sunday. The heavy days are
                  Tuesday and Thursday, fed. The first week back ran on weekdays because that
                  weekend was taken. Oct 13&ndash;23 is a work trip to Ottawa with the weekend
                  home, so the heavy days that fortnight run at a gym there and the light days
                  stay put.
                </dd>
              </div>
              <div>
                <dt>Asking what a day should look like</dt>
                <dd>
                  Tap the day. The card shows that session&rsquo;s program with the planned weight
                  in bold and the last logged set next to it. The reasons behind the weights,
                  the belt and the lower back are in sections 9 and 10 of{" "}
                  <code>docs/training-plan.md</code>.
                </dd>
              </div>
            </dl>
          </details>
        </div>
      </div>
    </div>
  );
}
