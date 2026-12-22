import type { ReactNode } from "react";
import Link from "next/link";
import {
  AWAY_FROM_THE_GYM,
  BELT_AND_BACK,
  HYPERMOBILITY_RULES,
  OPEN_ITEMS,
  PROGRAM,
  PROGRESSION_RULES,
  RATIONALE,
  SCHEDULING_RULES,
  type PlannedSession,
} from "@/data/program";
import { KIND_LABELS } from "@/lib/trainingTypes";
import { readArchiveChanges, readArchiveRoutine, readGrip } from "@/lib/trainingFile";
import { monthDay, typeset } from "@/lib/labels";
import { parseDateKey } from "@/lib/nutrition";
import { ArchiveChanges, ArchiveRoutine, GripReadings } from "@/components/ArchiveTable";
import { Caret } from "@/components/Marks";

/**
 * The 2026 program, rendered from `src/data/program.ts`: the object
 * `comparePlan()` grades each session against, so the plan you read here and the
 * one you're graded on can't drift apart. Not in the nav; `/training` links here
 * and back.
 *
 * The four gym days are lists to run an eye down, with a lift's note behind its
 * line. Everything else folds under its name, reasons included: a rule nobody
 * remembers the reason for gets broken in six weeks. It was one page nineteen
 * phone screens long until December 22, 2026.
 *
 * What to do away from the gym is printed here and nowhere else. The dashboard
 * shows what was logged and never what was suggested, so it doesn't belong there.
 */

export const metadata = { title: "Program · Health" };

/** A session's exercises, a line each: its kind where that changes, its name and its sets. A line with a note opens for it. */
function Plan({ session }: { session: PlannedSession }) {
  return (
    <ol className="plan">
      {session.exercises.map((e, i) => {
        const kind = KIND_LABELS[e.kind];
        const turn = (i === 0 || session.exercises[i - 1].kind !== e.kind) && kind !== e.name;
        const line = (
          <>
            <span className="plan-kind" data-turn={turn ? "" : undefined}>
              {kind}
            </span>
            <span>
              <b>{typeset(e.name)}</b>
              {e.alternative && <> or {typeset(e.alternative.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()))}</>}
              {e.optional && <small>, optional</small>}
            </span>
            <span className="plan-dose tnum">{typeset(e.prescription.replace(" @ ", " at "))}</span>
          </>
        );
        // The line has already said a lift is optional.
        const note = e.optional ? e.note?.replace(/^Optional\. /, "") : e.note;
        return (
          <li key={`${e.name}-${i}`}>
            {note ? (
              <details className="fold">
                <summary>
                  {line}
                  <Caret className="fold-caret" size={14} />
                </summary>
                <p>{typeset(note)}</p>
              </details>
            ) : (
              <div>{line}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** One fold in a list of them. */
function Fold({ title, about, children }: { title: string; about?: string; children: ReactNode }) {
  return (
    <details className="fold">
      <summary>
        <h3>{title}</h3>
        {about && <span className="tnum">{about}</span>}
        <Caret className="fold-caret" size={16} />
      </summary>
      <div className="folds-in">{children}</div>
    </details>
  );
}

function Notes({ items }: { items: { title: string; body: string }[] }) {
  return (
    <dl className="terms">
      {items.map((n) => (
        <div key={n.title}>
          <dt>{typeset(n.title)}</dt>
          <dd>{typeset(n.body)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A named drill, its dose, and why it's there. */
function Drills({ items }: { items: { name: string; dose: string; how?: string; note: string }[] }) {
  return (
    <ul className="drills">
      {items.map((d) => (
        <li key={d.name + d.dose}>
          <b>{typeset(d.name)}</b>
          <span className="tnum">{typeset(d.dose)}</span>
          {d.how && <p>{typeset(d.how)}</p>}
          <p>{typeset(d.note)}</p>
        </li>
      ))}
    </ul>
  );
}

/** The daily routine came off here. It has no end date in the plan, which is still graded against. */
const DAILY_ENDED = "2026-12-15";

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function ProgramPage() {
  const gym = PROGRAM.filter((s) => s.place === "gym");
  const home = PROGRAM.filter((s) => s.place === "home" && !s.retired);
  const retired = PROGRAM.filter((s) => s.retired);
  const changes = readArchiveChanges();
  const routine = readArchiveRoutine();
  const grip = readGrip();
  const monthOf = (key: string) => parseDateKey(key).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const dated = changes.map((c) => c.date).sort();
  const ran = dated.length > 0 ? ([dated[0], dated[dated.length - 1]].map(monthOf) as [string, string]) : undefined;

  return (
    <div className="iron">
      <div className="board">
        <div className="iron-in">
          <h1>Program</h1>
          <p className="board-lede">
            The 2026 plan: two upper days and two lower, a heavy and a light of each, no exercise past two sets but the
            bench. <Link href="/training">Training</Link> has the sessions checked against it, and from January&nbsp;4, 2027 the
            plan is <Link href="/next-block">Next Block</Link>.
          </p>
          <ul className="slots">
            {SCHEDULING_RULES.map((r) => (
              <li key={r}>{typeset(r)}</li>
            ))}
          </ul>
          <nav className="plan-jumps" aria-label="The four days">
            {gym.map((s) => (
              <a key={s.id} href={`#${s.id}`}>
                {s.name}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <div className="floor">
        <div className="iron-in space-y-5 lg:space-y-6">
          <div className="plans">
            {gym.map((s) => (
              <section key={s.id} id={s.id} className="card">
                <header>
                  <h2>{s.name}</h2>
                  <p>{typeset(s.blurb)}</p>
                </header>
                <Plan session={s} />
              </section>
            ))}
          </div>

          <div className="fold-halves">
            <section className="card folds">
              <h2>Rules and reasons</h2>
              <Fold title="Hypermobility" about={count(HYPERMOBILITY_RULES.length, "rule")}>
                <p>
                  These hold in every session. End range is larger than it should be, so the joints need muscle working under
                  tension near it and not at it.
                </p>
                <ol className="rules tnum">
                  {HYPERMOBILITY_RULES.map((r) => (
                    <li key={r}>{typeset(r)}</li>
                  ))}
                </ol>
              </Fold>
              <Fold title="How the weights go up" about={count(PROGRESSION_RULES.length, "note")}>
                <Notes items={PROGRESSION_RULES} />
              </Fold>
              <Fold title="The belt and the lower back" about={count(BELT_AND_BACK.length, "note")}>
                <Notes items={BELT_AND_BACK} />
              </Fold>
              <Fold title="Why the plan looks like this" about={count(RATIONALE.length, "reason")}>
                <Notes items={RATIONALE} />
              </Fold>
              <Fold title="Questions it left open" about={`${OPEN_ITEMS.length}`}>
                <Notes items={OPEN_ITEMS} />
              </Fold>
              <Fold
                title="Away from the gym"
                about={count(
                  AWAY_FROM_THE_GYM.daily.length + AWAY_FROM_THE_GYM.trunk.length + AWAY_FROM_THE_GYM.feet.length,
                  "movement",
                )}
              >
                <p>{typeset(AWAY_FROM_THE_GYM.blurb)}</p>
                <h4>One movement a goal lift, every day</h4>
                <Drills
                  items={AWAY_FROM_THE_GYM.daily.map((d) => ({ name: d.goal, dose: d.dose, how: d.movement, note: d.loading }))}
                />
                <h4>Trunk, for the lower back</h4>
                <p>
                  Stability and not stretching. None of these takes the spine anywhere, and all of them make it stiffer. A back
                  that has strained twice needs that, and a hypermobile one can do it every day.
                </p>
                <Drills items={AWAY_FROM_THE_GYM.trunk} />
                <h4>Feet</h4>
                <p>
                  Barefoot, and safe every day. A hypermobile foot sinks onto its ligaments when it should hold its own arch,
                  and rolling outward is what makes the foot a rigid lever at takeoff, so this is jump work too.
                </p>
                <Drills items={AWAY_FROM_THE_GYM.feet} />
                <h4>What not to do</h4>
                <Notes items={AWAY_FROM_THE_GYM.avoid} />
                <p>{typeset(AWAY_FROM_THE_GYM.returning)}</p>
              </Fold>
            </section>

            <section className="card folds">
              <h2>Retired</h2>
              {[...home, ...retired].map((s) => (
                <Fold key={s.id} title={s.name.replace(" — ", ": ")} about={`to ${monthDay(s.retired ?? DAILY_ENDED)}`}>
                  <p>{typeset(s.blurb)}</p>
                  <Plan session={s} />
                </Fold>
              ))}
              {routine.length > 0 && (
                <Fold title="The routine before this one" about={ran && `to ${ran[1]}`}>
                  <ArchiveRoutine rows={routine} />
                  {grip.length > 0 && <GripReadings rows={grip} />}
                </Fold>
              )}
              {changes.length > 0 && (
                <Fold title={`Its ${changes.length} changes`} about={ran?.join(" – ")}>
                  <ArchiveChanges rows={changes} />
                </Fold>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
