import { EXERCISE_ANIMS, type AnimId } from "@/data/exerciseAnims";
import type { Anim, Joint, P, Pose, Prop } from "@/data/exerciseAnims/types";

/**
 * A stick figure doing one exercise, beside its line on a `/next-block`
 * card. SVG and SMIL only: no hooks and no script, so the server page, the
 * client calendar and the snapshot all draw the same moving figure.
 *
 * Each does a rep and stands still for a moment before the next, and no two
 * start together, so a page of a dozen reads as print with something moving in
 * it. `StillFigures` stops the ones off the screen.
 */

const EASE = "0.45 0 0.55 1";
/** Seconds between reps. */
const REST = 2;

/** The order the frames play in: out and back, or twice round. Ends where it starts. */
function sequence(anim: Anim): Pose[] {
  const f = anim.frames;
  if (anim.loop === "cycle") return [...f, ...f, f[0]];
  return [...f, ...f.slice(0, -1).reverse()];
}

function Animate({
  attr,
  vals,
  dur,
  begin,
  linear,
}: {
  attr: string;
  vals: number[];
  dur: number;
  begin: number;
  linear: boolean;
}) {
  if (vals.every((v) => v === vals[0])) return null;
  const n = vals.length - 1;
  const all = dur + REST;
  return (
    <animate
      attributeName={attr}
      values={[...vals, vals[n]].join(";")}
      keyTimes={[...vals.map((_, i) => ((i / n) * (dur / all)).toFixed(4)), 1].join(";")}
      dur={`${all}s`}
      begin={`${begin}s`}
      repeatCount="indefinite"
      {...(linear ? {} : { calcMode: "spline", keySplines: Array.from({ length: n + 1 }, () => EASE).join(";") })}
    />
  );
}

export function ExerciseAnim({
  id,
  size = 40,
  className = "",
}: {
  id: AnimId;
  size?: number;
  className?: string;
}) {
  const anim: Anim | undefined = EXERCISE_ANIMS[id];
  if (!anim) return null;
  const seq = sequence(anim);
  const linear = anim.loop === "cycle";
  const dur = linear ? anim.dur * 2 : anim.dur;
  // Each lift starts at its own moment in the first three seconds.
  const begin = ([...id].reduce((n, c) => n + c.charCodeAt(0), 0) % 13) / 4;
  const at = (j: Joint, dx = 0, dy = 0): P[] =>
    seq.map((p) => [p[j][0] + dx, p[j][1] + dy]);
  const fixed = (x: number, y: number): P[] => seq.map(() => [x, y]);

  const line = (key: string, a: P[], b: P[], cls: string) => (
    <line
      key={key}
      x1={a[0][0]}
      y1={a[0][1]}
      x2={b[0][0]}
      y2={b[0][1]}
      className={cls}
    >
      <Animate attr="x1" vals={a.map((p) => p[0])} dur={dur} begin={begin} linear={linear} />
      <Animate attr="y1" vals={a.map((p) => p[1])} dur={dur} begin={begin} linear={linear} />
      <Animate attr="x2" vals={b.map((p) => p[0])} dur={dur} begin={begin} linear={linear} />
      <Animate attr="y2" vals={b.map((p) => p[1])} dur={dur} begin={begin} linear={linear} />
    </line>
  );
  const circle = (key: string, c: P[], r: number, cls: string) => (
    <circle key={key} cx={c[0][0]} cy={c[0][1]} r={r} className={cls}>
      <Animate attr="cx" vals={c.map((p) => p[0])} dur={dur} begin={begin} linear={linear} />
      <Animate attr="cy" vals={c.map((p) => p[1])} dur={dur} begin={begin} linear={linear} />
    </circle>
  );
  const limb = (key: string, a: Joint, b: Joint, cls: string) =>
    line(key, at(a), at(b), cls);

  const prop = (p: Prop, i: number) => {
    const key = `p${i}`;
    switch (p.t) {
      case "line":
        return line(
          key,
          fixed(p.x1, p.y1),
          fixed(p.x2, p.y2),
          p.soft ? "ex-soft" : "ex-kit",
        );
      case "circle":
        return circle(
          key,
          fixed(p.cx, p.cy),
          p.r,
          `${p.soft ? "ex-soft" : "ex-kit"}${p.fill ? " ex-fill" : ""}`,
        );
      case "rect":
        return (
          <rect
            key={key}
            x={p.x}
            y={p.y}
            width={p.w}
            height={p.h}
            rx={1}
            className={p.soft ? "ex-soft" : "ex-kit"}
          />
        );
      case "disc":
        return circle(key, at(p.at, p.dx, p.dy), p.r, "ex-kit ex-fill");
      case "bar":
        return line(
          key,
          at(p.at, p.dx1, p.dy1),
          at(p.at, p.dx2, p.dy2),
          "ex-kit",
        );
      case "cable":
        return line(key, fixed(p.x, p.y), at(p.at), "ex-cable");
    }
  };

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`ex-anim ${className}`}
      aria-hidden="true"
    >
      <line x1={2} y1={45.2} x2={46} y2={45.2} className="ex-floor" />
      {(anim.props ?? []).filter((p) => "soft" in p && p.soft).map(prop)}
      {limb("lb1", "hip", "kneeB", "ex-far")}
      {limb("lb2", "kneeB", "footB", "ex-far")}
      {limb("ab1", "neck", "elbowB", "ex-far")}
      {limb("ab2", "elbowB", "handB", "ex-far")}
      {limb("torso", "neck", "hip", "ex-body")}
      {limb("lf1", "hip", "kneeF", "ex-body")}
      {limb("lf2", "kneeF", "footF", "ex-body")}
      {circle("head", at("head"), 3.6, "ex-body ex-head")}
      {limb("af1", "neck", "elbowF", "ex-body")}
      {limb("af2", "elbowF", "handF", "ex-body")}
      {(anim.props ?? []).filter((p) => !("soft" in p && p.soft)).map(prop)}
    </svg>
  );
}
