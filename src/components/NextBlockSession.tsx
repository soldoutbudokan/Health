import {
  LOADS,
  deloadOf,
  leadSlot,
  pieceById,
  slotMinutes,
  type Alt,
  type Item,
  type Kit,
  type LatestKey,
  type Piece,
  type PieceKind,
  type Slot,
} from "@/data/nextBlock";
import type { Latest } from "@/lib/nextBlockCalendar";
import type { RampStep } from "@/lib/lastStretch";
import { animFor, type AnimId } from "@/data/exerciseAnims";
import { ExerciseAnim } from "@/components/ExerciseAnim";
import { TrapBarSetup } from "@/components/TrapBarSetup";
import { typeset } from "@/lib/labels";
import { Caret } from "./Marks";

/**
 * One session of the next block, as the week table and the calendar both print
 * it. No hooks and no state, so the server page and the client calendar share
 * it.
 *
 * It is read standing up, between sets, so every lift is set the same way: the
 * number to load first, at the left edge, then the lift, then sets and reps,
 * then the last time. A phone's column and a desktop card's third are about the
 * same width, so there is one lift and it is only laid out in one, two or three
 * of them. Rebuilt on December 22, 2026, when the weight was the last thing the
 * eye reached and Thursday ran to three and a half screens.
 *
 * Every lift carries a suggested weight, asked for on December 15, 2026. It is
 * the start in `LOADS` until the lift is logged inside the block, and the last
 * logged weight after that. A lift that holds keeps its number. The rule under
 * it was asked for the same day, when the calendar showed no progression.
 * `latest` is read from `data/workouts.csv` on the build machine.
 */

export type LatestMap = Partial<Record<LatestKey, Latest>>;

/** What the trap bar's row reads from the log and the plate table. */
export interface HeavyExtras {
  ramp?: RampStep[];
  /** The same on a deload. */
  light?: RampStep[];
  best?: { weight: number; reps: number };
}

const HUE: Record<PieceKind, "heavy" | "gym" | "cardio"> = {
  heavy: "heavy",
  bench: "gym",
  jump: "gym",
  cardio: "cardio",
  joint: "cardio",
};

/** Three colours for five kinds: jumps and chest are both gym work, and a joint block rides along. */
export function hueOf(slots: Slot[], lead?: Slot["id"]): "heavy" | "gym" | "cardio" | "off" {
  const s = leadSlot(slots, lead);
  return s ? HUE[pieceById(s.id).kind] : "off";
}

const lowerFirst = (t: string) => (/^(Zone|BC)/.test(t) ? t : `${t[0].toLowerCase()}${t.slice(1)}`);
const upperFirst = (t: string) => `${t[0].toUpperCase()}${t.slice(1)}`;
/** "4 × 3" with hair spaces, to stand where a weight does. */
const tight = (t: string) => t.replace(/ × /g, "\u200a×\u200a");

/** "20.5 a side" as a figure and its unit. A start in words, "Bodyweight" or "By feel", has no figure. */
function parts(start: string): { n: string; unit: string } | undefined {
  const m = /^(\d+(?:\.\d+)?)\s*(.*)$/.exec(start);
  return m ? { n: m[1], unit: `lb ${m[2]}`.trim() } : undefined;
}

/** A figure as a deload takes it, with the one it came down from if the kit has anything lighter that close. */
function lighter(n: string | undefined, kit: Kit | undefined, deload: boolean | undefined): { n?: string; from?: string } {
  if (!deload || n === undefined || kit === undefined) return { n };
  const less = `${deloadOf(Number(n), kit)}`;
  return less === n ? { n } : { n: less, from: n };
}

/** The number to load, and the small print that goes with it. */
function loadOf(item: Item, latest: LatestMap, deload?: boolean) {
  if (!item.load) return undefined;
  const load = LOADS[item.load];
  const last = latest[item.load];
  const start = parts(load.start);
  const lead = last?.inBlock === true && !load.holds;
  const goesUp =
    load.step && load.sets && load.top ? `${load.step} at ${load.sets} × ${load.top}` : lowerFirst(load.then);

  return {
    ...lighter(lead ? (last.top ?? start?.n) : start?.n, load.kit, deload),
    unit: start?.unit,
    word: start ? undefined : lowerFirst(load.start),
    due: lead && last.stepDue ? load.step : undefined,
    last: last ? `Last ${last.sets}, ${last.on}.` : start && load.guess ? GUESS : undefined,
    holds: load.holds,
    // "Holds" says that the last sets are the next ones, so without any it says nothing.
    rule: load.holds ? (last || load.then !== "Holds" ? `${load.then}.` : undefined) : `Goes up: ${goesUp}.`,
  };
}

const GUESS = "A guess, never logged.";

/** The left column: the number, its unit and the figure under them. A lift with no number has the figure alone. */
function Lead({ n, from, unit, anim }: { n?: string; from?: string; unit?: string; anim?: AnimId }) {
  return (
    <div className="nb-lift-n">
      {n && (
        <p>
          <span className="nb-fig">{n}</span>
          {unit && <span className="nb-unit">{unit}</span>}
          {from && <span className="nb-less">from {from}</span>}
        </p>
      )}
      {anim && <ExerciseAnim id={anim} size={n ? 44 : 56} />}
    </div>
  );
}

function Dose({ dose, cue }: { dose: string; cue?: string }) {
  return (
    <p className="nb-dose">
      <b>{typeset(dose)}</b>
      {cue && typeset(`, ${cue}`)}
    </p>
  );
}

function Lift({ item, latest, deload }: { item: Item; latest: LatestMap; deload?: boolean }) {
  const w = loadOf(item, latest, deload);
  // The trap bar's dose names its own weight: "150 × 5, then 240 × 5".
  const dose = w?.from ? item.dose.replace(`${w.from} ×`, `${w.n} ×`) : item.dose;
  return (
    <>
      <Lead n={w?.n} from={w?.from} unit={w?.unit} anim={animFor(item)} />
      <div className="nb-lift-what">
        <strong>{item.name}</strong>
        <Dose dose={dose} cue={[w?.word === "bodyweight" && w.word, item.cue].filter(Boolean).join(", ") || undefined} />
        <div className="nb-small">
          {w?.holds && (w.last || w.rule) && <p>{typeset([w.last, w.rule].filter(Boolean).join(" "))}</p>}
          {w && !w.holds && w.last && <p>{typeset(w.last)}</p>}
          {w && !w.holds && !deload && (w.due ? <p className="nb-up">Go up: {typeset(w.due)}.</p> : <p>{typeset(w.rule!)}</p>)}
          {item.alts?.map((a) => <StandIn key={a.when} alt={a} latest={latest} deload={deload} />)}
        </div>
      </div>
    </>
  );
}

/** The lift that stands in when a station is taken. */
function StandIn({ alt, latest, deload }: { alt: Alt; latest: LatestMap; deload?: boolean }) {
  const last = alt.last && latest[alt.last];
  const start = parts(alt.sets[0].weight)!;
  const w = { ...start, ...lighter(start.n, alt.kit, deload) };
  return (
    <p className="nb-stand">
      {typeset(
        `${alt.when}? ${alt.tool}, ${alt.sets[0].reps} at ${w.n} ${w.unit}.${last ? ` Last ${last.sets}, ${last.on}.` : ""}`,
      )}
    </p>
  );
}

/**
 * The press, as the station it is: one lift, on whichever of the three tools is
 * free, each with its own numbers. Monday's top set and back-offs are two
 * weights on one tool.
 */
function Press({ item, latest, deload }: { item: Item; latest: LatestMap; deload?: boolean }) {
  return (
    <section className="nb-station nb-press">
      <div className="nb-press-head">
        <strong>{item.name}</strong>
        <Dose dose={item.dose} cue={item.cue} />
      </div>
      <ol className="nb-grid">
        {item.alts!.map((a) => {
          const last = a.last && latest[a.last];
          const [first, then] = a.sets.map((s) => {
            const w = parts(s.weight)!;
            return { ...w, ...lighter(w.n, a.kit, deload), reps: s.reps };
          });
          return (
            <li key={a.when} className="nb-lift">
              <Lead n={first.n} from={first.from} unit={first.unit} anim={a.anim} />
              <div className="nb-lift-what">
                <strong>{a.when}</strong>
                {then && (
                  <p className="nb-dose">
                    <b>{first.reps}</b>, then {typeset(`${then.reps} at ${then.n}`)}
                  </p>
                )}
                <div className="nb-small">
                  {a.setup && <p>{typeset(a.setup)}.</p>}
                  {a.guess && !last?.inBlock && <p>{a.guess}.</p>}
                  {last && <p>{typeset(`Last ${last.sets}, ${last.on}.`)}</p>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {item.rule && !deload && <p className="nb-small">{typeset(item.rule)}</p>}
    </section>
  );
}

/** What goes on each side of the bar, drawn as it goes on. */
function Plates({ step }: { step: RampStep }) {
  const plates = step.perSide.split(" + ").map(Number);
  return (
    <p className="nb-plates" aria-label={`${step.weight} × ${step.reps}: ${step.perSide} a side`}>
      <b>{typeset(`${step.weight} × ${step.reps}`)}</b>
      <span aria-hidden="true">
        {plates.map((p, i) => (
          <i key={i} style={{ height: `${1 + p / 32}rem` }}>
            {p}
          </i>
        ))}
      </span>
    </p>
  );
}

/** The trap bar's plates for the warmup set and the work set, beside the lift. */
function TrapPlates({ ramp }: { ramp: RampStep[] }) {
  return (
    <div className="nb-trap-plates">
      <p className="nb-small">On each side of the 60 lb bar</p>
      {ramp.map((r) => (
        <Plates key={r.label} step={r} />
      ))}
    </div>
  );
}

/** The setup checklist, a tap away under the heavy day. The words are the owner's; the type is the page's. */
function BarSetup({ top, best }: { top: number; best: HeavyExtras["best"] }) {
  return (
    <details className="nb-setup">
      <summary>
        Set up the trap bar
        <Caret className="nb-caret" size={16} />
      </summary>
      <p className="nb-small">
        Capped at 240 since Dec 14, to keep the movement without chasing the number. Two or three minutes after
        the warmup set, then five easy reps. With no belt the breath goes into the belly. Stop at the first rep
        that changes shape, and leave the bar alone on a day the back isn&rsquo;t quiet.
      </p>
      <TrapBarSetup setup={{ top, best }} />
    </details>
  );
}

/** The lifts of one piece by station, a pair joined by a bracket. */
function Lifts({ piece, latest, deload, heavy }: { piece: Piece; latest: LatestMap; deload?: boolean; heavy?: HeavyExtras }) {
  const warm = piece.items.filter((i) => i.warmup);
  const press = piece.items.find((i) => !i.load && i.alts);
  const lifts = piece.items.filter((i) => !i.warmup && i !== press);

  // A station's heading opens a list, and a pair is two lifts in one item of it.
  const stations: { name?: string; sets: Item[][] }[] = [];
  for (const i of lifts) {
    if (stations.length === 0 || i.station) stations.push({ name: i.station, sets: [] });
    const { sets } = stations[stations.length - 1];
    if (i.paired) sets[sets.length - 1].push(i);
    else sets.push([i]);
  }
  const alone = stations.length === 1;
  const ramp = deload ? heavy?.light : heavy?.ramp;
  const list = (sets: Item[][]) =>
    sets.map((s) =>
      s.length === 1 ? (
        <li key={s[0].name} className="nb-lift" data-lift={s[0].load}>
          <Lift item={s[0]} latest={latest} deload={deload} />
          {s[0].load === "trapBar" && ramp && <TrapPlates ramp={ramp} />}
        </li>
      ) : (
        <li key={s[0].name} className="nb-pair">
          <ol>
            {s.map((i) => (
              <li key={i.name} className="nb-lift">
                <Lift item={i} latest={latest} deload={deload} />
              </li>
            ))}
          </ol>
        </li>
      ),
    );

  return (
    <>
      {warm.map((i) => (
        <p key={i.name} className="nb-warm">
          {i.anim && <ExerciseAnim id={i.anim} size={36} />}
          <span>
            {typeset(i.name)}, {typeset(i.dose)}
          </span>
        </p>
      ))}
      {press && <Press item={press} latest={latest} deload={deload} />}
      {stations.some((s) => s.sets.some((x) => x.length > 1)) && (
        <p className="nb-small nb-pairs">A bracket joins a pair: back and forth, with a minute between rounds.</p>
      )}
      {alone ? (
        <ol className="nb-grid">{list(stations[0].sets)}</ol>
      ) : (
        <div className="nb-grid nb-stations">
          {stations.map((s) => (
            <section key={s.name} className="nb-station">
              <h5>{s.name}</h5>
              <ol>{list(s.sets)}</ol>
            </section>
          ))}
        </div>
      )}
      {ramp && piece.id === "H" && <BarSetup top={ramp[ramp.length - 1].weight} best={heavy?.best} />}
    </>
  );
}

/** The pace to beat, in the third of the card beside what it is for. */
function Pace({ lines }: { lines: string[] }) {
  return (
    <div className="nb-pace">
      <strong>Pace challenge</strong>
      {lines.map((l) => (
        <p key={l}>{typeset(l)}</p>
      ))}
    </div>
  );
}

/** A day's intervals: the efforts where a lift has its weight. */
function Intervals({ piece, slot }: { piece: Piece; slot: Slot }) {
  const [bike, between] = piece.items;
  const [, efforts, unit] = /^(\d+ × \d+) (min)/.exec(slot.dose ?? "") ?? [];
  return (
    <div className="nb-grid">
      <div className="nb-lift">
        <Lead n={efforts && tight(efforts)} unit={unit} anim="bike" />
        <div className="nb-lift-what">
          <strong>{slot.house ? "Bike at the house" : bike.name}</strong>
          <Dose dose={efforts ? upperFirst(slot.effort ?? bike.cue!) : bike.dose} cue={efforts ? undefined : bike.cue} />
          <p className="nb-small">{typeset(`${slot.between !== undefined ? `${slot.between} min` : between.dose} easy between.`)}</p>
        </div>
      </div>
      {slot.challenge && <Pace lines={slot.challenge.ride} />}
    </div>
  );
}

/** Zone 2: the run first where the day has one, then the rest of the minutes on any one machine. */
function Zone2({ piece, slot, dated }: { piece: Piece; slot: Slot; dated: boolean }) {
  const run = piece.items.find((i) => i.load === piece.stepped)!;
  const machines = piece.items.filter((i) => i !== run);
  const rest = slot.minutes !== undefined ? slot.minutes - (slot.run ?? 0) : undefined;
  return (
    <>
      {(slot.run !== undefined || !dated) && (
        <div className="nb-lift nb-run-row">
          <Lead n={slot.run !== undefined ? `${slot.run}` : undefined} unit="min" anim={animFor(run)} />
          <div className="nb-lift-what">
            <strong>{run.name}</strong>
            <Dose dose={slot.dose ?? run.dose} cue={slot.dose ? undefined : run.cue} />
            <div className="nb-small">
              {slot.challenge?.run && <p>{slot.challenge.run}</p>}
              {slot.runNote && <p>{typeset(slot.runNote)}</p>}
            </div>
          </div>
        </div>
      )}
      {slot.house ? (
        <div className="nb-grid">
          <div className="nb-lift">
            <Lead n={`${rest}`} unit="min" anim="bike" />
            <div className="nb-lift-what">
              <strong>Bike at the house</strong>
              <Dose dose="Easy enough to talk in full sentences" />
            </div>
          </div>
          {slot.challenge && <Pace lines={slot.challenge.ride} />}
        </div>
      ) : (
        <>
          <p className="nb-any">
            {slot.run !== undefined ? `Then ${rest} minutes` : rest !== undefined ? `${rest} minutes` : "The rest"}, on any
            one of these
          </p>
          <ol className="nb-grid">
            {machines.map((i) => (
              <li key={i.name} className="nb-lift">
                <Lead anim={animFor(i)} />
                <div className="nb-lift-what">
                  <strong>{i.name}</strong>
                  <Dose dose={i.dose} cue={i.cue} />
                </div>
              </li>
            ))}
          </ol>
          {slot.challenge && <Pace lines={slot.challenge.ride} />}
        </>
      )}
    </>
  );
}

/**
 * One session of a day, a band across the card. `dated` is a calendar day's,
 * whose minutes are already at the head of its card; the week table's is the
 * template, with its time and its note.
 */
export function Part({
  slot,
  latest,
  heavy,
  deload,
  dated = false,
  id,
}: {
  slot: Slot;
  latest: LatestMap;
  heavy?: HeavyExtras;
  deload?: boolean;
  dated?: boolean;
  id?: string;
}) {
  const piece = pieceById(slot.id);
  return (
    <section id={id} className="nb-part">
      <header>
        <h4>{piece.name}</h4>
        {!dated && <span>{slot.minutes !== undefined ? `${slot.minutes} min` : piece.time}</span>}
      </header>
      {slot.id === "Z" ? (
        <Zone2 piece={piece} slot={slot} dated={dated} />
      ) : slot.id === "I" ? (
        <Intervals piece={piece} slot={slot} />
      ) : (
        <Lifts piece={piece} latest={latest} deload={deload} heavy={heavy} />
      )}
      {!dated && piece.note && <p className="nb-part-note">{typeset(piece.note)}</p>}
    </section>
  );
}

/** The sessions of a day in order, each a link down to its band, with its minutes. */
export function PartLinks({ slots, prefix }: { slots: Slot[]; prefix: string }) {
  if (slots.length < 2) return null;
  return (
    <ol className="nb-links">
      {slots.map((s, i) => (
        <li key={`${s.id}-${i}`}>
          <a href={`#${prefix}-${s.id}`}>
            <b>{slotMinutes(s)}</b> min
            <span>{pieceById(s.id).short}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}
