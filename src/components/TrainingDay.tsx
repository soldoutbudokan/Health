import { round } from "@/lib/nutrition";
import { dayName, typeset } from "@/lib/labels";
import {
  breakOn,
  dailyDaysIn,
  gymSessionsIn,
  trainingDaysIn,
  weekStrip,
  weeksSinceDeload,
} from "@/lib/training";
import type { Checkin, Session, TrainingBreak } from "@/lib/trainingTypes";
import type { DaySession } from "@/lib/dayTraining";
import { WeekStrip, stripStart } from "@/components/WeekStrip";

/** "23:00" → "11:00 pm". The file stores a local 24-hour clock. */
function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h < 12 ? "am" : "pm";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Minutes slept, with the start on the evening before the end. */
function sleepMinutes(start: string, end: string): number {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const s = sh * 60 + sm;
  const e = eh * 60 + em;
  return e >= s ? e - s : e + 24 * 60 - s;
}

function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} m`;
}

/** The morning's readings as figures. Only what was taken is shown. */
function CheckinFacts({ checkin }: { checkin: Checkin }) {
  const facts: { what: string; value: string; unit?: string; sub?: string }[] = [];
  if (checkin.bodyweightLbs !== undefined) {
    facts.push({ what: "Weight", value: `${round(checkin.bodyweightLbs, 1)}`, unit: "lb" });
  }
  if (checkin.sleepStart && checkin.sleepEnd) {
    facts.push({
      what: "Sleep",
      value: formatDuration(sleepMinutes(checkin.sleepStart, checkin.sleepEnd)),
      sub: `${formatClock(checkin.sleepStart)} to ${formatClock(checkin.sleepEnd)}`,
    });
  }
  if (checkin.restingHrBpm !== undefined) {
    facts.push({ what: "Resting heart rate", value: `${checkin.restingHrBpm}`, unit: "bpm" });
  }
  if (checkin.systolicMmHg !== undefined && checkin.diastolicMmHg !== undefined) {
    facts.push({ what: "Blood pressure", value: `${checkin.systolicMmHg}/${checkin.diastolicMmHg}` });
  }
  if (checkin.waistIn !== undefined) facts.push({ what: "Waist", value: `${round(checkin.waistIn, 2)}`, unit: "in" });
  if (checkin.chestIn !== undefined) facts.push({ what: "Chest", value: `${round(checkin.chestIn, 2)}`, unit: "in" });

  return (
    <>
      {facts.length > 0 && (
        <dl className="tday-facts">
          {facts.map((f) => (
            <div key={f.what}>
              <dt>{f.what}</dt>
              <dd className="fig tnum">
                {f.value}
                {f.unit && <small>{f.unit}</small>}
              </dd>
              {f.sub && <dd className="tday-sub tnum">{f.sub}</dd>}
            </div>
          ))}
        </dl>
      )}
      {checkin.note && <p className="tday-note">{typeset(checkin.note)}</p>}
    </>
  );
}

/**
 * The selected day's training on the board, across from its food: the morning
 * check-in, what was trained, and the seven days up to it. The sets themselves
 * are in `SessionCard`, on the floor. The site never schedules here, so an
 * empty day is empty, not a plan.
 *
 * The check-in keeps its height and the strip its place at the foot, so the
 * board holds still while the days go by.
 */
export function TrainingSummary({
  done,
  sessions,
  breaks,
  checkins,
  date,
  today,
}: {
  /** What was logged on the day, from `trainingByDay()`. */
  done: DaySession[];
  sessions: Session[];
  breaks: TrainingBreak[];
  checkins: Checkin[];
  date: string;
  today: string;
}) {
  const checkin = checkins.find((c) => c.date === date);
  const dayBreak = breakOn(breaks, date);
  const from = stripStart(date);

  return (
    <div className="tday">
      <section className="tday-morning">
        <h2>Morning check-in</h2>
        {checkin ? <CheckinFacts checkin={checkin} /> : <p className="tday-none">None logged.</p>}
      </section>
      <section>
        <h2>Training</h2>
        {done.length > 0 ? (
          <ul className="tday-done">
            {done.map((s) => (
              <li key={s.type}>
                <strong>{s.label}</strong>
                <span className="tnum">{typeset(s.facts)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="tday-none">
            Nothing logged for {dayName(date, today)}.{dayBreak && ` ${dayBreak.label}.`}
          </p>
        )}
      </section>
      <WeekStrip
        week={weekStrip(sessions, breaks, date)}
        gymThisWeek={gymSessionsIn(sessions, from, date)}
        daysThisWeek={trainingDaysIn(sessions, from, date)}
        dailyThisWeek={dailyDaysIn(sessions, from, date)}
        sinceDeload={weeksSinceDeload(sessions, breaks, date)}
        end={date}
        today={today}
      />
    </div>
  );
}
