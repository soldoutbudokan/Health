/**
 * The next block: the routine from January 4, 2027, after the last stretch,
 * to June 27, 2027. Rendered at `/next-block`. It was to start November 30,
 * 2026, until the owner kept the last stretch's week running through December
 * on November 5.
 *
 * Drafted October 27 – November 4, 2026, and audited on November 4. Audited
 * again on November 9, which brought in the cut, the climbing split squat, the
 * Monday week, the run and the half marathon, and took out the wall target the
 * gym won't allow. Audited a third time on November 28: cardio was put ahead
 * of lifting, the heavy day went to Monday, bench volume to Thursday and the
 * light paused bench to Saturday after the jumps, with one Zone 2 session free
 * to move; the bench top set became a rep range and the volume day got its
 * own count; every bench line got its two stand-ins with a weight; the Smith
 * squat gave way to the split squat on the heavy day; the trap bar got its
 * ramp; and its set-of-5 test went from every block to one in June. It is a
 * plan document, not a calendar: it says what a week is made of and the rules
 * for moving the pieces around a hectic schedule. The dated rows live in
 * `data/last-stretch.csv`, which closed the last two strength goals on
 * December 9 and 14 and runs to January 3. Section 11 of
 * `docs/training-plan.md` has the reasoning behind the shape.
 *
 * Redrawn December 14, 2026, the day the trap bar closed at 300 × 5 and the
 * lower back felt strained again. The owner capped the trap bar at 240, one
 * easy set last on the heavy day, so the weekly triple, its ramp and the June
 * test came out, and a leg press went in on trial. The same evening he put a
 * bigger chest ahead of the 225 number: the bench days became chest days at
 * 8 to 12 reps on any tool, the fly and the curl came back, and a lateral
 * raise and forearm work went in, the forearms waiting on the right wrist.
 * He kept the cut, against the caution that a pound a week is about where
 * muscle gain is predicted to stop. The trunk routine, the earlier runs and
 * the new jump drills proposed with it are not in here; they wait on his
 * call.
 *
 * December 15, 2026: the owner offered the bike every day in BC, so Zone 2
 * starts there at about two easy hours a week, where this file had two or
 * three short goes. The days are in `data/last-stretch.csv`.
 *
 * The same day he put every press on an incline, with the bar, the machine
 * and dumbbells interchangeable, and set the 225 flat bench aside. So the top
 * set T, the 90% and 35% conversions and the lookup table are gone, each tool
 * keeps its own numbers from `PRESS_START`, and Thursday opens with the
 * incline. One small trial and one set of muscle readings stand behind the
 * incline; Section 11 has them.
 *
 * Nothing in `program.ts` knows about these sessions yet. They get program
 * entries, and the starting weights get numbers, before January 4.
 */

export type PieceId = "H" | "B2" | "B3" | "J" | "J2" | "I" | "Z" | "knees" | "hips";

/** Drives the chip colour: the four session hues the week strip already validates. */
export type PieceKind = "heavy" | "bench" | "jump" | "cardio" | "joint";

/** One line under a lift: a tool it can go on, or what stands in when one is taken. */
export interface Alt {
  when: string;
  /** The tool's setting, or the stand-in. Blank where the line needs none. */
  tool?: string;
  dose: string;
}

export interface Item {
  name: string;
  dose: string;
  /** Warmups print muted and unnumbered. */
  warmup?: boolean;
  /** Printed under the dose. On a press line, one row a tool, drawn from `PRESS_START`. */
  alts?: Alt[];
}

/**
 * The press and its three tools. From December 15, 2026, by the owner's word,
 * every press is on an incline, and the bar, the Life Fitness press and
 * dumbbells are interchangeable: none is the real lift with the others
 * standing in, and each keeps its own numbers. He set the 225 flat bench aside
 * the same day, so nothing here converts one tool's weight into another's.
 *
 * `PRESS_START` is where each tool starts on Thursday's 3 × 8 to 10, a hand
 * for the dumbbells, and every other press line sits a fixed distance from
 * it (`PRESS_LINES`). All three are first guesses until December 21, 23 and
 * 29 find the real ones. The bar's comes from 145 × 8 × 3 flat on November 8
 * and 15, taken about a fifth down for the incline and a month without
 * pressing. The machine's and the dumbbells' have nothing logged behind them
 * and sit low, because a low first guess is fixed in one set and a high one
 * fails over the face. Change these three numbers when December has them.
 */
export type PressTool = "bar" | "machine" | "dumbbell";

export const PRESS_START: Record<PressTool, number> = { bar: 115, machine: 100, dumbbell: 40 };

export interface PressToolRow {
  id: PressTool;
  name: string;
  /** The row label on a day's card, and the setting printed beside it. */
  short: string;
  card: string;
  /** The setting as the reference table prints it. */
  setup: string;
  step: string;
  unit: string;
}

export const PRESS_TOOLS: PressToolRow[] = [
  { id: "bar", name: "Barbell", short: "Bar", card: "Bench at about 30°", setup: "Bench at about 30°", step: "5 lb", unit: "" },
  {
    id: "machine",
    name: "Life Fitness press",
    short: "Machine",
    card: "Life Fitness, incline, handles on the top notch",
    setup: "The incline setting, handles on the top notch",
    step: "The next pin, 10 lb",
    unit: "",
  },
  {
    id: "dumbbell",
    name: "Dumbbells",
    short: "Dumbbells",
    card: "Bench at about 30°, palms turned in if the wrist complains",
    setup: "Bench at about 30°, palms turned in if the wrist complains",
    step: "5 lb a hand",
    unit: " a hand",
  },
];

export type PressLineId = "top" | "backoff" | "first" | "second" | "paused";

/** Every press line of the week, and how far it sits from `PRESS_START` on each tool. */
export const PRESS_LINES: { id: PressLineId; line: string; reps: string; offset: Record<PressTool, number> }[] = [
  { id: "top", line: "Monday's top set", reps: "5 to 7 on the bar, 5 to 8 off it", offset: { bar: 15, machine: 10, dumbbell: 5 } },
  { id: "backoff", line: "Monday's back-offs", reps: "2 × 8 to 10", offset: { bar: 0, machine: 0, dumbbell: 0 } },
  { id: "first", line: "Thursday's first press", reps: "3 × 8 to 10", offset: { bar: 0, machine: 0, dumbbell: 0 } },
  { id: "second", line: "Thursday's second press", reps: "2 × 8 to 12", offset: { bar: -15, machine: -10, dumbbell: -5 } },
  { id: "paused", line: "Saturday's paused press", reps: "3 × 8 to 12", offset: { bar: -10, machine: -10, dumbbell: -5 } },
];

/** A press line's first-guess weight on one tool. */
export function pressWeight(line: PressLineId, tool: PressTool): number {
  return PRESS_START[tool] + PRESS_LINES.find((l) => l.id === line)!.offset[tool];
}

/** The three rows under a press line: the bar, the machine, the dumbbells. */
function pressAlts(dose: (w: (line: PressLineId) => number, unit: string, tool: PressTool) => string, setup = true): Alt[] {
  return PRESS_TOOLS.map((t) => ({
    when: t.short,
    tool: setup ? t.card : undefined,
    dose: dose((line) => pressWeight(line, t.id), t.unit, t.id),
  }));
}

export interface Piece {
  id: PieceId;
  /** Chip text where space is short. */
  short: string;
  name: string;
  /** The big word on a week tile, and the line under it. */
  tile: { big: string; sub?: string };
  kind: PieceKind;
  when: string;
  time: string;
  items: Item[];
  note?: string;
}

export const PIECES: Piece[] = [
  {
    id: "H",
    tile: { big: "Heavy", sub: "full body" },
    short: "Heavy",
    name: "Heavy full body",
    kind: "heavy",
    when: "Monday, or the first free weekday after it, fed",
    time: "~90 min with warmups",
    items: [
      { name: "Bike or sled, pancakes, shoulder warmup with band pull-aparts", dose: "10 min", warmup: true },
      {
        name: "Incline press, on the bar, the machine or dumbbells",
        dose: "A top set of 5 to 7, then 2 × 8 to 10 lighter",
        alts: pressAlts(
          (w, u, tool) => `${w("top")}${u} for 5 to ${tool === "bar" ? 7 : 8}, then 2 × 8 to 10 at ${w("backoff")}`,
        ),
      },
      { name: "Bulgarian split squat", dose: "2 × 6 a leg, climbing. About 60 a hand is the Smith's 225 × 5" },
      { name: "Leg press, hips on the pad, knees short of lockout", dose: "2 × 8, with two or three reps left. On trial from Dec 21" },
      { name: "Pullups", dose: "2 × 5" },
      { name: "Dips", dose: "1 × 10" },
      { name: "Trap bar deadlift, no belt, last", dose: "150 × 5, then one easy set of 5 at 240" },
    ],
    note: "The press goes first because it's the only lift here meant to climb, and this is the one day that is always fed. It is on an incline, like every press since Dec 15, on whichever of the three tools is free, and each tool keeps its own numbers. The top set is as many clean reps as go: seven on the bar, or eight on the machine or dumbbells, puts that tool up a step next time, and two heavy days under 5 bring it down one. The back-offs are sets of 8 to 10, for chest size. The split squat and the leg press carry the legs, with the Smith squat gone to spare the spine. The trap bar is capped at 240 since Dec 14, one easy set that keeps the movement: it stops at the first rep that changes shape, and stays out on a day the back isn't quiet.",
  },
  {
    id: "B2",
    tile: { big: "Chest", sub: "and arms" },
    short: "Chest and arms",
    name: "Chest and arms",
    kind: "bench",
    when: "Thursday, or any weekday two or more days after the heavy day",
    time: "65 min",
    items: [
      { name: "Shoulder warmup with band pull-aparts", dose: "5 min", warmup: true },
      {
        name: "Incline press, on the bar, the machine or dumbbells",
        dose: "3 × 8 to 10",
        alts: pressAlts((w, u) => `3 × 8 to 10 at ${w("first")}${u}`),
      },
      { name: "Pullups", dose: "2 × 5" },
      {
        name: "Incline press again, on a second tool",
        dose: "2 × 8 to 12",
        alts: pressAlts((w, u) => `2 × 8 to 12 at ${w("second")}${u}`, false),
      },
      { name: "Cable row", dose: "2 × 8 to 12, 120 to start" },
      { name: "Cable fly, to the first real stretch", dose: "2 × 12 to 15, 17.5 a hand to start" },
      { name: "Dumbbell lateral raise, to shoulder height", dose: "2 × 10 to 15, 10 a hand to start" },
      { name: "Cable triceps pushdown, short of lockout", dose: "2 × 10 to 15" },
      {
        name: "Bayesian cable curl",
        dose: "2 × 10 to 15 a side, 20.5 to start",
        alts: [{ when: "Cables taken", tool: "Incline dumbbell curl", dose: "2 × 10 to 15, 20 a hand to start" }],
      },
      { name: "Reverse curl, once the right wrist isn't sore", dose: "2 × 12 to 15, light" },
      { name: "Seated Y raise", dose: "2 × 5 at 20" },
    ],
    note: "Both presses are on an incline, the second on a different tool from the first, so two of the three stay in practice. The 3 × 8 keeps its own count on each tool: when all three sets reach 10, go up a step and back to 8s. Every lift after it stops a rep or two short and steps up when both sets reach the top of its range. The fly, the raise, the pushdown, the curl and the forearm work are here for size, asked for on Dec 14: run them back to back to keep the session near an hour, and they are the first to go on a short day. The pullups and row keep pulling close to pressing, which keeps a hypermobile shoulder centred.",
  },
  {
    id: "B3",
    tile: { big: "Chest", sub: "paused" },
    short: "Paused press",
    name: "Paused press and arms",
    kind: "bench",
    when: "Saturday, after the jumps",
    time: "40 min",
    items: [
      { name: "Shoulder warmup with band pull-aparts", dose: "5 min", warmup: true },
      { name: "Deep pushup hold", dose: "2 × 15–20 s", warmup: true },
      {
        name: "Paused incline press, 1 s at the bottom, on any of the three",
        dose: "3 × 8 to 12",
        alts: pressAlts((w, u) => `3 × 8 to 12 at ${w("paused")}${u}`),
      },
      { name: "Pullups", dose: "2 × 5" },
      { name: "Cable row", dose: "2 × 8 to 12" },
      { name: "Dumbbell lateral raise, to shoulder height", dose: "2 × 10 to 15" },
      { name: "Cable triceps pushdown, short of lockout", dose: "2 × 10 to 15" },
      { name: "Bayesian cable curl", dose: "2 × 10 to 15 a side" },
      { name: "Wrist curl, once the right wrist isn't sore", dose: "2 × 12 to 15, light, the wrist never back past straight" },
    ],
    note: "Blades pinned, on an incline. The press stops for a second at the bottom; the chest doesn't sink to meet it. Three sets that stop a rep or two short, on the bar, the machine or dumbbells, which count the same for size. It keeps its own count on each tool: a step up when all three sets reach 12, then back to 8s. In a week the weekdays couldn't carry the chest and arms day, that takes this slot.",
  },
  {
    id: "J",
    tile: { big: "Jumps" },
    short: "Jumps",
    name: "Jumps",
    kind: "jump",
    when: "Saturday",
    time: "30 min",
    items: [
      { name: "Bike or sled", dose: "5–10 min", warmup: true },
      { name: "Pogo hops", dose: "2 × 20" },
      { name: "Depth jumps", dose: "2 × 5" },
      { name: "Approach jumps, one foot and two, at the same high mark each week", dose: "~10 min" },
      { name: "Weighted jumps", dose: "2 × 5 at 20s" },
      { name: "Lying leg curl", dose: "2 × 5" },
    ],
    note: "The gym won't take a taped wall, so reach for the same spot on the wall every week. Stop the approach jumps when two in a row come up short of the day's best, and keep the one-foot jumps about even between the legs. A hoop, when there is one, is the real measure. Between hoops it's air time, from slow-motion film of three standing jumps every four weeks.",
  },
  {
    id: "J2",
    tile: { big: "Jumps", sub: "short" },
    short: "Short jumps",
    name: "Short jumps",
    kind: "jump",
    when: "Before chest and arms",
    time: "10 min",
    items: [
      { name: "Easy bike", dose: "5 min", warmup: true },
      { name: "Approach jumps at the same high mark", dose: "3 × 3" },
    ],
    note: "The week's second jump session, two days from Saturday's. It goes when the chest and arms day goes.",
  },
  {
    id: "I",
    tile: { big: "Intervals" },
    short: "Intervals",
    name: "Intervals",
    kind: "cardio",
    when: "After chest and arms",
    time: "25 min",
    items: [
      { name: "Bike, hard enough for only a few words", dose: "4 × 4 min" },
      { name: "Easy between", dose: "3 min" },
    ],
    note: "Starts as 4 × 2 min. Sled pushes, heavy bag rounds or the rower can stand in, and basketball will once you're playing again.",
  },
  {
    id: "Z",
    tile: { big: "Zone 2" },
    short: "Zone 2",
    name: "Zone 2",
    kind: "cardio",
    when: "Anywhere, about 2 hours 20 a week",
    time: "20–60 min a go",
    items: [
      { name: "Bike or elliptical", dose: "first choice" },
      { name: "Treadmill", dose: "~10% incline" },
      { name: "Sled", dose: "when it's free" },
      { name: "Easy run-walk, from February", dose: "one a week, 20–30 min" },
    ],
    note: "Easy enough to hold a conversation in full sentences. A flat walk rarely gets there. One go a week floats to whichever weekday is free; the rest rides on the weekend. It starts in December in BC, where the bike goes every day but the gym day, about two easy hours a week, and reaches the full amount by Jan 18. The run-walk counts toward the total and goes on Sunday.",
  },
  {
    id: "knees",
    tile: { big: "Knees" },
    short: "Knees",
    name: "Knees and shins",
    kind: "joint",
    when: "With the jumps",
    time: "12 min",
    items: [
      { name: "Backwards sled, or backwards treadmill walk", dose: "5 min" },
      { name: "Wall tibialis raise", dose: "2 × 20" },
      { name: "Slow step-up, knee over toe", dose: "2 × 10 a leg" },
    ],
    note: "For the tib raise, stand with your back to a wall, heels a foot out and legs straight, and lift the toes toward the shins.",
  },
  {
    id: "hips",
    tile: { big: "Hips" },
    short: "Hips",
    name: "Hips and calves",
    kind: "joint",
    when: "Sunday",
    time: "12 min",
    items: [
      { name: "Knee raises on the roman chair", dose: "2 × 10" },
      { name: "Slow straight-knee calf raise, leg press or a step", dose: "2 × 12" },
      { name: "Reverse hyper on a flat bench", dose: "2 × 12" },
    ],
    note: "For the reverse hyper, lie face down with your hips at the end of the bench and raise straight legs until they're level with the body, never higher.",
  },
];

export const pieceById = (id: PieceId): Piece => PIECES.find((p) => p.id === id)!;

/** Which piece names a day when several share it: the heavy day, then bench, jumps, cardio. */
export const KIND_RANK: Record<PieceKind, number> = { heavy: 0, bench: 1, jump: 2, cardio: 3, joint: 4 };

/** One piece of a day, with minutes where the piece is Zone 2. */
export interface Slot {
  id: PieceId;
  minutes?: number;
}

export interface WeekDay {
  day: string;
  slots: Slot[];
  /** A line under the tile, for a session that can move. */
  note?: string;
  /** The piece that names the tile, where the usual ranking picks the wrong one. */
  lead?: PieceId;
}

/**
 * Four fixed sessions and one that floats. The heavy day is Monday, when the
 * machines are freest, the chest and arms day follows midweek, and the weekend
 * is jumps and cardio, with the paused press after Saturday's jumps. Asked for
 * on November 28, 2026, in three passes, when those two were bench volume and
 * the light paused bench: the first had the bench on Monday, Wednesday and
 * Friday, which made four days running from Friday to Monday; the second cut
 * the bench to two days; the third put the light bench back on Saturday,
 * where it adds no day. No run of days is longer than three.
 */
export const NORMAL_WEEK: WeekDay[] = [
  { day: "Mon", slots: [{ id: "H" }] },
  { day: "Tue", slots: [] },
  { day: "Wed", slots: [{ id: "Z", minutes: 60 }], note: "any free weekday" },
  { day: "Thu", slots: [{ id: "J2" }, { id: "B2" }, { id: "I" }] },
  { day: "Fri", slots: [] },
  { day: "Sat", slots: [{ id: "J" }, { id: "B3" }, { id: "Z", minutes: 20 }, { id: "knees" }], lead: "J" },
  { day: "Sun", slots: [{ id: "Z", minutes: 60 }, { id: "hips" }] },
];

export const RULES: { rule: string; detail: string }[] = [
  {
    rule: "Five sessions a week at most.",
    detail: "Saturday and Sunday are two of them, for the jumps and the cardio. No run of days is longer than three.",
  },
  {
    rule: "The heavy day goes on a weekday, once every 5–9 days.",
    detail: "Monday when it's free, since the machines are. Fed, and never the day after jumps or intervals. A week with no free weekday skips it, which costs nothing once in a while.",
  },
  {
    rule: "The day after the heavy day is Zone 2 or rest.",
    detail: "No jumps and no pressing.",
  },
  {
    rule: "Leave a day between chest days.",
    detail: "Monday's heavy day, Thursday's chest and arms and a paused press after Saturday's jumps. Never on Sunday, the day before the heavy day. In a week the weekdays can't carry Thursday's session, it takes the paused press's place on Saturday.",
  },
  {
    rule: "Jumps come first and fresh.",
    detail: "First in their session, and never the day after intervals or the heavy day.",
  },
  {
    rule: "Cardio and the joint blocks ride along.",
    detail: "Zone 2 and the two joint blocks attach to any session. One Zone 2 go floats to whichever weekday is free, and goes on the weekend when none is.",
  },
];

/** The order within one visit. A short bike or sled warmup is the one exception. */
export const VISIT_ORDER = ["Jumps", "Heavy or press", "Helpers", "Intervals", "Zone 2", "Joint blocks"];

export interface ShortWeek {
  free: string;
  weekdays: Slot[][];
  saturday: Slot[];
  sunday: Slot[];
  note?: string;
}

/** The weekend always happens, so a short week is a question of free weekdays. */
export const SHORT_WEEKS: ShortWeek[] = [
  {
    free: "3",
    weekdays: [[{ id: "H" }], [{ id: "Z", minutes: 60 }], [{ id: "J2" }, { id: "B2" }, { id: "I" }]],
    saturday: [{ id: "J" }, { id: "B3" }, { id: "Z", minutes: 20 }, { id: "knees" }],
    sunday: [{ id: "Z", minutes: 60 }, { id: "hips" }],
    note: "The normal week.",
  },
  {
    free: "2",
    weekdays: [[{ id: "H" }], [{ id: "J2" }, { id: "B2" }, { id: "I" }]],
    saturday: [{ id: "J" }, { id: "B3" }, { id: "Z", minutes: 20 }, { id: "knees" }],
    sunday: [{ id: "Z", minutes: 75 }, { id: "hips" }],
    note: "If the two days are back to back, the second is Zone 2, and Saturday takes chest and arms in place of the paused press.",
  },
  {
    free: "1",
    weekdays: [[{ id: "H" }, { id: "Z", minutes: 15 }]],
    saturday: [{ id: "J" }, { id: "B2" }, { id: "knees" }],
    sunday: [{ id: "Z", minutes: 75 }, { id: "hips" }],
    note: "If that day is Friday, Saturday is Zone 2 and the knees block, Sunday opens with the jumps and then chest and arms, and the next heavy day waits for Tuesday.",
  },
  {
    free: "0",
    weekdays: [],
    saturday: [{ id: "J" }, { id: "B2" }, { id: "knees" }],
    sunday: [{ id: "Z", minutes: 75 }, { id: "hips" }],
    note: "No heavy day. It goes on the first free weekday after.",
  },
];

export type GoalState = "open" | "done" | "climbing" | "new";

export const GOALS: { name: string; target: string; plan: string; state: GoalState }[] = [
  {
    name: "Trap bar deadlift",
    target: "300 × 5",
    plan: "Done Dec 14. Capped at 240 from here by choice, since the lower back felt strained again that evening: one easy set of 5, last on the heavy day, to keep the movement. No more 300s, and no test in June.",
    state: "done",
  },
  {
    name: "Smith squat",
    target: "225 × 5",
    plan: "Done Dec 9. The Smith is finished, to spare the spine, and the Bulgarian split squat has its slot: about 60 a hand for 6 a leg is the same work.",
    state: "done",
  },
  {
    name: "Pullups",
    target: "10 reps",
    plan: "Done Oct 25. Six sets of 5 a week hold it, and a max set at each block's end.",
    state: "done",
  },
  {
    name: "Dips",
    target: "10 reps",
    plan: "At target since August. One set of 10 a week holds it.",
    state: "done",
  },
  {
    name: "Bench press",
    target: "225 × 5",
    plan: "175 × 5 on Nov 5, and set aside on Dec 15 by choice: every press went to an incline for chest size, so the flat number isn't trained. A flat set of 5 now and then would give a reading.",
    state: "open",
  },
  {
    name: "Chest, arms and shoulders",
    target: "bigger",
    plan: "Three chest days a week, about 14 hard sets, every press on an incline at about 30°, on the bar, the machine or dumbbells alike, with a fly, curls, pushdowns and lateral raises, and forearm work once the right wrist isn't sore. Read it from a tape at the nipple line once a month, a photo in the same light, and the reps at a fixed weight on Thursday's first press. The cut slows it, so expect the most after the cut ends.",
    state: "new",
  },
  {
    name: "Resting heart rate",
    target: "low-to-mid 50s",
    plan: "From one reading of 60 on Sep 5. Counted by hand on waking, when you can. An estimate; genetics moves it a lot.",
    state: "new",
  },
  {
    name: "Abs",
    target: "visible",
    plan: "A cut: 2,400 kcal from Jan 18, protein at 180, about a pound a week, which reaches 175–178 around early April; the end of May is the limit. The scale figure is a guess, so the mirror and the waist tape decide. Then back to 2,800.",
    state: "new",
  },
  {
    name: "Dunk",
    target: "touch 6–8 in over the rim",
    plan: "You're 6 ft 4, could nearly graze one in before August, and just about palm the ball. The approach jumps reach for a spot on the gym wall, air time on slow-motion film tracks the jump every four weeks, and a hoop, when one is near, is the test. The cut and the jumps both move it.",
    state: "new",
  },
  {
    name: "Half marathon",
    target: "October 2027",
    plan: "The TCS Toronto Waterfront half, on Oct 17 if it keeps its Sunday. One easy run-walk a week from February, inside the Zone 2 hours. The 16-week build starts Jun 28, after this block, with the jumps down to one session.",
    state: "new",
  },
];

export const CALENDAR: { when: string; what: string; detail: string; travel?: boolean }[] = [
  {
    when: "Nov 5 – 20",
    what: "The last stretch, as drawn",
    detail: "Trap bar 290, squat 215 then 220.",
  },
  { when: "Nov 21 – 29", what: "Mexico", detail: "The away routine if you feel like it, and a lot of walking.", travel: true },
  {
    when: "Wed Dec 9",
    what: "The squat goal",
    detail: "225 × 5, with the trap bar at 295. The Smith's last set.",
  },
  {
    when: "Mon Dec 14",
    what: "The trap bar goal",
    detail: "300 × 5. The lower back felt strained again that evening, so the trap bar is capped at 240 from here.",
  },
  {
    when: "Dec 15 – 20",
    what: "A week off",
    detail: "Walks, nothing more.",
  },
  {
    when: "Mon Dec 21",
    what: "Trial heavy day",
    detail: "The new heavy day, at home: the leg press goes in, and the trap bar goes last at 240. The press is on an incline from here, and Dec 21, Dec 23 and Dec 29 find where each tool starts.",
  },
  {
    when: "Dec 24 – about Jan 15",
    what: "BC, one gym day a week",
    detail: "The heavy day at a gym there, on Dec 29 and then weekly. At home, a bike and one 25 lb dumbbell: jumps, pushups, rows and curls on Thursday and Saturday, and the bike every day but the gym day, easy on all but Thursday. The week off and these weeks stand in for January's deload.",
    travel: true,
  },
  {
    when: "Mon Jan 4",
    what: "The next block starts, in BC",
    detail: "Two more weeks on the BC shape. The gym day takes two more sets of incline press and lateral raises with the heavy day. Food as now.",
  },
  {
    when: "Mon Jan 18",
    what: "The full week, and the cut",
    detail: "Home. The four fixed sessions and the floating one, and 2,400 kcal with protein at 180, which works out to about a pound a week.",
  },
  {
    when: "February",
    what: "The first run-walk",
    detail: "One a week on a weekend, 20 minutes to start.",
  },
  {
    when: "After BC – Jun 27",
    what: "Blocks of 4–5 weeks",
    detail: "A deload after each. Each block ends with a max set of pullups and three standing jumps on slow-motion film, for air time. The jump gets tested at a hoop whenever one is near.",
  },
  {
    when: "About early April",
    what: "The cut ends",
    detail: "Back to 2,800 when the scale reaches 175–178 or the abs show. A stalled press doesn't end it. Jun 1 is the limit.",
  },
  {
    when: "Jun 28 – Oct 17",
    what: "Half marathon build",
    detail: "Sixteen weeks to the TCS Toronto Waterfront half, planned in June. Outside this block.",
  },
];

export const STARTING_WEIGHTS: { group: string; rows: { name: string; start: string; then: string }[] }[] = [
  {
    group: "Heavy full body",
    rows: [
      { name: "Incline press, top set", start: `Found on Dec 21, on whichever tool is free: sets of 5, a step up each time, until one leaves two reps. First guesses: ${pressWeight("top", "bar")} on the bar, ${pressWeight("top", "machine")} on the machine, ${pressWeight("top", "dumbbell")} a hand`, then: "A step up when it reaches 7 clean reps on the bar, or 8 on the machine or dumbbells; a step down after two heavy days under 5" },
      { name: "Incline press, back-offs", start: "The weight of Thursday's first press on that tool", then: "Follows it" },
      { name: "Bulgarian split squat", start: "Where December leaves it: 50 a hand on Dec 14, with 55 and 60 on the two trial days if they go. About 60 a hand for 6 a leg matches the Smith's 225 × 5, give or take 10: 40 × 6 on Nov 7 felt like that day's 175", then: "+5 a hand when both sets of 6 are clean on both legs" },
      { name: "Leg press", start: "Found on the trial days, Dec 21 and Dec 29: the weight where 8 leaves three reps", then: "More weight when both sets reach 8 with two reps left" },
      { name: "Pullups, dips", start: "2 × 5 and 1 × 10, bodyweight", then: "Hold" },
      { name: "Trap bar", start: "240 × 5 after 150 × 5, no belt, last. The 45, the 35 and the 10 a side", then: "It doesn't. If the back flags at 240 or under, it comes out" },
    ],
  },
  {
    group: "Chest days",
    rows: [
      { name: "Incline press 3 × 8 to 10", start: `First guesses: ${PRESS_START.bar} on the bar, from 145 × 8 × 3 flat on Nov 8 and 15, taken about a fifth down; ${PRESS_START.machine} on the machine and ${PRESS_START.dumbbell} a hand, with nothing logged behind them. Settle each where 8 leaves two reps, on Dec 21, 23 and 29`, then: "Its own count on each tool: a step up when all three sets reach 10, then back to 8s" },
      { name: "Incline press, second tool, 2 × 8 to 12", start: `First guesses: ${pressWeight("second", "bar")} on the bar, ${pressWeight("second", "machine")} on the machine, ${pressWeight("second", "dumbbell")} a hand`, then: "A step up when both sets reach 12" },
      { name: "Paused incline press 3 × 8 to 12", start: `First guesses: ${pressWeight("paused", "bar")} on the bar, ${pressWeight("paused", "machine")} on the machine, ${pressWeight("paused", "dumbbell")} a hand. Settle where a first set of 12 leaves a rep or two`, then: "Its own count on each tool: a step up when all three sets reach 12, then back to 8s" },
      { name: "Cable fly", start: "17.5 a hand, a guess from 22.5 a hand for 7 on Nov 15", then: "19 a hand, then 20.5, when both sets reach 15" },
      { name: "Cable row", start: "120, since 150 × 5 was at failure on Nov 19", then: "The next pin when both sets reach 12" },
      { name: "Dumbbell lateral raise", start: "10 a hand", then: "The next dumbbell when both sets reach 15" },
      { name: "Triceps pushdown", start: "Where 12 leaves 2 reps", then: "A step when both sets reach 15" },
      { name: "Bayesian cable curl", start: "20.5 a side, since 25.5 went 8 and 7 on Nov 15. The incline dumbbell stand-in starts at 20 a hand", then: "22.5 a side when both sets reach 15" },
      { name: "Reverse curl and wrist curl", start: "Not until the right wrist isn't sore. Then light, where 15 leaves 3 reps", then: "A step when both sets reach 15" },
      { name: "Seated Y raise", start: "20", then: "Hold" },
    ],
  },
  {
    group: "Jumps",
    rows: [
      { name: "Pogos, depth and approach jumps", start: "Bodyweight, the same box as now", then: "Hold" },
      { name: "Weighted jumps", start: "20 a hand", then: "Hold" },
      { name: "Lying leg curl", start: "The last clean heavy-lower weight in December", then: "Hold" },
    ],
  },
  {
    group: "Joint blocks and cardio",
    rows: [
      { name: "Backwards sled or treadmill", start: "Steady steps for 5 min", then: "Hold" },
      { name: "Wall tibialis raise", start: "Bodyweight, heels a foot out", then: "Heels further out at 20, then one leg" },
      { name: "Slow step-up", start: "Bodyweight, a low step", then: "A higher step, then dumbbells" },
      { name: "Knee raises", start: "Bodyweight", then: "Slower, then a light dumbbell between the feet" },
      { name: "Straight-knee calf raise", start: "Where 12 leaves 2 reps", then: "A step when both sets reach 15" },
      { name: "Reverse hyper", start: "Bodyweight", then: "A 2-second hold at level" },
      { name: "Intervals", start: "The bike level where the fourth interval is barely held", then: "A level up when the fourth is comfortable" },
      { name: "Run-walk, from February", start: "1 min running, 2 walking, for 20 min", then: "Longer runs between the walks, to 30 min unbroken by June" },
    ],
  },
];

export const CUT: { what: string; why: string }[] = [
  { what: "The stretch day and the two home off days", why: "None serves a goal directly. Pogos moved to the jump day and calf raises to the hips-and-calves block." },
  { what: "Direct ab work", why: "Abs show when the fat comes off, which is the cut's job, and the crunch machine flexes the spine under load. The knee raise stays, for the hip flexors." },
  { what: "The trunk block, Copenhagen plank and overhead hold", why: "Left out by choice on Nov 4." },
  { what: "The heavy trap bar", why: "Capped at 240 by choice on Dec 14, after the lower back felt strained again the evening of the 300. One easy set keeps the movement, and the split squat and the leg press carry the load. The weekly triple and June's test went with it." },
  { what: "Lat pulldown", why: "Pullups do its job, and most of the pulling is pullups by choice." },
  { what: "Light lower days and the lower-body back-off sets", why: "One hard day a week holds the legs." },
  { what: "The Smith squat", why: "Out since 225 × 5 closed on Dec 9, by choice on Nov 28: too much load on the spine. The split squat has its slot on the heavy day, and came off Saturday to make room." },
  { what: "The flat bench, and the 225 number with it", why: "Set aside by choice on Dec 15. Every press went to an incline for chest size, on the bar, the machine or dumbbells alike. Dips and the fly keep the lower chest worked." },
  { what: "Back in on Dec 14: the cable fly and the Bayesian curl", why: "Cut in November as more work on tissue the bench and pullups already load. They came back when a bigger chest and arms became the aim." },
];

export const HYPERMOBILITY: string[] = [
  "Every rule on the program page still stands, and still no leg extensions.",
  "A jump set ends when a landing gets loud or a knee drifts in.",
  "Joint blocks run slow and stop at the first real stretch. No full-depth ATG work, Jefferson curls, couch stretch or elephant walks.",
  "The incline sits at about 30° and never past 45°, where the press becomes a shoulder press.",
  "A dumbbell press stops where the bar would, with the upper arms about level with the torso.",
  "A fly stops at the first real stretch, a lateral raise at shoulder height and a pushdown short of lockout. A wrist curl never bends the wrist back past straight.",
  "On the leg press the hips stay on the pad and the knees never lock.",
  "Heavy bag with wraps and gloves, punching through the bag, never into the air. The rower only while the back is quiet.",
  "Deloads every 4–5 weeks from BC on: same sessions, weights down 10–15%, intervals out.",
  "The run-walk grows by a few minutes a week at most, and stops for a sore joint, not for hard breathing.",
];

export const BEFORE: string[] = [
  "Film three standing jumps from the side at 240 frames a second, for a first air time. Frames in the air ÷ 240 is the time in seconds, and 48.3 × that time squared is the height in inches.",
  "Resting heart rate on waking, a full 60-second count at the wrist, when you can. None has been logged since Sep 5.",
  "Zone 2 starts in BC in December, on the bike there: 20 easy minutes on most days and a longer ride on Sunday.",
  "Weigh in on at least four mornings a week, and tape the waist at the navel once a week. Tape the chest at the nipple line once a month.",
  "Find where each tool starts on the incline press: one tool on each of Dec 21, Dec 23 and Dec 29, the Life Fitness press on a home day, at the weight where 8 leaves two reps.",
  "Ask the physio about the right wrist: pressing, gripping, and when forearm work can start.",
  "Find the leg press weight on the two trial heavy days, Dec 21 and Dec 29.",
];
