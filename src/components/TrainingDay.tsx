import { round } from "@/lib/nutrition";
import { dayName, typeset } from "@/lib/labels";
import { clockAt, hoursAsleep, nightOf } from "@/lib/sleep";
import { breakOn, type PlanMarks } from "@/lib/training";
import type { Checkin, Session, TrainingBreak } from "@/lib/trainingTypes";
import type { DaySession } from "@/lib/dayTraining";
import { WeekStrip } from "@/components/WeekStrip";

/**
 * The morning's readings as figures. Only what was taken is shown. `charted`
 * marks the two with a chart of their own, which a phone reads a card away.
 */
function CheckinFacts({ checkin, average }: { checkin: Checkin; average?: number }) {
  const facts: { what: string; value: string; unit?: string; sub?: string; charted?: boolean }[] = [];
  if (checkin.bodyweightLbs !== undefined) {
    facts.push({
      what: "Weight",
      value: `${round(checkin.bodyweightLbs, 1)}`,
      unit: "lb",
      sub: average === undefined ? undefined : `7-day average ${round(average, 1)}`,
      charted: true,
    });
  }
  const night = nightOf(checkin);
  if (night) {
    facts.push({
      what: "Sleep",
      value: hoursAsleep(night),
      sub: `${clockAt(night.bed)} to ${clockAt(night.wake)}`,
      charted: true,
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
            <div key={f.what} data-charted={f.charted ? "" : undefined}>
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
 * The strip stands at the foot of the board and grows into whatever the day
 * leaves it.
 */
export function TrainingSummary({
  done,
  sessions,
  breaks,
  plan,
  checkins,
  average,
  date,
  today,
}: {
  /** What was logged on the day, from `trainingByDay()`. */
  done: DaySession[];
  sessions: Session[];
  breaks: TrainingBreak[];
  plan: PlanMarks;
  checkins: Checkin[];
  /** Bodyweight's 7-day average on the day, when it was weighed. */
  average?: number;
  date: string;
  today: string;
}) {
  const checkin = checkins.find((c) => c.date === date);
  const dayBreak = breakOn(breaks, date);

  return (
    <div className="tday">
      <section className="tday-morning">
        <h2>Morning check-in</h2>
        {checkin ? <CheckinFacts checkin={checkin} average={average} /> : <p className="tday-none">None logged.</p>}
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
      <WeekStrip sessions={sessions} breaks={breaks} plan={plan} end={date} today={today} />
    </div>
  );
}
