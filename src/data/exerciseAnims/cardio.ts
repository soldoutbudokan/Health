import type { Anim } from "./types";

export const CARDIO = {
  /** Stationary bike: seated, hands on the bars, pedalling round the crank. */
  bike: {
    dur: 1.0,
    loop: "cycle",
    frames: [
      { head: [30.1, 11.3], neck: [27, 15.3], hip: [19, 25.5], elbowF: [29, 22], handF: [36, 22], elbowB: [28.4, 22.1], handB: [35.4, 22], kneeF: [28, 24.7], footF: [26, 33.5], kneeB: [24.5, 32.6], footB: [26, 41.5] },
      { head: [30.1, 11.3], neck: [27, 15.3], hip: [19, 25.5], elbowF: [29, 22], handF: [36, 22], elbowB: [28.4, 22.1], handB: [35.4, 22], kneeF: [27.3, 28.9], footF: [30, 37.5], kneeB: [26.8, 29.9], footB: [22, 37.5] },
      { head: [30.1, 11.3], neck: [27, 15.3], hip: [19, 25.5], elbowF: [29, 22], handF: [36, 22], elbowB: [28.4, 22.1], handB: [35.4, 22], kneeF: [24.5, 32.6], footF: [26, 41.5], kneeB: [28, 24.7], footB: [26, 33.5] },
      { head: [30.1, 11.3], neck: [27, 15.3], hip: [19, 25.5], elbowF: [29, 22], handF: [36, 22], elbowB: [28.4, 22.1], handB: [35.4, 22], kneeF: [26.8, 29.9], footF: [22, 37.5], kneeB: [27.3, 28.9], footB: [30, 37.5] },
    ],
    props: [
      { t: "line", x1: 16, y1: 27, x2: 22.5, y2: 27, soft: true },
      { t: "line", x1: 19.5, y1: 27, x2: 26, y2: 37.5, soft: true },
      { t: "line", x1: 26, y1: 37.5, x2: 36, y2: 38, soft: true },
      { t: "line", x1: 36, y1: 38, x2: 36.5, y2: 22, soft: true },
      { t: "line", x1: 34.5, y1: 22, x2: 38, y2: 22, soft: true },
      { t: "circle", cx: 36, cy: 38, r: 5, soft: true },
      { t: "line", x1: 14, y1: 44, x2: 40, y2: 44, soft: true },
      { t: "circle", cx: 26, cy: 37.5, r: 1.2, soft: true, fill: true },
      { t: "cable", at: "footF", x: 26, y: 37.5 },
    ],
  },
  /** Easy running: a relaxed stride, arms bent and swinging opposite the legs. */
  runWalk: {
    dur: 0.9,
    loop: "cycle",
    frames: [
      { head: [25.1, 8.8], neck: [24.3, 13.7], hip: [22, 26.5], elbowF: [24.9, 20.7], handF: [31.8, 20.1], elbowB: [23.6, 20.7], handB: [30.6, 21.3], kneeF: [25.1, 35], footF: [24, 43.9], kneeB: [21.9, 35.5], footB: [13, 34.5] },
      { head: [25.1, 7.8], neck: [24.3, 12.7], hip: [22, 25.5], elbowF: [28.3, 18.4], handF: [32.8, 13.1], elbowB: [20.2, 18.4], handB: [24.7, 23.8], kneeF: [18.9, 33.9], footF: [14, 41.5], kneeB: [30.7, 27.9], footB: [28, 36.5] },
      { head: [25.1, 8.8], neck: [24.3, 13.7], hip: [22, 26.5], elbowF: [23.6, 20.7], handF: [30.6, 21.3], elbowB: [24.9, 20.7], handB: [31.8, 20.1], kneeF: [21.9, 35.5], footF: [13, 34.5], kneeB: [25.1, 35], footB: [24, 43.9] },
      { head: [25.1, 7.8], neck: [24.3, 12.7], hip: [22, 25.5], elbowF: [20.2, 18.4], handF: [24.7, 23.8], elbowB: [28.3, 18.4], handB: [32.8, 13.1], kneeF: [30.7, 27.9], footF: [28, 36.5], kneeB: [18.9, 33.9], footB: [14, 41.5] },
    ],
  },
  /** Walking up an inclined treadmill, the deck rising to the right. */
  treadmill: {
    dur: 1.2,
    loop: "cycle",
    frames: [
      { head: [22.9, 4.9], neck: [22.4, 9.9], hip: [21, 22.8], elbowF: [24.2, 16.6], handF: [28.2, 22.4], elbowB: [20.5, 16.6], handB: [23.5, 23], kneeF: [26.7, 29.8], footF: [26, 38.7], kneeB: [20, 31.7], footB: [16.5, 40] },
      { head: [22.9, 4.9], neck: [22.4, 9.9], hip: [21, 22.8], elbowF: [22.4, 16.9], handF: [25, 23.4], elbowB: [22.1, 16.9], handB: [24.5, 23.4], kneeF: [24.5, 31.1], footF: [21, 39.4], kneeB: [26.9, 29.6], footB: [21.5, 36.8] },
      { head: [22.9, 4.9], neck: [22.4, 9.9], hip: [21, 22.8], elbowF: [20.5, 16.6], handF: [23.5, 23], elbowB: [24.2, 16.6], handB: [28.2, 22.4], kneeF: [20, 31.7], footF: [16.5, 40], kneeB: [26.7, 29.8], footB: [26, 38.7] },
      { head: [22.9, 4.9], neck: [22.4, 9.9], hip: [21, 22.8], elbowF: [22.1, 16.9], handF: [24.5, 23.4], elbowB: [22.4, 16.9], handB: [25, 23.4], kneeF: [26.9, 29.6], footF: [21.5, 36.8], kneeB: [24.5, 31.1], footB: [21, 39.4] },
    ],
    props: [
      { t: "line", x1: 5, y1: 41.6, x2: 42, y2: 36.5, soft: true },
      { t: "line", x1: 5, y1: 44.1, x2: 42, y2: 39, soft: true },
      { t: "line", x1: 40, y1: 36.8, x2: 38, y2: 18, soft: true },
      { t: "line", x1: 38, y1: 18, x2: 31, y2: 20, soft: true },
      { t: "line", x1: 40.5, y1: 39.3, x2: 40.5, y2: 44, soft: true },
      { t: "line", x1: 6, y1: 44, x2: 6, y2: 44, soft: true },
    ],
  },
  /** Pushing a sled: leaning far forward, arms straight on the uprights, legs driving. */
  sled: {
    dur: 1.1,
    loop: "cycle",
    frames: [
      { head: [31.7, 17.7], neck: [27.6, 20.5], hip: [17, 28], elbowF: [33.6, 24.2], handF: [40.5, 25.5], elbowB: [33.1, 25], handB: [40, 26], kneeF: [22.3, 35.3], footF: [20, 44], kneeB: [20, 36.5], footB: [11, 36] },
      { head: [31.7, 17.7], neck: [27.6, 20.5], hip: [17, 28], elbowF: [33.6, 24.2], handF: [40.5, 25.5], elbowB: [33.1, 25], handB: [40, 26], kneeF: [13.4, 36.2], footF: [8.5, 43.8], kneeB: [25.7, 30.3], footB: [22, 38.5] },
      { head: [31.7, 17.7], neck: [27.6, 20.5], hip: [17, 28], elbowF: [33.6, 24.2], handF: [40.5, 25.5], elbowB: [33.1, 25], handB: [40, 26], kneeF: [20, 36.5], footF: [11, 36], kneeB: [22.3, 35.3], footB: [20, 44] },
      { head: [31.7, 17.7], neck: [27.6, 20.5], hip: [17, 28], elbowF: [33.6, 24.2], handF: [40.5, 25.5], elbowB: [33.1, 25], handB: [40, 26], kneeF: [25.7, 30.3], footF: [22, 38.5], kneeB: [13.4, 36.2], footB: [8.5, 43.8] },
    ],
    props: [
      { t: "rect", x: 35, y: 40, w: 9, h: 4 },
      { t: "line", x1: 40.5, y1: 40, x2: 40.5, y2: 23 },
      { t: "line", x1: 37, y1: 40, x2: 37, y2: 35 },
    ],
  },
  /** Backwards sled drag: upright, leaning back a touch, stepping backwards with the strap held out front. */
  backSled: {
    dur: 1.3,
    loop: "cycle",
    frames: [
      { head: [18.1, 8.6], neck: [18.6, 13.6], hip: [20, 26.5], elbowF: [24.1, 18], handF: [31, 19], elbowB: [23.6, 18.5], handB: [30.5, 19.5], kneeF: [18.2, 35.3], footF: [15, 43.7], kneeB: [23.4, 34.9], footB: [25, 43.7] },
      { head: [18.1, 8.6], neck: [18.6, 13.6], hip: [20, 26.5], elbowF: [24.1, 18], handF: [31, 19], elbowB: [23.6, 18.5], handB: [30.5, 19.5], kneeF: [22.3, 35.2], footF: [20, 43.9], kneeB: [26, 33.2], footB: [20, 40] },
      { head: [18.1, 8.6], neck: [18.6, 13.6], hip: [20, 26.5], elbowF: [24.1, 18], handF: [31, 19], elbowB: [23.6, 18.5], handB: [30.5, 19.5], kneeF: [23.4, 34.9], footF: [25, 43.7], kneeB: [18.2, 35.3], footB: [15, 43.7] },
      { head: [18.1, 8.6], neck: [18.6, 13.6], hip: [20, 26.5], elbowF: [24.1, 18], handF: [31, 19], elbowB: [23.6, 18.5], handB: [30.5, 19.5], kneeF: [26, 33.2], footF: [20, 40], kneeB: [22.3, 35.2], footB: [20, 43.9] },
    ],
    props: [
      { t: "rect", x: 36, y: 40, w: 8, h: 4 },
      { t: "cable", at: "handF", x: 37, y: 40 },
    ],
  },
  /** Band pull-aparts, seen from the front: hands pull the band apart out to the sides at shoulder height. */
  pullAparts: {
    dur: 2.2,
    frames: [
      { head: [24, 9], neck: [24, 14], hip: [24, 27], elbowF: [18.7, 18.5], handF: [25.5, 17], elbowB: [29.3, 18.5], handB: [22.5, 17], kneeF: [25.5, 35.9], footF: [26.5, 44], kneeB: [22.5, 35.9], footB: [21.5, 44] },
      { head: [24, 9], neck: [24, 14], hip: [24, 27], elbowF: [25.8, 20.8], handF: [32, 17.5], elbowB: [22.2, 20.8], handB: [16, 17.5], kneeF: [25.5, 35.9], footF: [26.5, 44], kneeB: [22.5, 35.9], footB: [21.5, 44] },
      { head: [24, 9], neck: [24, 14], hip: [24, 27], elbowF: [30.8, 15.7], handF: [37.8, 15.5], elbowB: [17.2, 15.7], handB: [10.2, 15.5], kneeF: [25.5, 35.9], footF: [26.5, 44], kneeB: [22.5, 35.9], footB: [21.5, 44] },
    ],
    props: [
      { t: "cable", at: "handF", x: 24, y: 16.5 },
      { t: "cable", at: "handB", x: 24, y: 16.5 },
    ],
  },
  /** Pushups: a straight body from heels to head, chest down to the floor and pressed back up. */
  pushups: {
    dur: 2.0,
    frames: [
      { head: [37.1, 28.9], neck: [32.8, 30.2], hip: [21.1, 36], elbowF: [31.4, 37.1], handF: [32.4, 44], elbowB: [31.1, 37], handB: [31.6, 44], kneeF: [13.1, 40], footF: [5, 44], kneeB: [12.6, 40], footB: [4.5, 44] },
      { head: [39.3, 34.4], neck: [34.7, 35], hip: [22.2, 38.8], elbowF: [28.4, 38.2], handF: [32.4, 44], elbowB: [28.3, 37.8], handB: [31.6, 44], kneeF: [13.6, 41.4], footF: [5, 44], kneeB: [13.1, 41.4], footB: [4.5, 44] },
      { head: [40.4, 39.6], neck: [35.7, 39.5], hip: [22.8, 41.4], elbowF: [28.8, 37.9], handF: [32.4, 44], elbowB: [29, 37.5], handB: [31.6, 44], kneeF: [13.9, 42.7], footF: [5, 44], kneeB: [13.4, 42.7], footB: [4.5, 44] },
    ],
  },
  /** Deep pushup hold: the bottom of a pushup, held with the chest just off the floor. */
  pushupHold: {
    dur: 2.6,
    frames: [
      { head: [40.4, 39.6], neck: [35.7, 39.5], hip: [22.8, 41.4], elbowF: [28.8, 37.9], handF: [32.4, 44], elbowB: [29, 37.5], handB: [31.6, 44], kneeF: [13.9, 42.7], footF: [5, 44], kneeB: [13.4, 42.7], footB: [4.5, 44] },
      { head: [40.3, 38.6], neck: [35.5, 38.6], hip: [22.7, 40.9], elbowF: [28.5, 38.1], handF: [32.4, 44], elbowB: [28.6, 37.7], handB: [31.6, 44], kneeF: [13.9, 42.4], footF: [5, 44], kneeB: [13.4, 42.4], footB: [4.5, 44] },
    ],
  },
  /** One-arm dumbbell row: hand and knee on a flat bench, torso level, the dumbbell pulled up to the ribs. */
  oneArmRow: {
    dur: 2.4,
    frames: [
      { head: [30.7, 19.7], neck: [26.2, 22], hip: [14, 26.5], elbowF: [27.6, 28.9], handF: [27.7, 35.9], elbowB: [23.6, 28.5], handB: [24, 35.5], kneeF: [15.3, 35.4], footF: [12, 43.8], kneeB: [14.5, 35.5], footB: [5.5, 35.5] },
      { head: [30.7, 19.7], neck: [26.2, 22], hip: [14, 26.5], elbowF: [19.8, 24.9], handF: [24, 30.5], elbowB: [23.6, 28.5], handB: [24, 35.5], kneeF: [15.3, 35.4], footF: [12, 43.8], kneeB: [14.5, 35.5], footB: [5.5, 35.5] },
      { head: [30.7, 19.7], neck: [26.2, 22], hip: [14, 26.5], elbowF: [20.1, 18.6], handF: [21, 25.5], elbowB: [23.6, 28.5], handB: [24, 35.5], kneeF: [15.3, 35.4], footF: [12, 43.8], kneeB: [14.5, 35.5], footB: [5.5, 35.5] },
    ],
    props: [
      { t: "rect", x: 4, y: 35.5, w: 21, h: 2.5, soft: true },
      { t: "line", x1: 6, y1: 38, x2: 6, y2: 44, soft: true },
      { t: "line", x1: 23, y1: 38, x2: 23, y2: 44, soft: true },
      { t: "disc", at: "handF", r: 2.2, dy: 0.8 },
    ],
  },
  /** Standing dumbbell curl: elbow at the side, the forearm curling the dumbbell up to the shoulder. */
  dbCurl: {
    dur: 2.2,
    frames: [
      { head: [22, 8.5], neck: [22, 13.5], hip: [22, 26.5], elbowF: [22.4, 20.5], handF: [22.7, 27.5], elbowB: [21.6, 20.5], handB: [21.3, 27.5], kneeF: [24.5, 35.1], footF: [23, 44], kneeB: [23.5, 35.4], footB: [21, 44] },
      { head: [22, 8.5], neck: [22, 13.5], hip: [22, 26.5], elbowF: [22.4, 20.5], handF: [28.9, 22.9], elbowB: [21.6, 20.5], handB: [21.3, 27.5], kneeF: [24.5, 35.1], footF: [23, 44], kneeB: [23.5, 35.4], footB: [21, 44] },
      { head: [22, 8.5], neck: [22, 13.5], hip: [22, 26.5], elbowF: [23, 20.4], handF: [27, 14.7], elbowB: [21.6, 20.5], handB: [21.3, 27.5], kneeF: [24.5, 35.1], footF: [23, 44], kneeB: [23.5, 35.4], footB: [21, 44] },
    ],
    props: [
      { t: "disc", at: "handF", r: 2.2 },
    ],
  },
} satisfies Record<string, Anim>;
