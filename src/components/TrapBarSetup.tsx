import type { SetupCue } from "@/lib/lastStretch";

/**
 * The trap bar's setup checklist, shown under the ramp on a heavy lower's
 * card. Asked for on November 14, 2026, after film of Nov 3's 290 × 3 showed
 * the bar set about 4 in behind mid-foot and rolling forward as the first rep
 * started.
 *
 * The owner's edits, which bind: no roll check, Breath and Push the floor
 * away are the two loud ones, and the last is never called a pull. On
 * November 30, 2026 the owner rewrote the list to nine cues, adding soft
 * knees, the hinge and crushing the armpits; the earlier "no step about the
 * arms" went with it, since the armpits cue is his.
 *
 * It is built to be remembered and to wind the lifter up, by request:
 *  - nine cues in three groups of three, because three is easy to hold. The
 *    first group gets into the bar, the second locks the top half to it, the
 *    third is the sequence that fires the rep: the chest and slack first, then
 *    the breath, so the brace is taken in the position the rep starts from.
 *  - each cue is the words said in the head, so reading the titles top to
 *    bottom is the whole routine.
 *  - the type gets heavier toward the last cue, which is the only one with the
 *    card's colours turned over. It is worded as a push at the floor, an
 *    outside target, which is the kind of cue that produces force.
 *  - the line above it is a set already in the log, as proof.
 *
 * It lays out by its own width (`.setup` in `iron.css`): one column beside a
 * day's plan, and on a wide card the picture beside the three groups, with the
 * last cue a band across the foot.
 *
 * Nothing here is clickable or saves anything: this page's ticks are derived
 * from the log, and a checklist that kept its own ticks would be a second
 * writer. The colours are the nav's, so no macro or status colour is borrowed.
 */

type Cue = { cue: string; detail: string };

const STAND: Cue[] = [
  {
    cue: "Laces on the line",
    detail:
      "Feet hip width, the same gap to each handle. The middle of your laces level with the middle of the handles. Not your ankles: that is too far forward.",
  },
  {
    cue: "Soft knees",
    detail: "Unlock them before anything moves. Never snapped back, here or at the top of a rep.",
  },
  {
    cue: "Hinge",
    detail:
      "Hips back, then sit down into the bar: bend the knees a little more than feels natural, so the legs take the lift and the back holds. Flat back from head to hips.",
  },
];

const LOCK: Cue[] = [
  { cue: "Squeeze", detail: "The middle of each handle, both hands the same. Crush them." },
  { cue: "Chin tucked", detail: "Eyes on the floor, two metres ahead." },
  {
    cue: "Crush the armpits",
    detail: "Arms straight, pull them into your sides. The bar stays close and the back stays flat.",
  },
];

const GO: (Cue & { loud?: boolean })[] = [
  {
    cue: "Chest up. Click. Click.",
    detail: "Lift the chest and take the slack out gently through both clicks. Tight and quiet.",
  },
  {
    cue: "Breath",
    detail: "A big one, into the belt, slack still held. Brace hard, as if for a punch. Hold one second.",
    loud: true,
  },
];

const GROUPS: { label: string; from: number; cues: (Cue & { loud?: boolean })[] }[] = [
  { label: "Stand", from: 1, cues: STAND },
  { label: "Lock", from: 4, cues: LOCK },
  { label: "Go", from: 7, cues: GO },
];

const iron = "var(--nav-bg)";
const chalk = "var(--nav-on-bg)";
const dust = "var(--nav-ink)";

/** Looking down at the bar: hands and laces on one line. */
function Stance() {
  return (
    <svg
      viewBox="0 0 300 200"
      role="img"
      aria-label="The hex bar from above. Both feet inside it, hip width, toes forward, with the middle of each foot on the line that runs through the middle of both handles and both sleeves."
      
    >
      {/* plates and sleeves */}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? "translate(300 0) scale(-1 1)" : undefined}>
          <rect x="5" y="58" width="11" height="84" rx="2" fill={dust} opacity="0.55" />
          <rect x="18" y="66" width="8" height="68" rx="2" fill={dust} opacity="0.4" />
          <line x1="26" y1="100" x2="62" y2="100" stroke={dust} strokeWidth="7" />
          {/* handle, with the part to hold */}
          <line x1="92" y1="62" x2="92" y2="138" stroke={dust} strokeWidth="4" strokeLinecap="round" />
          <line x1="92" y1="84" x2="92" y2="116" stroke={chalk} strokeWidth="9" strokeLinecap="round" />
        </g>
      ))}
      {/* the frame */}
      <polygon
        points="62,100 104,46 196,46 238,100 196,154 104,154"
        fill="none"
        stroke={dust}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* feet, toes up the page */}
      {[125, 175].map((x) => (
        <g key={x}>
          <path
            d={`M ${x - 8} 125 Q ${x - 8} 132 ${x} 132 Q ${x + 8} 132 ${x + 8} 125 L ${x + 11} 86 Q ${x + 12} 68 ${x} 68 Q ${x - 12} 68 ${x - 11} 86 Z`}
            fill={chalk}
            fillOpacity="0.16"
            stroke={chalk}
            strokeWidth="2"
          />
          {[90, 100, 110].map((y) => (
            <line
              key={y}
              x1={x - 5}
              y1={y}
              x2={x + 5}
              y2={y}
              stroke={chalk}
              strokeWidth={y === 100 ? 2.5 : 1.25}
              opacity={y === 100 ? 1 : 0.6}
            />
          ))}
        </g>
      ))}
      {/* the line, and the four points that sit on it */}
      <line x1="28" y1="100" x2="272" y2="100" stroke={chalk} strokeWidth="1.5" strokeDasharray="5 4" />
      {[92, 125, 175, 208].map((x) => (
        <circle key={x} cx={x} cy="100" r="4.5" fill={chalk} stroke={iron} strokeWidth="1.5" />
      ))}
      <g fill={dust} fontSize="12" fontWeight="600" letterSpacing="0.6" textAnchor="middle">
        <text x="150" y="30">FRONT</text>
        <path d="M 150 5 l 6 9 h -12 z" />
        <text x="84" y="176">HAND</text>
        <text x="150" y="176">LACES</text>
        <text x="216" y="176">HAND</text>
      </g>
      <text
        x="150"
        y="194"
        fill={chalk}
        fontSize="12.5"
        fontWeight="700"
        letterSpacing="0.6"
        textAnchor="middle"
      >
        FOUR IN A ROW
      </text>
    </svg>
  );
}

/** One cue: the words said in the head, and what they stand for. */
function Step({ n, cue, detail, loud = false }: Cue & { n: number; loud?: boolean }) {
  return (
    <li data-loud={loud || undefined}>
      <span className="setup-n tnum">{n}</span>
      <div>
        <p className="setup-cue">{loud ? <strong>{cue}</strong> : cue}</p>
        <p>{detail}</p>
      </div>
    </li>
  );
}

export function TrapBarSetup({ setup }: { setup: SetupCue }) {
  const { top, best } = setup;
  const proof = !best
    ? undefined
    : best.weight < top
      ? `${best.weight} × ${best.reps} is done.`
      : `You have done ${best.weight} × ${best.reps}.`;

  return (
    <div className="setup">
      <div className="setup-in">
        <div className="setup-look">
          <p>Before every set</p>
          <p className="setup-proof">
            {proof && <span>{proof}</span>}
            <span>
              On the bar: <span className="tnum">{top}</span>.
            </span>
          </p>
          <Stance />
        </div>

        <div className="setup-groups">
          {GROUPS.map((g) => (
            <section key={g.label}>
              <p className="setup-group">{g.label}</p>
              <ol start={g.from}>
                {g.cues.map((c, i) => (
                  <Step key={c.cue} n={g.from + i} {...c} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>

      <div className="setup-push">
        <span className="setup-n tnum">9</span>
        <p className="setup-cue">
          <strong>Push the floor away</strong>
        </p>
        <p>
          Everything you have, straight down. Hips and shoulders rise together. Stand tall, knees
          soft, no lean back.
        </p>
      </div>

      <div className="setup-rep">
        <p>
          <span>Every rep: </span>
          Click. Click. <span>›</span> Breath <span>›</span> Push
        </p>
        <p>
          <span>On the way down: </span>
          Stay braced
        </p>
        <p>
          Hips back first, bar close, belly tight the whole way. Need air? A short sip at the top,
          brace kept, never mid-descent. Set it down on the same spot and let it settle first.
        </p>
      </div>
    </div>
  );
}
