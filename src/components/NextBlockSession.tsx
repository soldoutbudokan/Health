import { Fragment } from "react";
import { LOADS, type Item, type LatestKey, type Piece } from "@/data/nextBlock";
import type { Latest } from "@/lib/nextBlockCalendar";
import { animFor } from "@/data/exerciseAnims";
import { ExerciseAnim } from "@/components/ExerciseAnim";

/**
 * One session of the next block, as the week strip and the calendar both
 * print it: each lift, its sets and reps, and its weight. No hooks and no
 * state, so the server page and the client calendar share it.
 *
 * Every lift carries a suggested weight, asked for on December 15, 2026. The
 * bold figure is the suggested start from `LOADS` until the lift is logged
 * inside the block, and the last logged sets after that, with a cue to go up
 * when every set reached the top of its range. A lift that holds keeps its
 * number in bold. "A guess" marks a number with no set in the log behind it.
 * `latest` is read from `data/workouts.csv` on the build machine.
 *
 * Under the weight sits the lift's rule, asked for on December 15, 2026 when
 * the calendar showed no progression: what moves it up, or that it holds. A
 * press line prints its own under its three tools. Where the calendar dates a
 * dose, the intervals' length or a Sunday's run-walk, `dose` prints in place
 * of the piece's standing one.
 */

export type LatestMap = Partial<Record<LatestKey, Latest>>;

/** A figure between asterisks prints bold: the weight in a line of sets and reps. */
function Emph({ text }: { text: string }) {
  return (
    <>
      {text.split("*").map((part, i) =>
        i % 2 === 1 ? (
          <strong
            key={i}
            className="font-bold text-[color:var(--arena-panel-ink)]"
          >
            {part}
          </strong>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** A lift's rule in a card's small print: what moves it up, or that it holds. */
function Rule({ text }: { text: string }) {
  return <span className="block text-xs leading-snug">{text}</span>;
}

const lowerFirst = (t: string) => `${t[0].toLowerCase()}${t.slice(1)}`;

/** The weight under a lift: the suggested start, or the last logged sets once the block has them. Then its rule. */
function LoadLine({ item, latest }: { item: Item; latest: LatestMap }) {
  if (!item.load) return null;
  const load = LOADS[item.load];
  const last = latest[item.load];
  const strong = "font-bold text-[color:var(--arena-panel-ink)]";
  const rule = (
    <Rule
      text={load.holds ? `${load.then}.` : `Goes up: ${lowerFirst(load.then)}.`}
    />
  );

  if (last?.inBlock && !load.holds) {
    return (
      <>
        <span className="tnum block text-sm">
          last <strong className={strong}>{last.sets}</strong> on {last.on}
          {last.stepDue && load.step && (
            <span className="font-semibold text-[color:var(--arena-orange-text)]">
              {" "}
              · up next: {load.step}
            </span>
          )}
        </span>
        {rule}
      </>
    );
  }
  return (
    <>
      <span className="tnum block text-sm">
        <strong className={strong}>{load.start}</strong>
        {load.tail
          ? `${load.tail.startsWith(",") ? "" : " "}${load.tail}`
          : load.holds
            ? ""
            : " to start"}
        {load.guess && ", a guess"}
        {last && (
          <>
            {" "}
            · last {last.sets} on {last.on}
          </>
        )}
      </span>
      {rule}
    </>
  );
}

/** The lifts of one piece, in order. Warmups print muted and unnumbered. `dose` is the day's, for the piece's stepped item. */
export function SessionItems({
  piece,
  latest,
  wide = false,
  dose,
}: {
  piece: Piece;
  latest: LatestMap;
  wide?: boolean;
  dose?: string;
}) {
  let n = 0;
  return (
    <ol className={`divide-y ${wide ? "md:columns-2 md:gap-x-8" : ""}`}>
      {piece.items.map((item) => {
        const anim = animFor(item);
        return (
          <li
            key={item.name}
            className={`grid grid-cols-[2.75rem_1fr] items-start gap-2 py-2 ${wide ? "md:break-inside-avoid md:border-b" : ""}`}
          >
            <span className="flex flex-col items-start gap-1">
              {!item.warmup && (
                <span className="arena-display text-2xl leading-7 text-[color:var(--arena-orange-text)]">
                  {++n}
                </span>
              )}
              {anim && <ExerciseAnim id={anim} size={40} />}
            </span>
            <span className="text-[color:var(--arena-panel-ink-2)]">
              <span
                className={`font-semibold ${item.warmup ? "" : "text-[color:var(--arena-panel-ink)]"}`}
              >
                {item.name}
              </span>
              <span className="tnum block text-sm">
                {dose !== undefined &&
                item.load !== undefined &&
                item.load === piece.stepped ? (
                  <strong className="font-bold text-[color:var(--arena-panel-ink)]">
                    {dose}
                  </strong>
                ) : (
                  item.dose
                )}
              </span>
              <LoadLine item={item} latest={latest} />
              {item.alts && (
                <span className="tnum mt-1.5 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[13px] leading-snug">
                  {item.alts.map((a) => {
                    const last = a.last ? latest[a.last] : undefined;
                    return (
                      <Fragment key={a.when}>
                        <span className="flex flex-col items-start gap-0.5 font-semibold text-[color:var(--arena-panel-ink)]">
                          {a.when}
                          {a.anim && <ExerciseAnim id={a.anim} size={36} />}
                        </span>
                        <span>
                          {a.tool ? `${a.tool}: ` : ""}
                          <Emph text={a.dose} />
                          {last && (
                            <span className="block text-xs">
                              last {last.sets} on {last.on}
                            </span>
                          )}
                        </span>
                      </Fragment>
                    );
                  })}
                </span>
              )}
              {item.rule && (
                <span className="mt-1 block">
                  <Rule text={item.rule} />
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A piece as its own panel, with its note: what a day of the week strip opens to. */
export function SessionCard({
  piece,
  latest,
  wide = false,
  minutes,
}: {
  piece: Piece;
  latest: LatestMap;
  wide?: boolean;
  minutes?: number;
}) {
  return (
    <section
      className={`arena-panel flex flex-col gap-3 p-5 ${wide ? "md:col-span-2" : ""}`}
    >
      <div className="space-y-1">
        <p className="arena-eyebrow text-[color:var(--arena-orange-text)]">
          {piece.when} ·{" "}
          {minutes !== undefined ? `${minutes} min today` : piece.time}
        </p>
        <h3 className="arena-display text-3xl">{piece.name}</h3>
      </div>
      <SessionItems piece={piece} latest={latest} wide={wide} />
      {piece.note && (
        <p className="text-sm leading-relaxed text-[color:var(--arena-panel-ink-2)]">
          {piece.note}
        </p>
      )}
    </section>
  );
}
