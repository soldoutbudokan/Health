import type { Anim } from "./types";

export const LOWER = {
  /** Rear foot up on a bench, a dumbbell in each hand, straight down and up. */
  splitSquat: {
    dur: 2.6,
    frames: [
      { head: [20, 9], neck: [20, 14], hip: [21, 27], elbowF: [20, 21], handF: [20, 28], elbowB: [21, 21], handB: [21, 28], kneeF: [17, 35], footF: [15, 44], kneeB: [28, 35], footB: [36, 33] },
      { head: [19, 16], neck: [19.5, 21], hip: [22, 33.5], elbowF: [19.5, 28], handF: [19.5, 35], elbowB: [20.5, 28], handB: [20.5, 35], kneeF: [12, 34], footF: [15, 44], kneeB: [28, 41], footB: [36, 33] },
    ],
    props: [
      { t: "rect", x: 33, y: 34, w: 11, h: 3, soft: true },
      { t: "line", x1: 35, y1: 37, x2: 35, y2: 44, soft: true },
      { t: "line", x1: 42, y1: 37, x2: 42, y2: 44, soft: true },
      { t: "disc", at: "handF", r: 2.2, dy: 1.5 },
    ],
  },
  /** Reclined on the sled seat, knees coming to the chest, then the plate pushed away short of lockout. */
  legPress: {
    dur: 2.6,
    frames: [
      { head: [9.7, 17.9], neck: [12.4, 22.1], hip: [19.5, 33], elbowF: [16.6, 27.7], handF: [21, 33.5], elbowB: [17, 27.4], handB: [22, 33], kneeF: [16.2, 24.6], footF: [25.2, 25.4], kneeB: [17.7, 24.2], footB: [26.4, 26.3] },
      { head: [9.7, 17.9], neck: [12.4, 22.1], hip: [19.5, 33], elbowF: [16.6, 27.7], handF: [21, 33.5], elbowB: [17, 27.4], handB: [22, 33], kneeF: [22, 24.3], footF: [29.6, 19.6], kneeB: [22.8, 24.6], footB: [30.8, 20.5] },
    ],
    props: [
      { t: "line", x1: 16.5, y1: 35, x2: 8, y2: 22, soft: true },
      { t: "line", x1: 16, y1: 35.5, x2: 26, y2: 35.5, soft: true },
      { t: "line", x1: 18, y1: 35.5, x2: 18, y2: 44, soft: true },
      { t: "line", x1: 27, y1: 35.5, x2: 41, y2: 17, soft: true },
      { t: "bar", at: "footF", dx1: -2.6, dy1: -3.6, dx2: 4.2, dy2: 1.8 },
    ],
  },
  /** Standing inside the hex bar, hands at the sides: hips back and knees bent to the plates, then tall. */
  trapBar: {
    dur: 2.6,
    frames: [
      { head: [31.9, 22.2], neck: [28, 25.3], hip: [18, 33.7], elbowF: [28, 32.3], handF: [27.5, 39.2], elbowB: [27.8, 32.3], handB: [27, 39.2], kneeF: [26.9, 35], footF: [26, 44], kneeB: [26.9, 35.2], footB: [24.8, 44] },
      { head: [24.4, 8.3], neck: [24.5, 13.3], hip: [25, 26.3], elbowF: [24.5, 20.3], handF: [24.5, 27.3], elbowB: [24.3, 20.3], handB: [24.1, 27.3], kneeF: [27.1, 35.1], footF: [26, 44], kneeB: [26.5, 35.2], footB: [24.8, 44] },
    ],
    props: [
      { t: "disc", at: "handF", r: 5 },
    ],
  },
  /** Pogo hops: legs nearly straight, quick small bounces off the ankles. */
  pogo: {
    dur: 0.7,
    frames: [
      { head: [24.5, 13.7], neck: [24.4, 18], hip: [24, 29], elbowF: [23.4, 23.8], handF: [29.1, 22.3], elbowB: [22.5, 23.6], handB: [28.4, 22.6], kneeF: [25.5, 36.5], footF: [24, 44], kneeB: [24.8, 36.6], footB: [22.8, 44] },
      { head: [24.5, 7.7], neck: [24.4, 12], hip: [24, 23], elbowF: [23.4, 17.8], handF: [29.1, 16.3], elbowB: [22.5, 17.6], handB: [28.4, 16.6], kneeF: [25.5, 30.5], footF: [24, 38], kneeB: [24.8, 30.6], footB: [22.8, 38] },
    ],
  },
  /** Depth jump: step off a low box, land, and go straight back up. */
  depth: {
    dur: 1.8,
    loop: "cycle",
    frames: [
      { head: [10.7, 8.5], neck: [10.9, 12.8], hip: [11.5, 23.8], elbowF: [10.4, 18.7], handF: [11.4, 24.6], elbowB: [9.9, 18.6], handB: [10.4, 24.6], kneeF: [12.6, 31.4], footF: [12, 39], kneeB: [11.9, 31.4], footB: [10.8, 39] },
      { head: [30.8, 21.9], neck: [27.8, 24.9], hip: [21.5, 34], elbowF: [24, 29.5], handF: [18.9, 32.5], elbowB: [24.4, 29.8], handB: [19.6, 33.2], kneeF: [28.7, 36.5], footF: [27, 44], kneeB: [28.6, 36.9], footB: [25.8, 44] },
      { head: [26.5, 7.7], neck: [26.6, 12], hip: [27, 23], elbowF: [32, 9.4], handF: [36.9, 6], elbowB: [31.8, 9], handB: [36.3, 5.2], kneeF: [28.7, 30.5], footF: [27.5, 38], kneeB: [27.9, 30.6], footB: [26, 37.8] },
    ],
    props: [
      { t: "rect", x: 3.5, y: 39, w: 10.5, h: 5, soft: true },
    ],
  },
  /** Approach jump: a step in, plant, and one arm reaching for the rim. */
  approach: {
    dur: 1.8,
    loop: "cycle",
    frames: [
      { head: [14.3, 16.7], neck: [13.9, 20.6], hip: [13, 31], elbowF: [12, 25.9], handF: [13, 31.4], elbowB: [15.8, 25.9], handB: [20.7, 28.7], kneeF: [17.2, 36.8], footF: [18, 44], kneeB: [12.8, 38.2], footB: [8.5, 44] },
      { head: [28.8, 20.9], neck: [26.2, 24], hip: [21, 33], elbowF: [21.9, 27.6], handF: [17.1, 30.4], elbowB: [22.2, 28], handB: [17.7, 31.2], kneeF: [27.1, 36.8], footF: [26.5, 44], kneeB: [26.9, 37.2], footB: [24.5, 44] },
      { head: [29, 10], neck: [28.4, 14], hip: [27, 24.3], elbowF: [31.1, 9.1], handF: [33.6, 4.1], elbowB: [31.2, 18.9], handB: [30.3, 24.4], kneeF: [27.6, 31.5], footF: [25, 38.2], kneeB: [32.9, 28.4], footB: [30.4, 35.2] },
    ],
    props: [
      { t: "line", x1: 36, y1: 5, x2: 44, y2: 5, soft: true },
      { t: "line", x1: 44, y1: 4, x2: 44, y2: 14, soft: true },
    ],
  },
  /** A dumbbell in each hand at the sides: quarter dip, then a jump. */
  weightedJump: {
    dur: 1.8,
    frames: [
      { head: [23.5, 13.8], neck: [23.5, 18.1], hip: [23.5, 29.1], elbowF: [23.7, 24], handF: [23.9, 29.9], elbowB: [23.3, 24], handB: [23.1, 29.9], kneeF: [25.5, 36.5], footF: [24, 44], kneeB: [24.9, 36.6], footB: [22.8, 44] },
      { head: [26.2, 19.3], neck: [24.6, 23.3], hip: [20.5, 33.5], elbowF: [24.8, 29.2], handF: [25.1, 35.1], elbowB: [24.4, 29.2], handB: [24.2, 35.1], kneeF: [27.4, 36.7], footF: [25, 44], kneeB: [27.2, 37.2], footB: [23.8, 44] },
      { head: [24.5, 7.7], neck: [24.4, 12], hip: [24, 23], elbowF: [24.6, 17.9], handF: [24.8, 23.8], elbowB: [24.2, 17.9], handB: [24, 23.8], kneeF: [25.7, 30.5], footF: [24.5, 38], kneeB: [24.4, 30.6], footB: [23.3, 38.2] },
    ],
    props: [
      { t: "disc", at: "handF", r: 2.2, dy: 1 },
    ],
  },
  /** Lying leg curl: face down on the bench, the shins curling the pad toward the hips. */
  legCurl: {
    dur: 2.4,
    frames: [
      { head: [8.5, 29.8], neck: [13.5, 30], hip: [26.5, 30], elbowF: [14.9, 36.9], handF: [8, 38], elbowB: [15.7, 36.6], handB: [9, 38.5], kneeF: [35.5, 30], footF: [44.5, 30], kneeB: [35, 30.6], footB: [44, 30.3] },
      { head: [8.5, 29.8], neck: [13.5, 30], hip: [26.5, 30], elbowF: [14.9, 36.9], handF: [8, 38], elbowB: [15.7, 36.6], handB: [9, 38.5], kneeF: [35.5, 30], footF: [39.3, 21.8], kneeB: [35, 30.6], footB: [38.1, 22.1] },
    ],
    props: [
      { t: "rect", x: 7, y: 32.5, w: 27, h: 2.5, soft: true },
      { t: "line", x1: 10, y1: 35, x2: 10, y2: 44, soft: true },
      { t: "line", x1: 31, y1: 35, x2: 31, y2: 44, soft: true },
      { t: "disc", at: "footF", r: 2 },
    ],
  },
  /** Slow step-up: the front knee travels over the toe, up to stand on the step, then slowly down. */
  stepUp: {
    dur: 2.8,
    frames: [
      { head: [29, 15.5], neck: [28, 19.4], hip: [25.5, 29.5], elbowF: [27, 24.9], handF: [28, 30.4], elbowB: [29, 24.9], handB: [30.9, 30.2], kneeF: [32.5, 31], footF: [31, 38], kneeB: [23.8, 36.5], footB: [22, 44] },
      { head: [30.5, 9.3], neck: [30.5, 13.3], hip: [30.5, 23.7], elbowF: [30.3, 18.9], handF: [30.5, 24.5], elbowB: [30.7, 18.9], handB: [30.5, 24.5], kneeF: [31.6, 30.8], footF: [31, 38], kneeB: [29.2, 30.8], footB: [24.6, 36.3] },
    ],
    props: [
      { t: "rect", x: 27, y: 38, w: 14, h: 6, soft: true },
    ],
  },
  /** Wall tibialis raise: back on the wall, heels out in front, the toes lifting and lowering. */
  tib: {
    dur: 1.6,
    frames: [
      { head: [8.2, 10.1], neck: [8.4, 15], hip: [9.5, 28], elbowF: [9.6, 21.9], handF: [11, 28.8], elbowB: [9.1, 22], handB: [10.1, 28.9], kneeF: [19.4, 43], footF: [23.6, 43.9], kneeB: [18.4, 43], footB: [22.6, 43.9] },
      { head: [8.2, 10.1], neck: [8.4, 15], hip: [9.5, 28], elbowF: [9.6, 21.9], handF: [11, 28.8], elbowB: [9.1, 22], handB: [10.1, 28.9], kneeF: [19.4, 43], footF: [22.6, 40.2], kneeB: [18.4, 43], footB: [21.6, 40.2] },
    ],
    props: [
      { t: "line", x1: 4.5, y1: 5, x2: 4.5, y2: 44, soft: true },
    ],
  },
  /** Single-leg calf raise on a step edge: the heel drops below the step and rises high. */
  calf: {
    dur: 2.6,
    frames: [
      { head: [27.6, 12.7], neck: [27.5, 16.7], hip: [27.1, 27.1], elbowF: [28.9, 22.1], handF: [34.5, 21.7], elbowB: [28.4, 22.2], handB: [34, 22.2], kneeF: [26.8, 41.5], footF: [30.5, 40], kneeB: [27.7, 34.3], footB: [21, 36.7] },
      { head: [28.6, 8.2], neck: [28.5, 12.2], hip: [28.1, 22.6], elbowF: [28.9, 17.8], handF: [34.5, 17.2], elbowB: [28.4, 17.8], handB: [34, 17.7], kneeF: [27.8, 37], footF: [30.5, 40], kneeB: [28.8, 29.8], footB: [22, 32.3] },
    ],
    props: [
      { t: "rect", x: 29, y: 40, w: 14, h: 4, soft: true },
      { t: "line", x1: 36, y1: 12, x2: 36, y2: 40, soft: true },
    ],
  },
  /** Knee raises on the captain's chair: back on the pad, forearms on the rests, knees up to hip height. */
  kneeRaise: {
    dur: 2.4,
    frames: [
      { head: [17, 9.7], neck: [17, 14], hip: [17, 25], elbowF: [17, 19.9], handF: [22.9, 19.9], elbowB: [16.7, 19.9], handB: [22.6, 19.7], kneeF: [17.3, 32.6], footF: [17.3, 40.3], kneeB: [16.7, 32.6], footB: [16.2, 40.3] },
      { head: [17, 9.7], neck: [17, 14], hip: [17, 25], elbowF: [17, 19.9], handF: [22.9, 19.9], elbowB: [16.7, 19.9], handB: [22.6, 19.7], kneeF: [24.6, 25], footF: [26, 32.5], kneeB: [24.6, 25.8], footB: [25.1, 33.4] },
    ],
    props: [
      { t: "line", x1: 13.5, y1: 9, x2: 13.5, y2: 44, soft: true },
      { t: "line", x1: 15, y1: 19.8, x2: 26, y2: 19.8, soft: true },
    ],
  },
  /** Reverse hyper on a flat bench: torso down, hips at the end, straight legs swinging up level. */
  reverseHyper: {
    dur: 2.4,
    frames: [
      { head: [7.5, 25.3], neck: [12.5, 26], hip: [25.5, 26], elbowF: [15.4, 32.4], handF: [9, 29.5], elbowB: [16.7, 31.6], handB: [10, 29.5], kneeF: [26.4, 35], footF: [27.4, 43.9], kneeB: [26.9, 34.9], footB: [28.3, 43.8] },
      { head: [7.5, 25.3], neck: [12.5, 26], hip: [25.5, 26], elbowF: [15.4, 32.4], handF: [9, 29.5], elbowB: [16.7, 31.6], handB: [10, 29.5], kneeF: [34.5, 26], footF: [43.5, 26], kneeB: [34.5, 25.5], footB: [43.5, 25.1] },
    ],
    props: [
      { t: "rect", x: 8, y: 28.5, w: 17, h: 2.5, soft: true },
      { t: "line", x1: 11, y1: 31, x2: 11, y2: 44, soft: true },
      { t: "line", x1: 22, y1: 31, x2: 22, y2: 44, soft: true },
    ],
  },
  /** Single-leg hamstring bridge hold: one heel down, hips up, the other leg raised, settling a little. */
  bridge: {
    dur: 2.8,
    frames: [
      { head: [7, 40.1], neck: [12, 40.5], hip: [23.8, 35.1], elbowF: [19, 41.1], handF: [26, 41.1], elbowB: [18.9, 41.5], handB: [25.9, 41.7], kneeF: [32.8, 34.8], footF: [32.5, 43.8], kneeB: [29.1, 27.8], footB: [34.3, 20.5] },
      { head: [7, 40.1], neck: [12, 40.5], hip: [24.4, 36.7], elbowF: [19, 41.1], handF: [26, 41.1], elbowB: [18.9, 41.5], handB: [25.9, 41.7], kneeF: [33.2, 34.8], footF: [32.5, 43.8], kneeB: [30.6, 30.1], footB: [36.7, 23.5] },
    ],
  },
} satisfies Record<string, Anim>;
