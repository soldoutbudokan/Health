import type { Season } from "@/lib/nextBlockCalendar";
import { DUNK_MARK } from "@/data/nextBlock";
import { typeset } from "@/lib/labels";
import { Star } from "./Marks";

/**
 * The half-year on one chart, at the foot of the scoreboard: the blocks and
 * their deloads, the cut, the length of every Sunday's run and the four jump
 * days. Drawn December 22, 2026, so the calendar under it could fold its far
 * blocks away without losing the shape of the plan.
 *
 * Everything is placed by date as a share of the block (`blockSeason()`), and
 * one set of month lines runs behind every row, with today's among them. A
 * run's bar is cardio's cream while it is planned and solid once a run that
 * week is in the log, at the length that was run. On a phone the rows lose
 * their name column and say what they are inside the chart, and a deload is
 * the empty box after its block, which the line under the chart explains.
 * HTML and CSS only: it is the same picture in the snapshot.
 */

const pct = (share: number) => `${(share * 100).toFixed(2)}%`;

export function NextBlockSeason({ season }: { season: Season }) {
  const top = Math.max(...season.runs.map((r) => Math.max(r.planned, r.done ?? 0)));
  const longest = Math.max(...season.runs.map((r) => r.planned));
  // Three figures carry the climb: where it opens, 30, and the longest.
  const named = new Set([
    0,
    season.runs.findIndex((r) => r.planned >= 30),
    season.runs.findIndex((r) => r.planned === longest),
  ]);
  // A block's link runs on over the deload after it, which on a phone is too narrow to be one.
  const blocks = season.phases
    .filter((p) => !p.deload)
    .map((p) => ({ ...p, rest: season.phases.find((d) => d.deload && Math.abs(d.from - p.to) < 1e-6) }));

  return (
    <figure
      className="nb-season"
      data-now={season.today !== undefined || undefined}
      aria-label="The block from January to June, week by week"
    >
      <div className="nb-season-lines" aria-hidden="true">
        {season.months.slice(1).map((m) => (
          <i key={m.label} style={{ left: pct(m.at) }} />
        ))}
        {season.today !== undefined && <i data-now style={{ left: pct(season.today) }} />}
      </div>

      <div className="nb-season-row nb-season-months">
        <span className="nb-season-name" />
        <div className="nb-track">
          {season.months.map((m) => (
            <span key={m.label} style={{ left: pct(m.at) }}>
              {m.label}
            </span>
          ))}
          {season.today !== undefined && (
            <b className="nb-season-now" style={{ left: `clamp(1.5rem, ${pct(season.today)}, 100% - 1.5rem)` }}>
              Today
            </b>
          )}
        </div>
      </div>

      <div className="nb-season-row nb-season-blocks">
        <span className="nb-season-name">Blocks</span>
        <div className="nb-track">
          {blocks.map((p) => {
            const whole = (p.rest?.to ?? p.to) - p.from;
            const share = pct((p.to - p.from) / whole);
            return (
              <a
                key={p.id}
                href={`#${p.id}`}
                data-now={p.now || undefined}
                aria-label={`${p.label}, ${p.dates}`}
                style={{ left: pct(p.from), width: pct(whole) }}
              >
                <span style={{ width: share }}>{p.label}</span>
                {p.rest && <i data-now={p.rest.now || undefined} style={{ left: share }} />}
              </a>
            );
          })}
          {season.phases
            .filter((p) => p.deload)
            .map((p) => (
              <a
                key={p.id}
                href={`#${p.id}`}
                data-deload
                data-now={p.now || undefined}
                aria-label={`Deload week, ${p.dates}`}
                style={{ left: pct(p.from), width: pct(p.to - p.from) }}
              >
                <span>Deload</span>
              </a>
            ))}
        </div>
      </div>

      <div className="nb-season-row nb-season-cut">
        <span className="nb-season-name">The cut</span>
        <div className="nb-track">
          <span
            className="nb-cut-solid"
            style={{ left: pct(season.cut.from), width: pct(season.cut.likely - season.cut.from) }}
          >
            <b className="nb-narrow">The cut, to 175–178 lb</b>
            <b className="nb-wide">2,500 kcal, until 175–178 lb</b>
          </span>
          <span
            className="nb-cut-maybe"
            style={{ left: pct(season.cut.likely), width: pct(season.cut.limit - season.cut.likely) }}
          >
            <b className="nb-narrow">May 31 at most</b>
            <b className="nb-wide">to May 31 at most</b>
          </span>
        </div>
      </div>

      <div className="nb-season-row nb-season-runs">
        <span className="nb-season-name">Sunday&rsquo;s run</span>
        <div className="nb-track">
          {season.runs.map((r, i) => (
            <span
              key={r.day}
              className="nb-run"
              data-done={r.done !== undefined || undefined}
              style={{ left: pct(r.week / season.weeks), width: pct(1 / season.weeks) }}
            >
              <span style={{ height: pct((r.done ?? r.planned) / top) }}>
                {named.has(i) && <b>{i === 0 ? `${r.planned} min` : r.planned}</b>}
                <em>
                  {r.day}, {r.done !== undefined ? `ran ${Math.round(r.done)} min` : `${r.planned} min`}
                </em>
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="nb-season-row nb-season-jumps">
        <span className="nb-season-name">Jumps</span>
        <div className="nb-track">
          {season.marks.map((m) => (
            <span
              key={m.day}
              data-kind={m.kind}
              data-end={m.at > 0.95 || undefined}
              style={m.at > 0.95 ? undefined : { left: pct(m.at) }}
            >
              {m.kind === "dunk" ? <Star size={20} /> : <i />}
              {m.kind === "dunk" ? (
                <>
                  <b className="nb-mark-long">Dunk height</b>
                  <b className="nb-mark-short">{typeset(DUNK_MARK)}</b>
                </>
              ) : (
                <b>On film</b>
              )}
              {m.day}
            </span>
          ))}
        </div>
      </div>
      <figcaption className="nb-season-key">
        The empty box after each block is its deload week. A star is a try at dunk height, {typeset(DUNK_MARK)} on the gym wall.
      </figcaption>
    </figure>
  );
}
