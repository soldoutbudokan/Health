/**
 * The little stick figures beside each exercise on a `/next-block` card,
 * asked for on December 15, 2026 as "a fun little addition". Each is a side
 * view in a 48 × 48 box with the floor at y = 44: a figure of eleven joints,
 * a few keyframe poses it moves between, and the kit it uses. They are
 * drawings to recognise a lift by, not form instruction.
 *
 * `ExerciseAnim` renders them as SVG with SMIL `<animate>`, no script, so
 * they still move in the snapshot.
 */

export type P = [number, number];

/** F is the limb nearer the viewer, B the far one, drawn fainter. Arms hang from `neck`, legs from `hip`. */
export interface Pose {
  head: P;
  neck: P;
  hip: P;
  elbowF: P;
  handF: P;
  elbowB: P;
  handB: P;
  kneeF: P;
  footF: P;
  kneeB: P;
  footB: P;
}

export type Joint = keyof Pose;

/**
 * Kit. `line`, `circle` and `rect` stay put: a bench, a machine, a step.
 * The others ride a joint: `disc` is a plate or dumbbell seen end on,
 * `bar` a short line given as two offsets from the joint, and `cable` a
 * line from a fixed point to the joint. `soft` draws it in the muted grey
 * of furniture; without it the kit is orange, the thing being moved.
 */
export type Prop =
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; soft?: boolean }
  | { t: "circle"; cx: number; cy: number; r: number; soft?: boolean; fill?: boolean }
  | { t: "rect"; x: number; y: number; w: number; h: number; soft?: boolean }
  | { t: "disc"; at: Joint; r: number; dx?: number; dy?: number }
  | { t: "bar"; at: Joint; dx1: number; dy1: number; dx2: number; dy2: number }
  | { t: "cable"; at: Joint; x: number; y: number };

export interface Anim {
  /** Two to four keyframes. */
  frames: Pose[];
  /** Seconds for one full loop. */
  dur: number;
  /** `pingpong` plays the frames out and back, the default; `cycle` runs them round, for pedalling and running. */
  loop?: "pingpong" | "cycle";
  props?: Prop[];
}
