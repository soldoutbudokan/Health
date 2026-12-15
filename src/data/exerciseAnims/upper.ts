import type { Anim } from "./types";

export const UPPER = {
  /** Lying back on a 30° incline bench, the bar pressed from the upper chest to arms nearly straight. */
  pressBar: {
    dur: 2.6,
    frames: [
      { head: [34.6, 24], neck: [30.3, 26.5], hip: [19, 33], elbowF: [25.6, 31.8], handF: [26.5, 24.8], elbowB: [26.4, 32.3], handB: [27.4, 25.4], kneeF: [10.2, 35], footF: [9.5, 44], kneeB: [10.2, 35.1], footB: [11.5, 44] },
      { head: [34.6, 24], neck: [30.3, 26.5], hip: [19, 33], elbowF: [28.7, 19.7], handF: [29.7, 12.8], elbowB: [28, 19.9], handB: [30.6, 13.3], kneeF: [10.2, 35], footF: [9.5, 44], kneeB: [10.2, 35.1], footB: [11.5, 44] },
    ],
    props: [
      { t: "line", x1: 18.1, y1: 36.5, x2: 33.7, y2: 27.5, soft: true },
      { t: "line", x1: 19.1, y1: 36.5, x2: 19.1, y2: 44, soft: true },
      { t: "line", x1: 30.7, y1: 29.5, x2: 27.7, y2: 44, soft: true },
      { t: "disc", at: "handF", r: 3.2 },
    ],
  },
  /** Seated against a reclined pad, the machine's handles pushed forward and up. */
  pressMachine: {
    dur: 2.6,
    frames: [
      { head: [34.7, 18.3], neck: [32.9, 22.9], hip: [28, 35], elbowF: [31.4, 29.8], handF: [26.4, 24.9], elbowB: [31.5, 29.8], handB: [27.2, 24.3], kneeF: [19.1, 36], footF: [15, 44], kneeB: [19, 35.2], footB: [17, 44] },
      { head: [34.7, 18.3], neck: [32.9, 22.9], hip: [28, 35], elbowF: [25.9, 22.3], handF: [20.4, 17.9], elbowB: [25.9, 22.6], handB: [21.2, 17.3], kneeF: [19.1, 36], footF: [15, 44], kneeB: [19, 35.2], footB: [17, 44] },
    ],
    props: [
      { t: "rect", x: 23, y: 37, w: 9, h: 2.5, soft: true },
      { t: "line", x1: 28, y1: 39.5, x2: 28, y2: 44, soft: true },
      { t: "line", x1: 30.4, y1: 36, x2: 36, y2: 22.1, soft: true },
      { t: "line", x1: 37.5, y1: 6, x2: 37.5, y2: 44, soft: true },
      { t: "line", x1: 37.5, y1: 6, x2: 41.7, y2: 6, soft: true },
      { t: "circle", cx: 41.7, cy: 6, r: 1.2, soft: true, fill: true },
      { t: "cable", at: "handF", x: 41.7, y: 6 },
      { t: "bar", at: "handF", dx1: 0, dy1: -2.2, dx2: 0, dy2: 2.2 },
    ],
  },
  /** Lying back on a 30° incline bench, a dumbbell pressed from beside the chest to arms nearly straight. */
  pressDumbbell: {
    dur: 2.6,
    frames: [
      { head: [34.6, 24], neck: [30.3, 26.5], hip: [19, 33], elbowF: [29, 33.4], handF: [26.2, 27], elbowB: [30.9, 33.5], handB: [27.1, 27.6], kneeF: [10.2, 35], footF: [9.5, 44], kneeB: [10.2, 35.1], footB: [11.5, 44] },
      { head: [34.6, 24], neck: [30.3, 26.5], hip: [19, 33], elbowF: [28.7, 19.7], handF: [29.7, 12.8], elbowB: [28, 19.9], handB: [30.6, 13.3], kneeF: [10.2, 35], footF: [9.5, 44], kneeB: [10.2, 35.1], footB: [11.5, 44] },
    ],
    props: [
      { t: "line", x1: 18.1, y1: 36.5, x2: 33.7, y2: 27.5, soft: true },
      { t: "line", x1: 19.1, y1: 36.5, x2: 19.1, y2: 44, soft: true },
      { t: "line", x1: 30.7, y1: 29.5, x2: 27.7, y2: 44, soft: true },
      { t: "bar", at: "handF", dx1: 2.6, dy1: 0, dx2: -2.6, dy2: 0 },
      { t: "disc", at: "handF", r: 2.1 },
    ],
  },
  /** Hanging from a high bar, pulling the chin up over it. */
  pullups: {
    dur: 2.4,
    frames: [
      { head: [24.4, 17], neck: [24, 22], hip: [24.7, 35], elbowF: [26.6, 15.5], handF: [23, 9.5], elbowB: [27.3, 15.8], handB: [24.2, 9.5], kneeF: [17.3, 40.1], footF: [26.2, 41.7], kneeB: [17.9, 40.9], footB: [26.8, 41.8] },
      { head: [25.1, 7.5], neck: [25.4, 12.5], hip: [26.8, 25.4], elbowF: [29.5, 6.8], handF: [23, 9.5], elbowB: [31.1, 8.5], handB: [24.2, 9.5], kneeF: [19.9, 31.2], footF: [28.7, 33.1], kneeB: [20.5, 31.9], footB: [29.4, 33.2] },
    ],
    props: [
      { t: "line", x1: 7, y1: 9.5, x2: 7, y2: 44, soft: true },
      { t: "line", x1: 23, y1: 9.5, x2: 7, y2: 9.5, soft: true },
      { t: "circle", cx: 23, cy: 9.5, r: 1.3, soft: true, fill: true },
    ],
  },
  /** On parallel bars, lowering until the upper arm is about level, then pressing back up. */
  dips: {
    dur: 2.4,
    frames: [
      { head: [24.3, 6.3], neck: [24.6, 11.3], hip: [26.2, 24.2], elbowF: [25.7, 18.2], handF: [24, 25], elbowB: [26.2, 18.1], handB: [25, 25], kneeF: [25.2, 33.2], footF: [33.7, 36.2], kneeB: [26.2, 33.2], footB: [34.8, 35.7] },
      { head: [21.8, 13.1], neck: [22.8, 18], hip: [25.9, 30.6], elbowF: [29.3, 20.5], handF: [24, 25], elbowB: [29.6, 19.7], handB: [25, 25], kneeF: [25.6, 39.6], footF: [34.4, 41.8], kneeB: [26.6, 39.6], footB: [35.4, 41.2] },
    ],
    props: [
      { t: "line", x1: 36, y1: 26.6, x2: 12, y2: 26.6, soft: true },
      { t: "line", x1: 34, y1: 26.6, x2: 34, y2: 44, soft: true },
      { t: "line", x1: 14, y1: 26.6, x2: 14, y2: 44, soft: true },
    ],
  },
  /** Seated, feet braced, a handle pulled from a low pulley to the stomach. */
  row: {
    dur: 2.6,
    frames: [
      { head: [31.3, 19.4], neck: [32.3, 24.3], hip: [35, 37], elbowF: [26.8, 28.7], handF: [19.9, 29.3], elbowB: [27.6, 29.5], handB: [20.7, 28.8], kneeF: [26, 37.3], footF: [17.2, 39], kneeB: [26, 36.4], footB: [18, 40.5] },
      { head: [36.6, 19.1], neck: [36.1, 24], hip: [35, 37], elbowF: [35.3, 31], handF: [28.5, 32.5], elbowB: [36.2, 31], handB: [29.3, 32], kneeF: [26, 37.3], footF: [17.2, 39], kneeB: [26, 36.4], footB: [18, 40.5] },
    ],
    props: [
      { t: "rect", x: 29, y: 39.5, w: 11, h: 2.5, soft: true },
      { t: "line", x1: 15.5, y1: 34, x2: 15.5, y2: 44, soft: true },
      { t: "line", x1: 6, y1: 14, x2: 6, y2: 44, soft: true },
      { t: "circle", cx: 7.5, cy: 36, r: 1.2, soft: true, fill: true },
      { t: "cable", at: "handF", x: 7.5, y: 36 },
      { t: "bar", at: "handF", dx1: 0, dy1: -1.8, dx2: 0, dy2: 1.8 },
    ],
  },
  /** Standing between high pulleys, the hands sweeping from behind the body to together in front of the chest. */
  fly: {
    dur: 2.6,
    frames: [
      { head: [24.1, 8.7], neck: [24.6, 13.7], hip: [26, 26.6], elbowF: [31.5, 15.1], handF: [38.4, 16.1], elbowB: [30.6, 17.3], handB: [37.4, 15.5], kneeF: [22.9, 35], footF: [21, 43.9], kneeB: [27.8, 35.4], footB: [31, 43.9] },
      { head: [24.1, 8.7], neck: [24.6, 13.7], hip: [26, 26.6], elbowF: [18.1, 16.1], handF: [12.3, 20.1], elbowB: [20.1, 19], handB: [13.3, 20.7], kneeF: [22.9, 35], footF: [21, 43.9], kneeB: [27.8, 35.4], footB: [31, 43.9] },
    ],
    props: [
      { t: "line", x1: 34, y1: 6, x2: 22, y2: 6, soft: true },
      { t: "circle", cx: 30, cy: 6, r: 1.2, soft: true, fill: true },
      { t: "cable", at: "handF", x: 30, y: 6 },
      { t: "cable", at: "handB", x: 29.5, y: 6 },
      { t: "bar", at: "handF", dx1: 0, dy1: -1.6, dx2: 0, dy2: 1.6 },
    ],
  },
  /** Facing out, a dumbbell in each hand raised from the hips out to shoulder height. */
  lateral: {
    dur: 2.4,
    frames: [
      { head: [24, 8.2], neck: [24, 13.2], hip: [24, 26.2], elbowF: [25.7, 20], handF: [26.9, 26.9], elbowB: [22.3, 20], handB: [21.1, 26.9], kneeF: [25.3, 35.1], footF: [26.5, 44], kneeB: [22.7, 35.1], footB: [21.5, 44] },
      { head: [24, 8.2], neck: [24, 13.2], hip: [24, 26.2], elbowF: [30.9, 12.2], handF: [37.9, 12.5], elbowB: [17.1, 12.2], handB: [10.1, 12.5], kneeF: [25.3, 35.1], footF: [26.5, 44], kneeB: [22.7, 35.1], footB: [21.5, 44] },
    ],
    props: [
      { t: "disc", at: "handF", r: 2.1 },
      { t: "disc", at: "handB", r: 2.1 },
    ],
  },
  /** Facing a high pulley, elbows pinned at the sides, the forearms pushing the handle down. */
  pushdown: {
    dur: 2.2,
    frames: [
      { head: [24.9, 8.9], neck: [25.7, 13.8], hip: [28, 26.6], elbowF: [25.5, 20.8], handF: [19.8, 16.8], elbowB: [26.8, 20.8], handB: [20.8, 17.2], kneeF: [24.9, 35], footF: [24, 44], kneeB: [28.9, 35.6], footB: [32, 44] },
      { head: [24.9, 8.9], neck: [25.7, 13.8], hip: [28, 26.6], elbowF: [25.5, 20.8], handF: [24.3, 27.7], elbowB: [26.8, 20.8], handB: [26.1, 27.8], kneeF: [24.9, 35], footF: [24, 44], kneeB: [28.9, 35.6], footB: [32, 44] },
    ],
    props: [
      { t: "line", x1: 8, y1: 6, x2: 8, y2: 44, soft: true },
      { t: "line", x1: 15, y1: 6, x2: 8, y2: 6, soft: true },
      { t: "circle", cx: 15, cy: 6.5, r: 1.2, soft: true, fill: true },
      { t: "cable", at: "handF", x: 15, y: 6.5 },
      { t: "bar", at: "handF", dx1: 1.5, dy1: 0.4, dx2: -1.8, dy2: -0.4 },
    ],
  },
  /** Facing away from a low pulley, one arm starting behind the body and curling the handle up. */
  curl: {
    dur: 2.4,
    frames: [
      { head: [21.1, 8.7], neck: [21.6, 13.7], hip: [23, 26.6], elbowF: [24.3, 20.2], handF: [27.5, 26.3], elbowB: [21.2, 20.7], handB: [21.4, 27.6], kneeF: [19.9, 35], footF: [18, 43.9], kneeB: [24.8, 35.4], footB: [28, 43.9] },
      { head: [21.1, 8.7], neck: [21.6, 13.7], hip: [23, 26.6], elbowF: [24.3, 20.2], handF: [24.9, 13.2], elbowB: [21.2, 20.7], handB: [21.4, 27.6], kneeF: [19.9, 35], footF: [18, 43.9], kneeB: [24.8, 35.4], footB: [28, 43.9] },
    ],
    props: [
      { t: "line", x1: 42, y1: 24, x2: 42, y2: 44, soft: true },
      { t: "circle", cx: 40.5, cy: 39, r: 1.2, soft: true, fill: true },
      { t: "cable", at: "handF", x: 40.5, y: 39 },
      { t: "bar", at: "handF", dx1: 0, dy1: -1.6, dx2: 0, dy2: 1.6 },
    ],
  },
  /** Lying back on a steep incline bench, arms hanging behind the body, curling dumbbells up. */
  inclineCurl: {
    dur: 2.6,
    frames: [
      { head: [30, 17.4], neck: [27.5, 21.7], hip: [21, 33], elbowF: [27.5, 28.7], handF: [27.5, 35.7], elbowB: [28.2, 28.7], handB: [28.2, 35.7], kneeF: [12.2, 35.1], footF: [11, 44], kneeB: [12.2, 35], footB: [13, 44] },
      { head: [30, 17.4], neck: [27.5, 21.7], hip: [21, 33], elbowF: [27.5, 28.7], handF: [25.7, 22], elbowB: [28.2, 28.7], handB: [25.9, 22.1], kneeF: [12.2, 35.1], footF: [11, 44], kneeB: [12.2, 35], footB: [13, 44] },
    ],
    props: [
      { t: "line", x1: 22.3, y1: 36, x2: 30.8, y2: 21.3, soft: true },
      { t: "line", x1: 24, y1: 35.6, x2: 16, y2: 35.6, soft: true },
      { t: "line", x1: 17, y1: 35.6, x2: 17, y2: 44, soft: true },
      { t: "line", x1: 22.3, y1: 36, x2: 24.3, y2: 44, soft: true },
      { t: "disc", at: "handF", r: 2.1 },
    ],
  },
  /** Standing, palms down, a dumbbell curled from the thigh up to the shoulder. */
  reverseCurl: {
    dur: 2.4,
    frames: [
      { head: [23.4, 8.4], neck: [23.5, 13.4], hip: [24, 26.4], elbowF: [23.8, 20.4], handF: [24, 27.4], elbowB: [24.9, 20.4], handB: [25.7, 27.4], kneeF: [21.4, 35], footF: [21, 44], kneeB: [24.4, 35.4], footB: [27, 44] },
      { head: [23.4, 8.4], neck: [23.5, 13.4], hip: [24, 26.4], elbowF: [23.8, 20.4], handF: [20.3, 14.3], elbowB: [24.9, 20.4], handB: [21, 14.6], kneeF: [21.4, 35], footF: [21, 44], kneeB: [24.4, 35.4], footB: [27, 44] },
    ],
    props: [
      { t: "bar", at: "handF", dx1: 2.8, dy1: 0, dx2: -2.8, dy2: 0 },
    ],
  },
  /** Seated, forearm resting on the thigh, only the wrist curling the dumbbell up and down. */
  wristCurl: {
    dur: 1.6,
    frames: [
      { head: [20.9, 22.8], neck: [25, 25.6], hip: [34, 35], elbowF: [25, 33.5], handF: [18.2, 35.2], elbowB: [25.9, 32.6], handB: [19, 33.8], kneeF: [25, 35], footF: [25, 44], kneeB: [25, 35.5], footB: [22.1, 44] },
      { head: [20.9, 22.8], neck: [25, 25.6], hip: [34, 35], elbowF: [25, 33.5], handF: [18.2, 31.8], elbowB: [25.9, 32.6], handB: [19.3, 30.4], kneeF: [25, 35], footF: [25, 44], kneeB: [25, 35.5], footB: [22.1, 44] },
    ],
    props: [
      { t: "rect", x: 31, y: 37, w: 11, h: 2.5, soft: true },
      { t: "line", x1: 40, y1: 39.5, x2: 40, y2: 44, soft: true },
      { t: "line", x1: 33, y1: 39.5, x2: 33, y2: 44, soft: true },
      { t: "disc", at: "handF", r: 2.4 },
    ],
  },
  /** Seated upright, light dumbbells raised up and slightly forward overhead into a Y. */
  yRaise: {
    dur: 2.6,
    frames: [
      { head: [28, 17], neck: [28, 22], hip: [28, 35], elbowF: [24.7, 28.2], handF: [21.9, 34.6], elbowB: [24.1, 27.8], handB: [20.6, 33.9], kneeF: [19, 35.1], footF: [18, 44], kneeB: [19, 35], footB: [19.5, 44] },
      { head: [28, 17], neck: [28, 22], hip: [28, 35], elbowF: [25.2, 15.6], handF: [22.8, 9], elbowB: [25.8, 15.3], handB: [24.1, 8.6], kneeF: [19, 35.1], footF: [18, 44], kneeB: [19, 35], footB: [19.5, 44] },
    ],
    props: [
      { t: "rect", x: 23, y: 37, w: 11, h: 2.5, soft: true },
      { t: "line", x1: 32, y1: 39.5, x2: 32, y2: 44, soft: true },
      { t: "line", x1: 25, y1: 39.5, x2: 25, y2: 44, soft: true },
      { t: "disc", at: "handF", r: 1.8 },
      { t: "disc", at: "handB", r: 1.8 },
    ],
  },
} satisfies Record<string, Anim>;
