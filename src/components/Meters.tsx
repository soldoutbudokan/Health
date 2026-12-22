import { round, type MicroTotal } from "@/lib/nutrition";
import { Check } from "@/components/Marks";

/**
 * A single ratio against a limit is a meter, not a chart. Two of them lead the
 * dashboard: calories against a target, protein against a band.
 */

const SIZE = 200;
const STROKE = 23;
const R = (SIZE - STROKE) / 2;
const LAP = 2 * Math.PI * R;
const MID = SIZE / 2;

/** A stretch of the ring, from and to as fractions of a lap, clockwise from the top. Square ends: a rounded one closed a ring that was 4% short. */
function Arc({ from, to, color, grow = 0 }: { from: number; to: number; color: string; grow?: number }) {
  if (to <= from) return null;
  return (
    <circle
      cx={MID}
      cy={MID}
      r={R}
      fill="none"
      stroke={color}
      strokeWidth={STROKE + grow}
      strokeDasharray={`${LAP * (to - from)} ${LAP}`}
      strokeDashoffset={-LAP * from}
      transform={`rotate(-90 ${MID} ${MID})`}
      className="dial-arc"
    />
  );
}

/**
 * Past the target the ring starts a second lap over the first, cut away from it
 * by a sliver of the board. The overrun was a thin arc in red on orange until
 * December 22, 2026, at 1.24:1.
 */
function Ring({
  value,
  color,
  over,
  bandEnd,
  children,
  label,
}: {
  /** 0–1+, a fraction of the target. */
  value: number;
  color: string;
  /** The second lap's colour. Protein past its floor is a success, calories past the goal are not. */
  over: string;
  /** Where the band stops on the second lap, and the figure printed beside it. */
  bandEnd?: { at: number; label: string };
  children?: React.ReactNode;
  label: string;
}) {
  const first = Math.max(0, Math.min(value, 1));
  const second = Math.max(0, Math.min(value - 1, 1));
  const cut = 0.011;
  const angle = bandEnd ? 2 * Math.PI * bandEnd.at - Math.PI / 2 : 0;
  const on = (r: number) => ({ x: MID + r * Math.cos(angle), y: MID + r * Math.sin(angle) });

  return (
    <div className="dial-ring">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={label}>
        <circle cx={MID} cy={MID} r={R} fill="none" stroke="var(--track)" strokeWidth={STROKE} />
        <Arc from={0} to={first} color={color} />
        {second > 0 && (
          <>
            <Arc from={0} to={Math.min(second + cut, 1)} color="var(--board)" grow={1} />
            <Arc from={0} to={second} color={over} />
            {second < 1 && (
              <line
                x1={MID}
                x2={MID}
                y1={MID - R - STROKE / 2 - 0.5}
                y2={MID - R + STROKE / 2 + 0.5}
                stroke="var(--board)"
                strokeWidth="2.5"
              />
            )}
          </>
        )}
        {bandEnd && second > 0 && (
          <>
            <line
              x1={on(R - STROKE / 2).x}
              y1={on(R - STROKE / 2).y}
              x2={on(R + STROKE / 2 + 5).x}
              y2={on(R + STROKE / 2 + 5).y}
              stroke="var(--text-primary)"
              strokeWidth="2"
            />
            <text x={on(R + STROKE / 2 + 8).x} y={on(R + STROKE / 2 + 8).y} className="dial-tick">
              {bandEnd.label}
            </text>
          </>
        )}
      </svg>
      <div className="dial-face">{children}</div>
    </div>
  );
}

/**
 * Where the day stands: `open` is the build day, with room left in it. A day
 * that is over can't have calories "left", and one with nothing logged is
 * missing data, not a miss.
 */
export type DayState = "open" | "over" | "blank";

const kcal = (n: number) => round(n).toLocaleString("en-US");

export function CalorieRing({ consumed, goal, state }: { consumed: number; goal: number; state: DayState }) {
  const remaining = goal - consumed;

  return (
    <div className="dial">
      <Ring
        value={goal > 0 ? consumed / goal : 0}
        color="var(--series-carbs)"
        over="var(--text-primary)"
        label={`Calories: ${round(consumed)} of ${goal} kcal`}
      >
        <p>Calories</p>
        <span className="fig">{state === "blank" ? "–" : kcal(consumed)}</span>
        <p>of {kcal(goal)}</p>
      </Ring>
      <p className="dial-left">
        {state === "blank" ? (
          "Not logged"
        ) : (
          <>
            <b className="fig tnum">{kcal(Math.abs(remaining))}</b> kcal{" "}
            {remaining < 0 ? "over" : state === "open" ? "left" : "under"}
          </>
        )}
      </p>
    </div>
  );
}

export function ProteinRing({
  consumed,
  min,
  max,
  state,
}: {
  consumed: number;
  min: number;
  max: number;
  state: DayState;
}) {
  // The ring closes when the target is *met*, so its circumference is the
  // band's floor and everything above runs as a second lap. Scaling it to the
  // top of the band plus headroom — which it did until August 5, 2026 — meant
  // 182 g against a 160–180 g band drew an 88% arc: a cleared goal rendering
  // as a near miss, and near-identical to a calorie ring that really was short.
  const short = min - consumed;

  return (
    <div className="dial">
      <Ring
        value={min > 0 ? consumed / min : 0}
        color="var(--series-protein)"
        over="var(--status-good)"
        bandEnd={min > 0 ? { at: Math.min((max - min) / min, 1), label: `${max}` } : undefined}
        label={`Protein: ${round(consumed, 1)} g, target ${min} to ${max} g`}
      >
        <p>Protein</p>
        <span className="fig">
          {state === "blank" ? (
            "–"
          ) : (
            <>
              {round(consumed)}
              <small>g</small>
            </>
          )}
        </span>
        <p>
          of {min}–{max}
        </p>
      </Ring>
      <p className="dial-left">
        {state === "blank" ? (
          "Not logged"
        ) : short > 0 ? (
          <>
            <b className="fig tnum">{round(short)}</b> g {state === "open" ? "to go" : "short"}
          </>
        ) : (
          <span className="dial-met">
            <Check size={16} /> {consumed > max ? `Met, ${round(consumed - max)} g past ${max}` : "Target met"}
          </span>
        )}
      </p>
    </div>
  );
}

/** Whole percentages that add up to 100: the largest remainders round up. */
function shares(parts: number[]): number[] {
  const total = parts.reduce((s, p) => s + p, 0);
  if (total <= 0) return parts.map(() => 0);
  const exact = parts.map((p) => (p / total) * 100);
  const out = exact.map(Math.floor);
  const order = exact.map((e, i) => [e - out[i], i]).sort((a, b) => b[0] - a[0]);
  const left = 100 - out.reduce((s, n) => s + n, 0);
  for (let k = 0; k < left; k++) out[order[k][1]]++;
  return out;
}

/**
 * Where the calories came from, as one bar in three parts, each named and
 * counted under it. Carbs wear a neutral: the ring above has the orange, and
 * there it means calories.
 */
export function MacroSplit({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const rows = [
    { key: "Protein", grams: protein, kcal: protein * 4, color: "var(--series-protein)" },
    { key: "Carbs", grams: carbs, kcal: carbs * 4, color: "var(--macro-carbs)" },
    { key: "Fat", grams: fat, kcal: fat * 9, color: "var(--series-fat)" },
  ];
  const total = rows.reduce((s, r) => s + r.kcal, 0);
  const pct = shares(rows.map((r) => r.kcal));

  return (
    <>
      <div className="day-split" aria-hidden="true">
        {total > 0 &&
          rows.map((r) => <span key={r.key} style={{ width: `${(r.kcal / total) * 100}%`, background: r.color }} />)}
      </div>
      <dl className="day-facts">
        {rows.map((r, i) => (
          <div key={r.key}>
            <dt>
              <i aria-hidden="true" style={{ background: r.color }} />
              {r.key}
            </dt>
            <dd>
              <span className="fig tnum">
                {round(r.grams)}
                <small>g</small>
              </span>
              <span className="tnum">{pct[i]}%</span>
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/**
 * Fiber against its target, with sugar and sodium alongside. Quiet by design:
 * these are logged less reliably than the macros, so a total over partial data
 * says "at least", and a day where nothing recorded a value shows a dash: a
 * blank is *not recorded*, which is not the same as zero.
 */
export function Micros({
  fiber,
  sugar,
  sodium,
  fiberGoal,
}: {
  fiber: MicroTotal;
  sugar: MicroTotal;
  sodium: MicroTotal;
  /** Undefined means the goals file sets no fiber target — shown unscored. */
  fiberGoal?: number;
}) {
  const cells = [
    { name: "Fiber", m: fiber, unit: "g", goal: fiberGoal },
    { name: "Sugar", m: sugar, unit: "g" },
    { name: "Sodium", m: sodium, unit: "mg" },
  ];

  return (
    <dl className="day-facts day-micros">
      {cells.map(({ name, m, unit, goal }) => (
        <div key={name}>
          <dt>
            {name}
            {m.recordedRows > 0 && m.recordedRows < m.totalRows && ", at least"}
          </dt>
          <dd>
            <span className="fig tnum">
              {m.recordedRows === 0 ? (
                "–"
              ) : (
                <>
                  {kcal(m.total)}
                  <small>{unit}</small>
                </>
              )}
            </span>
            {goal !== undefined && m.recordedRows > 0 && (
              <span className="tnum" style={m.total >= goal ? { color: "var(--success-text)" } : undefined}>
                of {goal}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
