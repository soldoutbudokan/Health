import { round } from "@/lib/nutrition";
import { typeset } from "@/lib/labels";
import type { DaySession } from "@/lib/dayTraining";
import { Check } from "@/components/Marks";
import { LiftTable } from "@/components/LiftTable";

/**
 * One logged session against its plan, a line a lift. Until December 22, 2026
 * it was two cards that each listed every set: one with pills and a small bar
 * glyph, and "Against the plan" under it.
 *
 * The verdict is said flatly. A missed set and an added lift are both facts
 * about the session, and a tracker that scolds gets closed.
 */
export function SessionCard({ session: s, facts }: { session: DaySession; facts?: string }) {
  const { verdict } = s.check;
  const about = [s.sweat, s.bodyweightLbs !== undefined && `Bodyweight ${round(s.bodyweightLbs, 1)} lb`].filter(Boolean);

  return (
    <section className="card sheet">
      <header>
        <h2>{s.label}</h2>
        {verdict && (
          <p className="tnum" data-good={verdict === "As planned" ? "" : undefined}>
            {verdict === "As planned" && <Check size={14} />} {verdict}
          </p>
        )}
        {facts && <p className="sheet-facts tnum">{facts}</p>}
      </header>
      <LiftTable check={s.check} />
      {(s.note || about.length > 0 || s.flags.length > 0) && (
        <footer>
          {(about.length > 0 || s.flags.length > 0) && (
            <p className="tnum">
              {about.length > 0 && <span>{about.join(". ")}</span>}
              {s.flags.map((f) => (
                <span key={f} className="flag">
                  {f.replace(/-/g, " ")}
                </span>
              ))}
            </p>
          )}
          {s.note && <p>{typeset(s.note)}</p>}
        </footer>
      )}
    </section>
  );
}
