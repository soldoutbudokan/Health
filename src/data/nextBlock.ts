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
 * muscle gain is predicted to stop, then eased it himself on December 18:
 * 2,500 kcal, not 2,400, about three quarters of a pound a week. The trunk routine, the earlier runs and
 * the new jump drills proposed with it are not in here; they wait on his
 * call.
 *
 * December 15, 2026: the owner offered the bike every day in BC, so Zone 2
 * starts there, where this file had two or three short goes. Later that day
 * he offered longer rides, which took it to about three easy hours a week,
 * and said the house has no headroom, which took the high jumps off its days
 * and put calf raises on the stairs in. On December 19 he offered any amount
 * on the bike there and asked whether the plan made the most of it: the rides
 * went to about four hours a week, with a second hard ride on the second
 * Saturday, and the flight home to January 9. The days to January 3 are in
 * `data/last-stretch.csv`.
 *
 * On December 28 the right wrist was still sore and he asked for cardio every
 * day until he is home, as high as it can be by then. `BC_WEEK` became eight
 * hours on the bike with two hard rides, and the gym day kept only the legs.
 *
 * He also saw no progression in the calendar. A lift's weight still isn't
 * dated, but every card now prints the lift's rule, a panel gives the rules
 * together (`PROGRESSION`), and the cardio is dated: the intervals by the
 * month, Sunday's Zone 2 by the block and the run-walk Sunday by Sunday.
 *
 * The same day he put every press on an incline, with the bar, the machine
 * and dumbbells interchangeable, and set the 225 flat bench aside. So the top
 * set T, the 90% and 35% conversions and the lookup table are gone, each tool
 * keeps its own numbers from `PRESS_START`, and Thursday opens with the
 * incline. One small trial and one set of muscle readings stand behind the
 * incline; Section 11 has them.
 *
 * Later on December 15 he asked for a calendar like the last stretch's, a
 * suggested weight for every lift from what he has done so far, and the
 * pancakes out of the warmup. So this file is no longer only a template. The
 * block's days, January 4 to June 27, are generated from `NORMAL_WEEK`,
 * `BC_WEEK` and `BLOCK_PHASES` by `blockDays()` in
 * `src/lib/nextBlockCalendar.ts`, and every lift points at a row of `LOADS`:
 * a number, the logged sets it comes from, and how it moves. A lift with
 * nothing logged behind it says it is a guess.
 *
 * The sessions got their types in `trainingTypes.ts` on December 21. Nothing in
 * `program.ts` knows about them yet, so none gets a plan comparison.
 */

/** `JH` and `home` are the two BC sessions done at the house, and `HL` its gym day while the wrist rests; no normal week has them. */
import type { AnimId } from "./exerciseAnims";
import type { Challenge } from "@/lib/cardioChallenge";

export type PieceId = "H" | "B2" | "B3" | "J" | "J2" | "I" | "Z" | "knees" | "hips" | "JH" | "home" | "HL";

/** Drives the chip colour: the four session hues the week strip already validates. */
export type PieceKind = "heavy" | "bench" | "jump" | "cardio" | "joint";

/** One line under a lift: a tool it can go on, or what stands in when one is taken. */
export interface Alt {
  when: string;
  /** The stand-in lift. Blank on a press tool, which is the same lift. */
  tool?: string;
  /** Each weight and its reps, so the card can set the weight large. */
  sets: { weight: string; reps: string }[];
  /** How the tool is set up. */
  setup?: string;
  /** Whose last logged sets print under the row. */
  last?: LatestKey;
  /** What it is loaded with, for a deload's weight. */
  kit?: Kit;
  /** The stick figure beside the row. */
  anim?: AnimId;
  /** Where the weight was guessed from, until the tool has been pressed on. */
  guess?: string;
}

export interface Item {
  name: string;
  /** Sets and reps, or time. The weight is the `load`'s. */
  dose: string;
  /** How it is done, in a few words after the dose. */
  cue?: string;
  /** The lift's suggested weight, in `LOADS`. A press line carries its three in `alts`. */
  load?: LoadId;
  /** Warmups print muted and unnumbered. */
  warmup?: boolean;
  /** Printed under the dose. On a press line, one row a tool, drawn from `PRESS_START`. */
  alts?: Alt[];
  /** How a press line moves, printed under its three rows. Every other lift's rule is its `load`'s. */
  rule?: string;
  /** The stick figure beside a line with no `load`. A line with one draws its load's (`animFor()`). */
  anim?: AnimId;
  /** Where the lift is done, printed above the first line at that station. */
  station?: string;
  /** Done back and forth with the line before it, so a bracket joins the two. */
  paired?: boolean;
}

/**
 * A suggested weight for every lift, asked for on December 15, 2026: "based on
 * what I have been able to do thus far". Each row is the number a card prints
 * in bold, the logged sets it comes from, and how it moves. `guess` marks a
 * lift the log has never held, where the number is reasoned from a neighbour
 * and the card says so.
 *
 * A card leads with `start` until the lift is logged inside the block, and
 * with the last logged sets after that (`latestLoads()` in
 * `src/lib/nextBlockCalendar.ts`); a lift that `holds` keeps its number in
 * bold throughout. A deload's card leads with `deloadOf()` that number, and its
 * sets don't stand in for the last ones after it. `log` is the name `data/workouts.csv` files the lift
 * under, so log it under that name. Where `sets` and `top` are given, every
 * set reaching `top` is the cue to go up a `step`, and the card prints it.
 *
 * The trial on December 29 moves some of these before the block starts: the
 * leg press, the presses, and the split squat if both its sets reach 8. Change
 * `start` and `from` here when it does.
 */
export type LoadId =
  | "splitSquat"
  | "legPress"
  | "pullups"
  | "dips"
  | "trapBar"
  | "row"
  | "fly"
  | "lateral"
  | "pushdown"
  | "curl"
  | "inclineCurl"
  | "reverseCurl"
  | "wristCurl"
  | "yRaise"
  | "pogo"
  | "depth"
  | "approach"
  | "weightedJump"
  | "legCurl"
  | "intervals"
  | "zone2"
  | "runWalk"
  | "backSled"
  | "tib"
  | "stepUp"
  | "kneeRaise"
  | "calf"
  | "reverseHyper"
  | "pushups"
  | "oneArmRow"
  | "dbCurl"
  | "bridge";

export type LoadGroup = "Heavy full body" | "Chest days" | "Jumps" | "Joint blocks and cardio" | "At home in BC";

export const LOAD_GROUPS: LoadGroup[] = ["Heavy full body", "Chest days", "Jumps", "Joint blocks and cardio", "At home in BC"];

export interface Load {
  group: LoadGroup;
  /** The row's name under Starting weights. */
  name: string;
  /** The suggested weight, as a card prints it in bold. */
  start: string;
  /** What follows the figure under Starting weights, with its own comma. The cards leave it to the rule. */
  tail?: string;
  /** The logged sets the number comes from. */
  from: string;
  /** How it moves, as a card prints it after "Goes up:". A lift that `holds` says so in full. */
  then: string;
  /** Nothing in the log stands behind the number. */
  guess?: boolean;
  /** It doesn't climb, so a card keeps the number in bold however often the lift is logged. */
  holds?: boolean;
  /** Printed after a logged weight: " a hand", " a side". */
  unit?: string;
  /** The names `data/workouts.csv` files it under. */
  log?: string[];
  /** The log's weight times this is the card's figure: the fly is logged as both handles. */
  scale?: number;
  /** Work sets, and the top of the rep range. Every set reaching it is the cue to go up a `step`. */
  sets?: number;
  top?: number;
  step?: string;
  /** What it is loaded with, for a deload's weight. A lift with no number has none. */
  kit?: Kit;
}

/**
 * What a lift is loaded with, and so the weights it can take: the bar and the
 * dumbbells go in 5s, the leg press and the big stacks in 10s, the curl and fly
 * stack reads 2.5 and then up in 5s with two 1.5 lb add-ons, and the trap bar
 * is 60 lb with one 45, 35, 25 and 10 a side. The 5s aren't always there.
 */
export type Kit = "fives" | "tens" | "cable" | "trapBar";

const TRAP_BAR = [45, 35, 25, 10].reduce((sums, p) => [...sums, ...sums.map((s) => s + p)], [0]).map((s) => 60 + 2 * s);

const MAKES: Record<Kit, (lbs: number) => boolean> = {
  fives: (x) => x % 5 === 0,
  tens: (x) => x % 10 === 0,
  cable: (x) => [2.5, 4, 5.5].some((o) => x >= o && (x - o) % 5 === 0),
  trapBar: (x) => TRAP_BAR.includes(x),
};

/**
 * A deload's weight: of the ones the kit makes, the nearest to an eighth off,
 * which is the middle of 10 to 15%, and the lighter of two as near. The cards
 * printed the range itself until December 22, 2026, "110.5–117", which no bar
 * can be loaded to. A light dumbbell may have nothing nearer than itself.
 */
export function deloadOf(lbs: number, kit: Kit): number {
  const aim = lbs * 0.875;
  let best = lbs;
  for (let x = lbs; x > 0; x -= 0.5) if (MAKES[kit](x) && Math.abs(x - aim) <= Math.abs(best - aim)) best = x;
  return best;
}

export const LOADS: Record<LoadId, Load> = {
  splitSquat: {
    group: "Heavy full body",
    name: "Bulgarian split squat",
    start: "45 a hand",
    from: "45 a hand went 6 and 6 on Dec 5 and 50 did on Dec 14, so this is a step back on purpose, chosen on Dec 22: reps first, then weight. Dec 29 is the first go. About 60 a hand for 6 a leg is the Smith's 225 × 5, give or take 10, and at a rep a week that comes in early March.",
    then: "+5 a hand and back to 6 when both sets reach 8 clean on both legs",
    unit: " a hand",
    log: ["Bulgarian split squat"],
    sets: 2,
    top: 8,
    step: "+5 a hand",
    kit: "fives",
  },
  legPress: {
    group: "Heavy full body",
    name: "Leg press",
    start: "230",
    tail: ", on trial from Dec 29",
    from: "Nothing logged on the machine downtown. A guess from the Smith's 225 × 5 on Dec 9 and 135 × 7 on the hack squat a year ago: one set of 8 at 180 to learn the machine, then 230. If it takes the rack's plates, that is the 45, the 35, the 25 and the 10 a side. Dec 29 went 2 × 12 at 150 with reps left on a Precor in BC, a different machine, so the start holds at his word.",
    then: "More weight when both sets reach 8 with two reps left",
    guess: true,
    log: ["Leg press"],
    kit: "tens",
  },
  pullups: {
    group: "Heavy full body",
    name: "Pullups",
    start: "Bodyweight",
    from: "2 × 5 on most upper days since August, and 10 in one set on Oct 25 and Nov 8.",
    then: "Holds, with a max set on each deload week's Saturday",
    holds: true,
    log: ["Pullups"],
  },
  dips: {
    group: "Heavy full body",
    name: "Dips",
    start: "Bodyweight",
    from: "10 in one set since Aug 8, last on Nov 5.",
    then: "Holds",
    holds: true,
    log: ["Dips"],
  },
  trapBar: {
    group: "Heavy full body",
    name: "Trap bar deadlift",
    start: "240",
    tail: ", capped",
    from: "300 × 5 on Dec 14, and capped at 240 by choice that evening. On the 60 lb bar 150 is the 45 a side, and 240 the 45, the 35 and the 10.",
    then: "Holds at the cap. It comes out if the back flags at 240 or under",
    holds: true,
    log: ["Trap bar deadlift"],
    kit: "trapBar",
  },
  row: {
    group: "Chest days",
    name: "Cable row",
    start: "120",
    from: "150 × 5 was right at failure on Nov 19, and 130 went 6 and 6 on a tired Nov 15. 120 leaves room for sets of 8 to 12.",
    then: "The next pin, 10 lb, when both sets reach 12",
    log: ["Cable row"],
    sets: 2,
    top: 12,
    step: "the next pin",
    kit: "tens",
  },
  fly: {
    group: "Chest days",
    name: "Cable fly",
    start: "17.5 a hand",
    from: "22.5 a hand went 7 on Nov 15 and 5 on Oct 25. 17.5 is the stack number under it, for sets of 12 to 15.",
    then: "The next setting when both sets reach 15: 19 a hand, 20.5, then 22.5",
    unit: " a hand",
    log: ["Cable fly"],
    scale: 0.5,
    sets: 2,
    top: 15,
    step: "the next setting",
    kit: "cable",
  },
  lateral: {
    group: "Chest days",
    name: "Dumbbell lateral raise",
    start: "10 a hand",
    from: "12.5 on the cable went 4 and 3 on Aug 26, and 15 lb dumbbells went 6 and 7 in early 2025. 10 a hand should reach sets of 10 to 15.",
    then: "The next dumbbell when both sets reach 15",
    unit: " a hand",
    log: ["Dumbbell lateral raise", "Lateral raise"],
    sets: 2,
    top: 15,
    step: "the next dumbbell",
    kit: "fives",
  },
  pushdown: {
    group: "Chest days",
    name: "Cable triceps pushdown",
    start: "37.5",
    from: "Nothing logged. A guess from the one-arm curl on the same stack, 25.5 for 8: two arms pushing down should manage about half as much again for 12. Low on purpose.",
    then: "The next stack number, 5 lb, when both sets reach 15",
    guess: true,
    log: ["Cable triceps pushdown", "Triceps pushdown"],
    sets: 2,
    top: 15,
    step: "the next stack number",
    kit: "cable",
  },
  curl: {
    group: "Chest days",
    name: "Bayesian cable curl",
    start: "20.5 a side",
    from: "25.5 a side went 8 and 7 on Nov 15, with the form going on the last reps, so 20.5 for sets of 10 to 15.",
    then: "22.5 a side when both sets reach 15",
    unit: " a side",
    log: ["Bayesian cable curl"],
    sets: 2,
    top: 15,
    step: "22.5 a side",
    kit: "cable",
  },
  inclineCurl: {
    group: "Chest days",
    name: "Incline dumbbell curl, when the cables are taken",
    start: "20 a hand",
    from: "25 a hand went 8 and 8 on Nov 19.",
    then: "25 a hand when both sets reach 15",
    unit: " a hand",
    log: ["Incline dumbbell curl"],
    sets: 2,
    top: 15,
    step: "25 a hand",
    kit: "fives",
  },
  reverseCurl: {
    group: "Chest days",
    name: "Reverse curl",
    start: "10 a hand",
    from: "Nothing logged. A guess at under half the incline curl's 25 a hand, light for a wrist coming back.",
    then: "The next dumbbell when both sets reach 15",
    guess: true,
    unit: " a hand",
    log: ["Reverse curl"],
    sets: 2,
    top: 15,
    step: "the next dumbbell",
    kit: "fives",
  },
  wristCurl: {
    group: "Chest days",
    name: "Wrist curl",
    start: "10 a hand",
    from: "Nothing logged. Light on purpose, and the wrist never bends back past straight.",
    then: "The next dumbbell when both sets reach 15",
    guess: true,
    unit: " a hand",
    log: ["Wrist curl", "Dumbbell wrist curl"],
    sets: 2,
    top: 15,
    step: "the next dumbbell",
    kit: "fives",
  },
  yRaise: {
    group: "Chest days",
    name: "Seated Y raise",
    start: "20",
    tail: ", held",
    from: "20 × 5 twice on every upper day since Aug 22, last on Nov 19.",
    then: "Holds",
    holds: true,
    log: ["Seated Y raise"],
    kit: "fives",
  },
  pogo: {
    group: "Jumps",
    name: "Pogo hops",
    start: "Bodyweight",
    from: "2 × 20 on four stretch days in August, last on Aug 19.",
    then: "Holds",
    holds: true,
    log: ["Pogo hops"],
  },
  depth: {
    group: "Jumps",
    name: "Depth jumps",
    start: "Bodyweight",
    tail: ", off the same box as now",
    from: "2 × 5 on the light lower days, last on Dec 5. The box height was never logged, so keep the box.",
    then: "Holds",
    holds: true,
    log: ["Depth jumps"],
  },
  approach: {
    group: "Jumps",
    name: "Approach jumps",
    start: "Bodyweight",
    tail: ", at a spot on the wall you can just touch",
    from: "Never logged as its own lift. Reach for the same spot on the wall each week, and add no weight.",
    then: "A higher spot once most of a session's jumps touch it",
    log: ["Approach jumps"],
  },
  weightedJump: {
    group: "Jumps",
    name: "Weighted jumps",
    start: "20 a hand",
    tail: ", held",
    from: "20 a hand for 5 and 5 on the light lower days since Aug 23, last on Dec 5.",
    then: "Holds",
    holds: true,
    unit: " a hand",
    log: ["Weighted jumps"],
    kit: "fives",
  },
  legCurl: {
    group: "Jumps",
    name: "Lying leg curl",
    start: "140",
    tail: ", held",
    from: "140 × 5 twice on the last four heavy lowers, the latest on Dec 14.",
    then: "Holds",
    holds: true,
    log: ["Lying leg curl"],
    kit: "tens",
  },
  intervals: {
    group: "Joint blocks and cardio",
    name: "Intervals",
    start: "By feel",
    tail: ", no level logged yet",
    from: "No bike level, speed or heart rate is in the log. The first session finds the level where each interval's last minute allows only a few words.",
    then: "4 × 3 min in January and 4 × 4 from February, then about 1% faster at the same level each time, and the next level at 5%",
    log: ["Bike intervals", "House bike intervals", "Intervals"],
  },
  zone2: {
    group: "Joint blocks and cardio",
    name: "Zone 2",
    start: "By feel",
    tail: ", no level logged yet",
    from: "Nothing in the log gives a bike level or a treadmill speed. On the treadmill, 3.5 to 4 mph at 10 to 12% is a first try: speed it up until you can talk in full sentences and no more.",
    then: "About 1% faster at the same level, only while you can still talk, and the next level at 5%. Sunday's grows by the block: 60 min, then 75, then 90",
    log: ["Zone 2", "Bike", "House bike", "Elliptical", "Incline walk"],
  },
  runWalk: {
    group: "Joint blocks and cardio",
    name: "Easy run, from Feb 7",
    start: "An easy jog",
    tail: ", slow enough to talk",
    from: "No running is in the log, so the pace is whatever leaves you able to talk in full sentences. Feb 7 is 20 minutes, unbroken if it comes easily, with a walk break if it doesn't.",
    then: "By the Sunday ladder on the calendar: 30 min on Mar 21 and 50 by Jun 6, with a second short run on Wednesday from Mar 3. A Sunday that left a shin, Achilles or knee sore repeats, and the rest slide a week",
    log: ["Run", "Easy run", "Run-walk", "Treadmill run"],
  },
  backSled: {
    group: "Joint blocks and cardio",
    name: "Backwards sled or treadmill",
    start: "A slow walk",
    from: "The backwards treadmill walk went 5 minutes on Oct 7, with no speed logged. On the sled, the lightest setting that still works the legs.",
    then: "Holds",
    holds: true,
    log: ["Backwards treadmill walk", "Backwards sled"],
  },
  tib: {
    group: "Joint blocks and cardio",
    name: "Wall tibialis raise",
    start: "Bodyweight",
    tail: ", heels a foot out",
    from: "Never logged.",
    then: "Heels further out at 20, then one leg",
    log: ["Wall tibialis raise"],
  },
  stepUp: {
    group: "Joint blocks and cardio",
    name: "Slow step-up",
    start: "Bodyweight",
    tail: ", on a low step",
    from: "Never logged.",
    then: "A higher step, then dumbbells",
    log: ["Slow step-up"],
  },
  kneeRaise: {
    group: "Joint blocks and cardio",
    name: "Knee raises",
    start: "Bodyweight",
    from: "Never logged.",
    then: "Slower, then a light dumbbell between the feet",
    log: ["Knee raises"],
  },
  calf: {
    group: "Joint blocks and cardio",
    name: "Straight-knee calf raise",
    start: "Bodyweight",
    tail: ", one leg at a time, off a step",
    from: "10 a side went twice off a step on Aug 18 and 19, three seconds down. 12 a side is the next step from there. In BC it goes on the stairs twice a week, offered on Dec 15.",
    then: "A dumbbell in the far hand when both sets reach 15, the 25 in BC",
    log: ["Slow single-leg calf raise", "Calf raise"],
    sets: 2,
    top: 15,
    step: "hold a dumbbell",
  },
  reverseHyper: {
    group: "Joint blocks and cardio",
    name: "Reverse hyper",
    start: "Bodyweight",
    from: "Never logged.",
    then: "A 2-second hold at level",
    log: ["Reverse hyper"],
  },
  pushups: {
    group: "At home in BC",
    name: "Pushups",
    start: "Bodyweight",
    from: "No recent sets are logged, so the first set finds the count: stop two short of the last clean one.",
    then: "Feet raised, or three seconds down, once all three sets pass 15",
    log: ["Pushups"],
  },
  oneArmRow: {
    group: "At home in BC",
    name: "One-arm dumbbell row",
    start: "25",
    tail: ", the one dumbbell there",
    from: "The cable row's 150 × 5 says 25 is light, which is why the sets are 15 and slow.",
    then: "A pause at the top when 15 is easy",
    log: ["One-arm dumbbell row"],
  },
  dbCurl: {
    group: "At home in BC",
    name: "Dumbbell curl",
    start: "25",
    tail: ", the one dumbbell there",
    from: "25 a hand went 8 and 8 on the incline curl on Nov 19. Standing is a little easier, so 12 may take a week or two.",
    then: "Reps to 12 a side, then three seconds down",
    log: ["Dumbbell curl"],
  },
  bridge: {
    group: "At home in BC",
    name: "Hamstring bridge hold",
    start: "Bodyweight",
    from: "30 seconds twice in the daily routine since November.",
    then: "Holds",
    holds: true,
    log: ["Hamstring bridge hold"],
  },
};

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

/** Where each tool's first guess comes from, for the Starting weights table. */
export const PRESS_FROM: Record<PressTool, string> = {
  bar: "145 × 8 × 3 flat on Nov 8 and 15 and 175 × 5 on Nov 5, taken about a fifth down for the incline and a month without pressing. The only incline in the log is 100 × 5 on Aug 4, after the flat sets on a tired day.",
  machine: "150 × 6 on its flat setting on Nov 12. The incline setting is new, so the guess sits a pin or two under where that would put it.",
  dumbbell: "Nothing logged. Dumbbells run about a sixth under the bar, and the guess sits under that again.",
};

/**
 * A lift's last logged sets are filed under its `LoadId`, a press tool's under
 * these: Saturday's paused press runs lighter, so its rows read its own sets.
 */
export type LatestKey = LoadId | `press-${PressTool}` | `press-${PressTool}-paused`;

export interface PressToolRow {
  id: PressTool;
  name: string;
  /** The label on a day's card. */
  short: string;
  /** The setting as the reference table prints it. */
  setup: string;
  /** What of it a card has to say, under a line that already gives the angle. */
  cue?: string;
  /** Said on its card while `PRESS_START` is a guess. Take it out with the first real number. */
  guess?: string;
  step: string;
  kit: Kit;
  unit: string;
  /** The names `data/workouts.csv` files it under, the paused press included. */
  log: string[];
}

/**
 * What a dunk asks of the jump, for the header's box. Asked for on December
 * 15, 2026. The reach is the owner's own, measured on December 22 at about
 * 2.5 m, which is 98.4 in; a guess of 102 in from his height stood in until
 * then. A dunk wants the hand about 6 in over the 120 in rim, so the jump it
 * needs is 126 less the reach, 27.6 in. The 6 is a rule of thumb, so the page
 * prints a whole inch and keeps its "~".
 */
export const DUNK = { rimIn: 120, overRimIn: 6, reachM: 2.5 };

/** The jump a dunk needs on that reach, in inches. */
export const dunkVerticalIn = DUNK.rimIn + DUNK.overRimIn - DUNK.reachM / 0.0254;

const metres = (inches: number) => `${(inches * 0.0254).toFixed(2)} m`;
/**
 * Heights on the gym wall. It stands in for a hoop since December 22, 2026,
 * when the owner said he can't get to one downtown: a mark's height less the
 * reach is the jump that touches it.
 */
const RIM_MARK = metres(DUNK.rimIn);
const HALFWAY_MARK = metres(DUNK.rimIn + DUNK.overRimIn / 2);
export const DUNK_MARK = metres(DUNK.rimIn + DUNK.overRimIn);

/**
 * The measured jumps, the best of three of each kind, one row a kind a test
 * day. `touchM` is the height the hand reached on the wall. `airTimeS` is the
 * frames in the air over the film's frame rate, for a standing jump or a day
 * the wall can't settle. The approach jump went in on December 21, 2026, since
 * a dunk comes off a run-up. Empty until the first is measured. Only the four
 * deload Saturdays are filmed, by the owner's word; a touch can come from any
 * day.
 */
export type JumpTest = { date: string; kind: "standing" | "approach" } & (
  | { touchM: number; airTimeS?: number }
  | { touchM?: undefined; airTimeS: number }
);
export const JUMP_TESTS: JumpTest[] = [];

/** Height from air time: h = g t² / 8, with g at 386.09 in/s². Physics, not a population average. */
function verticalFromAirTime(airTimeS: number): number {
  return (386.09 * airTimeS * airTimeS) / 8;
}

/** A test's jump in inches: the touch less the reach, or the film where there was no touch. */
export function jumpInches(test: JumpTest): number {
  return test.touchM !== undefined ? test.touchM / 0.0254 - DUNK.reachM / 0.0254 : verticalFromAirTime(test.airTimeS);
}

const PRESS_ANIM: Record<PressTool, AnimId> = { bar: "pressBar", machine: "pressMachine", dumbbell: "pressDumbbell" };

export const PRESS_TOOLS: PressToolRow[] = [
  {
    id: "bar",
    name: "Barbell",
    short: "Bar",
    setup: "Bench at about 30°",
    guess: "A guess, from the flat bench",
    step: "5 lb",
    kit: "fives",
    unit: "",
    log: ["Incline bench press", "Paused incline bench press"],
  },
  {
    id: "machine",
    name: "Life Fitness press",
    short: "Machine",
    setup: "The incline setting, handles on the top notch",
    cue: "The incline setting, handles on the top notch",
    guess: "A guess, from the flat setting",
    step: "The next pin, 10 lb",
    kit: "tens",
    unit: "",
    log: ["Incline chest press (machine)", "Paused incline chest press (machine)"],
  },
  {
    id: "dumbbell",
    name: "Dumbbells",
    short: "Dumbbells",
    setup: "Bench at about 30°, palms turned in if the wrist complains",
    cue: "Palms turned in if the wrist complains",
    guess: "A guess, never logged",
    step: "5 lb a hand",
    kit: "fives",
    unit: " a hand",
    log: ["Incline dumbbell press", "Paused incline dumbbell press"],
  },
];

export type PressLineId = "top" | "backoff" | "first" | "paused";

/** Every press line of the week, and how far it sits from `PRESS_START` on each tool. */
export const PRESS_LINES: {
  id: PressLineId;
  line: string;
  reps: string;
  offset: Record<PressTool, number>;
  /** When the line goes up a step on a tool. */
  then: string;
}[] = [
  {
    id: "top",
    line: "Monday's top set",
    reps: "5 to 7 on the bar, 5 to 8 off it",
    offset: { bar: 15, machine: 10, dumbbell: 5 },
    then: "At 7 clean reps on the bar, or 8 on the machine or dumbbells. Down a step after two heavy days under 5",
  },
  {
    id: "backoff",
    line: "Monday's back-offs",
    reps: "2 × 8 to 10",
    offset: { bar: 0, machine: 0, dumbbell: 0 },
    then: "With Thursday's press on that tool",
  },
  {
    id: "first",
    line: "Thursday's press",
    reps: "3 × 8 to 10",
    offset: { bar: 0, machine: 0, dumbbell: 0 },
    then: "When all three sets reach 10, then back to 8s",
  },
  {
    id: "paused",
    line: "Saturday's paused press",
    reps: "3 × 8 to 12",
    offset: { bar: -10, machine: -10, dumbbell: -5 },
    then: "When all three sets reach 12, then back to 8s",
  },
];

/** A press line's first-guess weight on one tool. */
export function pressWeight(line: PressLineId, tool: PressTool): number {
  return PRESS_START[tool] + PRESS_LINES.find((l) => l.id === line)!.offset[tool];
}

/** The three tools under a press line, each with its own sets. */
function pressAlts(sets: (tool: PressTool) => { line: PressLineId; reps: string }[], paused = false): Alt[] {
  return PRESS_TOOLS.map((t) => ({
    when: t.short,
    setup: t.cue,
    anim: PRESS_ANIM[t.id],
    sets: sets(t.id).map((x) => ({ weight: `${pressWeight(x.line, t.id)}${t.unit}`, reps: x.reps })),
    last: paused ? (`press-${t.id}-paused` as const) : (`press-${t.id}` as const),
    kit: t.kit,
    guess: t.guess,
  }));
}

/** A press line's rule as its card prints it, under the three rows. */
function pressRule(line: PressLineId, also?: string): string {
  const then = PRESS_LINES.find((l) => l.id === line)!.then;
  return `Goes up a step ${then[0].toLowerCase()}${then.slice(1)}.${also ? ` ${also}` : ""}`;
}

export interface Piece {
  id: PieceId;
  /** Chip text where space is short. */
  short: string;
  name: string;
  /** The big word on a week tile, and the line under it. */
  tile: { big: string; sub?: string };
  /** Its word on a calendar cell where another piece names the day. `short` in lower case if absent. */
  cell?: string;
  kind: PieceKind;
  when: string;
  time: string;
  /** About how long it takes, for a day's total. */
  minutes: number;
  items: Item[];
  /** The item whose dose the calendar dates: a day's `Slot.dose` prints in its place. */
  stepped?: LoadId;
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
    time: "about 65 min with warmups",
    minutes: 65,
    items: [
      { name: "Bike or sled, then the shoulder warmup with band pull-aparts", dose: "6 min, easy", warmup: true, anim: "bike" },
      {
        name: "Incline press",
        dose: "A top set, then 2 × 8 to 10 lighter",
        cue: "at about 30°, on whichever is free",
        alts: pressAlts((tool) => [
          { line: "top", reps: tool === "bar" ? "5 to 7" : "5 to 8" },
          { line: "backoff", reps: "2 × 8 to 10" },
        ]),
        rule: pressRule("top", "The back-offs go up with Thursday's press on that tool."),
      },
      { name: "Bulgarian split squat", dose: "2 × 6 to 8 a leg", cue: "from 6 at each new weight", load: "splitSquat" },
      { name: "Leg press", dose: "2 × 8", cue: "on trial: two or three reps left, hips on the pad, knees short of lockout", load: "legPress" },
      { name: "Pullups", dose: "2 × 5", load: "pullups" },
      { name: "Dips", dose: "1 × 10", cue: "straight after the first set of pullups", load: "dips" },
      { name: "Trap bar deadlift", dose: "150 × 5, then 240 × 5", cue: "one easy set, no belt, last", load: "trapBar" },
    ],
    note: "Rest about 2 minutes after the press's top set, the split squats and the trap bar, and about 90 seconds after everything else, which keeps the day near 65 minutes; no session in the block runs past 70. The press goes first because it's the only lift here meant to climb, and this is the one day that is always fed. It is on an incline, like every press since Dec 15, on whichever of the three tools is free, and each tool keeps its own numbers. The top set is as many clean reps as go: seven on the bar, or eight on the machine or dumbbells, puts that tool up a step next time, and two heavy days under 5 bring it down one. The back-offs are sets of 8 to 10, for chest size. The split squat and the leg press carry the legs, with the Smith squat gone to spare the spine. The trap bar is capped at 240 since Dec 14, one easy set that keeps the movement: it stops at the first rep that changes shape, and stays out on a day the back isn't quiet.",
  },
  {
    id: "B2",
    tile: { big: "Chest", sub: "and arms" },
    short: "Chest and arms",
    name: "Chest and arms",
    kind: "bench",
    when: "Thursday, or any weekday two or more days after the heavy day",
    time: "about 35 min",
    minutes: 35,
    items: [
      { name: "Shoulder warmup with band pull-aparts", dose: "3 min", warmup: true, anim: "pullAparts" },
      {
        name: "Incline press",
        dose: "3 × 8 to 10",
        cue: "at about 30°, on whichever is free",
        alts: pressAlts(() => [{ line: "first", reps: "3 × 8 to 10" }]),
        rule: pressRule("first"),
      },
      { name: "Cable row", dose: "2 × 8 to 12", load: "row", station: "At the row" },
      { name: "Seated Y raise", dose: "2 × 5", load: "yRaise", paired: true },
      { name: "Cable fly", dose: "2 × 12 to 15", cue: "to the first real stretch", load: "fly", station: "At the cable stack" },
      { name: "Cable triceps pushdown", dose: "2 × 10 to 15", cue: "short of lockout", load: "pushdown" },
      {
        name: "Bayesian cable curl",
        dose: "2 × 10 to 15 a side",
        load: "curl",
        paired: true,
        alts: [
          {
            when: "Cables taken",
            anim: "inclineCurl",
            tool: "Incline dumbbell curl",
            sets: [{ weight: LOADS.inclineCurl.start, reps: "2 × 10 to 15" }],
            last: "inclineCurl",
            kit: LOADS.inclineCurl.kit,
          },
        ],
      },
      { name: "Dumbbell lateral raise", dose: "2 × 10 to 15", cue: "to shoulder height", load: "lateral", station: "With dumbbells" },
      { name: "Reverse curl", dose: "2 × 12 to 15", cue: "once the right wrist isn't sore", load: "reverseCurl", paired: true },
    ],
    note: "About 35 minutes, so the short jumps before it and the intervals after it fit inside 70. The press is the only lift here that rests a full 2 minutes; when all three sets reach 10, that tool goes up a step and back to 8s. The rest goes by station, each pair back and forth with about a minute between rounds: the row with the Y raise; the fly, then the pushdown with the curl, all on the one cable stack; the lateral raise with the reverse curl. Set one side of the stack high for the pushdown and the other low for the curl, and nothing moves between rounds. If the stack is taken, do the dumbbells first. Each stops a rep or two short and steps up when both sets reach the top of its range. The second press and the pullups came out on Dec 17 to make the time: the chest still gets about 11 hard sets a week, and Monday and Saturday keep the pullups.",
  },
  {
    id: "B3",
    tile: { big: "Chest", sub: "paused" },
    cell: "press",
    short: "Paused press",
    name: "Paused press and arms",
    kind: "bench",
    when: "Saturday, after the jumps",
    time: "about 25 min",
    minutes: 25,
    items: [
      { name: "Deep pushup hold", dose: "2 × 15–20 s", warmup: true, anim: "pushupHold" },
      {
        name: "Paused incline press",
        dose: "3 × 8 to 12",
        cue: "a second at the bottom, at about 30°, on whichever is free",
        alts: pressAlts(() => [{ line: "paused", reps: "3 × 8 to 12" }], true),
        rule: pressRule("paused"),
      },
      { name: "Pullups", dose: "2 × 5", load: "pullups", station: "At the bar and the row" },
      { name: "Cable row", dose: "2 × 8 to 12", load: "row", paired: true },
      { name: "Cable triceps pushdown", dose: "2 × 10 to 15", cue: "short of lockout", load: "pushdown", station: "At the cable stack" },
      { name: "Bayesian cable curl", dose: "2 × 10 to 15 a side", load: "curl", paired: true },
      { name: "Dumbbell lateral raise", dose: "2 × 10 to 15", cue: "to shoulder height", load: "lateral", station: "With dumbbells" },
      {
        name: "Wrist curl",
        dose: "2 × 12 to 15",
        cue: "once the right wrist isn't sore, and never back past straight",
        load: "wristCurl",
        paired: true,
      },
    ],
    note: "The jumps have you warm, so it opens with the pushup hold. After the press, the rest runs in pairs with about a minute between rounds: pullups with the row, the pushdown with the curl on the one cable stack, the lateral raise with the wrist curl. About 25 minutes. Blades pinned, on an incline. The press stops for a second at the bottom; the chest doesn't sink to meet it. Three sets that stop a rep or two short, on the bar, the machine or dumbbells, which count the same for size. It keeps its own count on each tool: a step up when all three sets reach 12, then back to 8s. In a week the weekdays couldn't carry the chest and arms day, that takes this slot.",
  },
  {
    id: "J",
    tile: { big: "Jumps" },
    short: "Jumps",
    name: "Jumps",
    kind: "jump",
    when: "Saturday",
    time: "30 min",
    minutes: 30,
    items: [
      { name: "Bike or sled", dose: "5 min, easy", warmup: true, anim: "bike" },
      { name: "Pogo hops", dose: "2 × 20", load: "pogo" },
      { name: "Depth jumps", dose: "2 × 5", cue: "off the same box as now", load: "depth" },
      { name: "Approach jumps", dose: "About 10 min", cue: "one foot and two, to a spot on the wall you can just touch", load: "approach" },
      { name: "Weighted jumps", dose: "2 × 5", load: "weightedJump" },
      { name: "Lying leg curl", dose: "2 × 5", load: "legCurl" },
    ],
    note: `The gym wall stands in for a hoop: a rim is at ${RIM_MARK}, a dunk starts at ${DUNK_MARK}, and a spot's height less your ${DUNK.reachM} m reach is the jump that touches it. Come in along the wall, not at it, and pick a higher spot once most of a session's jumps touch the old one. Stop the approach jumps when two in a row come up short of the day's best, and keep the one-foot jumps about even between the legs. Film is for the four deload Saturdays only.`,
  },
  {
    id: "J2",
    tile: { big: "Jumps", sub: "short" },
    cell: "jumps",
    short: "Short jumps",
    name: "Short jumps",
    kind: "jump",
    when: "Before chest and arms",
    time: "8 min",
    minutes: 8,
    items: [
      { name: "Easy bike", dose: "3 min", warmup: true, anim: "bike" },
      { name: "Approach jumps", dose: "3 × 3", cue: "to a spot on the wall you can just touch", load: "approach" },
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
    time: "21–25 min",
    minutes: 25,
    items: [
      { name: "Bike", dose: "4 × 3 min in January, 4 × 4 from February", cue: "hard enough for only a few words", load: "intervals" },
      { name: "Easy between", dose: "3 min", anim: "bike" },
    ],
    stepped: "intervals",
    note: "4 × 3 minutes in January and 4 × 4 from February; a day on the calendar prints its own. A session whose last interval fell apart repeats its length the next week. Sled pushes, heavy bag rounds or the rower can stand in, and basketball will once you're playing again.",
  },
  {
    id: "Z",
    tile: { big: "Zone 2" },
    short: "Zone 2",
    name: "Zone 2",
    kind: "cardio",
    when: "Its own day, about 2 hours a week to start",
    time: "60–90 min a go",
    minutes: 60,
    items: [
      { name: "Bike or elliptical", dose: "The first choice", load: "zone2" },
      { name: "Treadmill walk", dose: "10 to 12% incline", cue: "as fast as still lets you talk. Try 3.5 to 4 mph", anim: "treadmill" },
      { name: "Sled", dose: "When it's free", anim: "sled" },
      { name: "Easy run", dose: "From Feb 7", cue: "first thing on Sunday, and on Wednesday from March", load: "runWalk" },
    ],
    stepped: "runWalk",
    note: "Easy enough to hold a conversation in full sentences. A flat walk rarely gets there. One go a week floats to whichever weekday is free; the other is Sunday's. Sunday's is the one that grows: 60 minutes in Block 1, 75 in Block 2 and 90 from Block 3, which with the intervals makes about three hours a week. The jump is what pays first when cardio piles up, and a cut runs deeper, so Wednesday's holds. Saturday's 20 minutes came out on Dec 17, when every gym day was cut to fit 70 minutes. In BC the bike goes every day while the wrist rests, about eight hours a week with two hard rides. A run counts toward its day's total and goes first.",
  },
  {
    id: "knees",
    tile: { big: "Knees" },
    short: "Knees",
    name: "Knees and shins",
    kind: "joint",
    when: "With the jumps",
    time: "12 min",
    minutes: 12,
    items: [
      { name: "Backwards sled, or backwards treadmill walk", dose: "5 min", load: "backSled" },
      { name: "Wall tibialis raise", dose: "2 × 20", cue: "heels a foot out", load: "tib" },
      { name: "Slow step-up", dose: "2 × 10 a leg", cue: "knee over toe, on a low step", load: "stepUp" },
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
    minutes: 12,
    items: [
      { name: "Knee raises", dose: "2 × 10", cue: "on the roman chair", load: "kneeRaise" },
      { name: "Straight-knee calf raise", dose: "2 × 12 a side", cue: "slow, on the leg press or a step", load: "calf" },
      { name: "Reverse hyper", dose: "2 × 12", cue: "on a flat bench", load: "reverseHyper" },
    ],
    note: "For the reverse hyper, lie face down with your hips at the end of the bench and raise straight legs until they're level with the body, never higher.",
  },
  {
    id: "JH",
    tile: { big: "Hops", sub: "at home" },
    short: "Home hops",
    name: "Hops and knees at the house",
    kind: "jump",
    when: "The hard-ride days in BC, before the ride",
    time: "25 min",
    minutes: 25,
    items: [
      { name: "Pogo hops", dose: "2 × 20", load: "pogo" },
      { name: "Wall tibialis raise", dose: "2 × 20", cue: "heels a foot out", load: "tib" },
      { name: "Slow step-up", dose: "2 × 10 a leg", cue: "knee over toe, on a low step", load: "stepUp" },
      { name: "Hamstring bridge hold", dose: "2 × 30 s a side", load: "bridge" },
      { name: "Calf raise on the stairs", dose: "2 × 12 a side", cue: "one leg at a time, three seconds down", load: "calf" },
    ],
    note: "The ceiling at the house is too low for approach or depth jumps, so the pogo hop is the only jump here, and the high ones wait for the gym day. The bridge hold stands in for the leg curl, and the tib raises and step-ups for the sled. The calf raise moved in from the pushup session on Dec 28, when that came out for the wrist; it is there for the calf and Achilles ahead of February's running.",
  },
  {
    id: "HL",
    tile: { big: "Gym", sub: "legs" },
    short: "Gym, legs",
    name: "Legs at the gym",
    kind: "heavy",
    when: "The gym day in BC while the right wrist rests",
    time: "about 60 min",
    minutes: 60,
    items: [
      { name: "Bike, easy", dose: "10 min", warmup: true, anim: "bike" },
      { name: "Approach jumps", dose: "3 × 3", cue: "only if this gym has the headroom the house doesn't", load: "approach" },
      { name: "Bulgarian split squat", dose: "2 × 6 to 8 a leg", cue: "the dumbbells only if holding them doesn't bother the wrist, else bodyweight for 12", load: "splitSquat" },
      { name: "Leg press", dose: "2 × 8", cue: "on trial: two or three reps left, hips on the pad, knees short of lockout", load: "legPress" },
      { name: "Lying leg curl", dose: "2 × 5", load: "legCurl" },
      { name: "Straight-knee calf raise", dose: "2 × 12 a side", cue: "slow, on the leg press", load: "calf" },
      { name: "Bike, easy", dose: "15 min", cue: "to finish, at the gym", anim: "bike" },
    ],
    note: "The heavy day with everything the hands hold taken out, asked for on Dec 28, when the right wrist was still sore and the owner put the cardio first until he is home. No press, pullups, dips or trap bar until the physio clears the wrist; the legs hold on one day a week while the bike builds. Nothing hard on the bike the day before or after it.",
  },
  {
    id: "home",
    tile: { big: "Home", sub: "pushups" },
    cell: "pushups",
    short: "Pushups and rows",
    name: "Pushups, rows, curls and calves",
    kind: "bench",
    when: "Out in BC from Dec 28, until the right wrist is cleared",
    time: "25 min",
    minutes: 25,
    items: [
      { name: "Pushups", dose: "3 sets", cue: "each stopped two short", load: "pushups" },
      { name: "One-arm dumbbell row", dose: "2 × 15 a side", cue: "slow, with the one dumbbell there", load: "oneArmRow" },
      { name: "Dumbbell curl", dose: "2 × 12 a side", cue: "with the same one", load: "dbCurl" },
      { name: "Calf raise on the stairs", dose: "2 × 12 a side", cue: "one leg at a time, three seconds down", load: "calf" },
    ],
    note: "Pushups stand in for the press. When all three sets pass 15, raise the feet or lower for three seconds. Fists or a handle spare the wrist if a flat hand hurts. For the calf raise, stand on the edge of a stair with a hand on the rail, let the heel drop below the step and come up without a bounce. It is there for the calf and Achilles ahead of February's running, and a little for the jump.",
  },
];

export const pieceById = (id: PieceId): Piece => PIECES.find((p) => p.id === id)!;

/** Easy minutes between two intervals. */
const EASY_BETWEEN = 3;

/** About how long one of a day's sessions takes: Zone 2's own minutes, the intervals' from their length, or the piece's. */
export function slotMinutes(slot: Slot): number {
  if (slot.minutes !== undefined) return slot.minutes;
  const [, goes, each] = /^(\d+) × (\d+)/.exec(slot.id === "I" ? (slot.dose ?? "") : "") ?? [];
  if (goes) return Number(goes) * Number(each) + (Number(goes) - 1) * (slot.between ?? EASY_BETWEEN);
  return pieceById(slot.id).minutes;
}

/** Which piece names a day when several share it: the heavy day, then bench, jumps, cardio. */
export const KIND_RANK: Record<PieceKind, number> = { heavy: 0, bench: 1, jump: 2, cardio: 3, joint: 4 };

/** One piece of a day, with minutes where the day sets them: Zone 2's, and the longer heavy day in BC. */
export interface Slot {
  id: PieceId;
  minutes?: number;
  /** The day's dose where the calendar steps one: the intervals' length, or how the run goes. */
  dose?: string;
  /** Minutes of the day's Zone 2 that are the run, which goes first. */
  run?: number;
  /** The line under the run. */
  runNote?: string;
  /** At the house in BC, where the only machine is a bike. */
  house?: boolean;
  /** Easy minutes between efforts, where a ride sets its own: BC's steady-hard ones. */
  between?: number;
  /** How hard the efforts go, where it isn't the intervals' few words. */
  effort?: string;
  /** The name the ride is logged under, where it isn't the intervals': its pace to beat reads that. */
  machine?: string;
  /** The ride the day after BC's gym day, which has no pace to beat. */
  recovery?: boolean;
  /** The day's pace to aim at. `src/lib/cardioChallenge.ts` writes it. */
  challenge?: Challenge;
}

/** A piece's word on a tile that another piece names: "press", "jumps", "hips". */
export const cellWord = (id: PieceId): string => pieceById(id).cell ?? pieceById(id).short.toLowerCase();

/** The piece that names a day's tile or calendar cell: the one asked for, else the top of the ranking. */
export function leadSlot(slots: Slot[], lead?: PieceId): Slot | undefined {
  const ranked = [...slots].sort((a, b) => KIND_RANK[pieceById(a.id).kind] - KIND_RANK[pieceById(b.id).kind]);
  return slots.find((s) => s.id === lead) ?? ranked[0];
}

export interface WeekDay {
  day: string;
  slots: Slot[];
  /** A line under the tile, for a session that can move. */
  note?: string;
  /** A line for the day's card in the calendar. */
  detail?: string;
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
  {
    day: "Mon",
    slots: [{ id: "H" }],
    detail: "Eat first. If Monday is gone, this moves to Tuesday and nothing else changes.",
  },
  { day: "Tue", slots: [] },
  {
    day: "Wed",
    slots: [{ id: "Z", minutes: 60 }],
    note: "any free weekday",
    detail: "This one floats to whichever weekday is free, and its minutes go on the weekend when none is.",
  },
  { day: "Thu", slots: [{ id: "J2" }, { id: "B2" }, { id: "I" }] },
  { day: "Fri", slots: [] },
  { day: "Sat", slots: [{ id: "J" }, { id: "B3" }, { id: "knees" }], lead: "J" },
  { day: "Sun", slots: [{ id: "Z", minutes: 60 }, { id: "hips" }] },
];

export const RULES: { rule: string; detail: string }[] = [
  {
    rule: "No gym session runs past 70 minutes.",
    detail: "Monday is about 65, Thursday about 68 with its jumps and intervals, Saturday about 67. Rests are about 2 minutes on the heavy sets and 90 seconds or less on the rest, and the arm and shoulder work runs in pairs. A day that is running long drops its last pair. Sunday's easy cardio is the one long session.",
  },
  {
    rule: "Five sessions a week at most.",
    detail: "Saturday and Sunday are two of them, for the jumps and the cardio. No run of days is longer than three.",
  },
  {
    rule: "The heavy day goes on a weekday, once every 5–9 days.",
    detail: "Monday when it's free, since the machines are. Eat first, and never the day after jumps or intervals. A week with no free weekday skips it, which costs nothing once in a while.",
  },
  {
    rule: "If Monday is gone, the heavy day moves to Tuesday.",
    detail: "Nothing else changes. If it can't go until Wednesday or later, chest and arms takes the paused press's place after Saturday's jumps, and the intervals and short jumps sit that week out.",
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
    detail: "Zone 2 has its own days, Sunday and one weekday that floats to whichever is free. The joint blocks attach to a session with room for them.",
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
    saturday: [{ id: "J" }, { id: "B3" }, { id: "knees" }],
    sunday: [{ id: "Z", minutes: 60 }, { id: "hips" }],
    note: "The normal week.",
  },
  {
    free: "2",
    weekdays: [[{ id: "H" }], [{ id: "J2" }, { id: "B2" }, { id: "I" }]],
    saturday: [{ id: "J" }, { id: "B3" }, { id: "knees" }],
    sunday: [{ id: "Z", minutes: 75 }, { id: "hips" }],
    note: "If the two days are back to back, the second is Zone 2, and Saturday takes chest and arms in place of the paused press.",
  },
  {
    free: "1",
    weekdays: [[{ id: "H" }]],
    saturday: [{ id: "J" }, { id: "B2" }],
    sunday: [{ id: "Z", minutes: 75 }, { id: "hips" }, { id: "knees" }],
    note: "If that day is Friday, Saturday is Zone 2 and the knees block, Sunday opens with the jumps and then chest and arms, and the next heavy day waits for Tuesday.",
  },
  {
    free: "0",
    weekdays: [],
    saturday: [{ id: "J" }, { id: "B2" }],
    sunday: [{ id: "Z", minutes: 75 }, { id: "hips" }, { id: "knees" }],
    note: "No heavy day. It goes on the first free weekday after.",
  },
];

/* ------------------------------------------------------------ the calendar */

/**
 * The block as dated days, asked for on December 15, 2026: "a calendar thingy
 * like we have for the Last Stretch". The days are generated, not written out
 * (`blockDays()` in `src/lib/nextBlockCalendar.ts`): a BC week through the
 * flight home, then `NORMAL_WEEK` every week, with the intervals out of a
 * deload week. It dates the template. It doesn't draw a weight for each day
 * the way `data/last-stretch.csv` does, because nobody can call 25 weeks of
 * lifts ahead; a day's card shows each lift's suggested weight, and its last
 * logged sets once the block is under way.
 *
 * The phases were placed the same day from the rule this file already had,
 * blocks of 4 to 5 weeks with a deload after each. The 23 weeks after BC tile
 * only one way that ends on a deload: three blocks of 5 and one of 4. Each
 * deload week's Saturday carries the block's test, since a jump filmed on
 * tired legs reads low. The owner hasn't been through the dates; they are his
 * to move.
 *
 * A session can move inside its week by the rules above, so a day fills when
 * anything is logged on it, and a day that passed empty reads as nothing
 * logged, never as a miss.
 */
export const BLOCK_START = "2027-01-04";
export const BLOCK_END = "2027-06-27";

/**
 * The flight home: the end of the BC row in `data/breaks.csv`. Move the two
 * together. January 10 or so, the owner said on December 21, 2026.
 */
export const BC_ENDS = "2027-01-10";

export interface BlockPhase {
  id: string;
  label: string;
  /** A Monday and a Sunday. */
  start: string;
  end: string;
  blurb: string;
  /** What changes in it, for its row while it is folded. */
  gist: string;
  deload?: boolean;
  /** Sunday's Zone 2 in this phase, where it differs from the week's template. */
  sunday?: number;
}

const DELOAD_BLURB = "The same sessions, every weight 10–15% under last week's, and no intervals.";

/** The line a deload day's card opens with. Its numbers are `deloadOf()`'s. */
export const DELOAD_NOTE =
  "Deload week: the same sessions, no intervals, and nothing goes up. The weights here are already 10–15% lighter, to the nearest the plates and pins make.";

export const BLOCK_PHASES: BlockPhase[] = [
  {
    id: "bc",
    label: "BC, then home",
    start: "2027-01-04",
    end: "2027-01-17",
    blurb: "The bike every day until the flight home about Jan 10, with a legs-only gym day while the right wrist rests. The week of Jan 11 is a first normal week, before Block 1 and the cut.",
    gist: "The bike every day in BC, then a first normal week",
  },
  {
    id: "block-1",
    label: "Block 1",
    start: "2027-01-18",
    end: "2027-02-21",
    blurb: "The full week and the cut start together. Every lift opens at its suggested weight and climbs by its own rule. The intervals go to 4 × 4 minutes in February, and the run starts on Feb 7.",
    gist: "The cut starts, and the first run is on Feb 7",
  },
  { id: "deload-1", label: "Deload", start: "2027-02-22", end: "2027-02-28", blurb: `${DELOAD_BLURB} On Saturday the jumps go on film, on rested legs.`, gist: "Jumps on film on Saturday", deload: true },
  {
    id: "block-2",
    label: "Block 2",
    start: "2027-03-01",
    end: "2027-04-04",
    blurb: "Sunday's Zone 2 goes to 75 minutes, its run climbs to 36, and Wednesday adds a second run. The cut runs through this block and should end early in the next.",
    gist: "Sunday's Zone 2 goes to 75 minutes, with a second run on Wednesday",
    sunday: 75,
  },
  { id: "deload-2", label: "Deload", start: "2027-04-05", end: "2027-04-11", blurb: "As in February, with the jumps on film again on Saturday.", gist: "Jumps on film again", deload: true },
  {
    id: "block-3",
    label: "Block 3",
    start: "2027-04-12",
    end: "2027-05-16",
    blurb: "Sunday's Zone 2 goes to 90 minutes and its run climbs to 48. The cut should end about mid-April. Back on 2,800 after that, the press and the chest should move most here.",
    gist: "Sunday's Zone 2 goes to 90 minutes, and the cut should end",
    sunday: 90,
  },
  { id: "deload-3", label: "Deload", start: "2027-05-17", end: "2027-05-23", blurb: "Light again, so the legs are rested for the first try at dunk height on Saturday.", gist: "The first try at dunk height", deload: true },
  {
    id: "block-4",
    label: "Block 4",
    start: "2027-05-24",
    end: "2027-06-20",
    blurb: "Four weeks. Sunday's run reaches 50 minutes on Jun 6 and holds it. Jun 1 is the cut's limit.",
    gist: "Sunday's run reaches 50 minutes",
    sunday: 90,
  },
  {
    id: "deload-4",
    label: "Deload",
    start: "2027-06-21",
    end: "2027-06-27",
    blurb: "The last week, with the second try at dunk height on Saturday. The half marathon build starts on Jun 28, the day after the block ends.",
    gist: "The second try at dunk height",
    deload: true,
  },
];

/**
 * A week in BC: the gym on Monday and the house on every other day, with a
 * bike and one 25 lb dumbbell there. It is the shape `data/last-stretch.csv`
 * gives the last days of December. Monday stands for whichever day the gym is
 * open to him: Section 11 lists it as a question he hasn't answered.
 *
 * The house has no headroom, said on December 15, 2026, so no approach or
 * depth jump is done there, and the pogo hop is the only jump at the house.
 *
 * Redrawn December 28, 2026, when the right wrist was still sore and the
 * owner asked for cardio every day until he is home, built to be as high as
 * it can be by then. He had ridden an hour a day since Dec 25 without much
 * trouble. So the bike goes every day, about eight hours a week: two hard
 * rides, one at VO2 max and one steady-hard, a long ride growing to 105
 * minutes, and easy hours between. The pushups, rows and curls came out for
 * the wrist, and the gym day kept only the legs (`HL`). The day before the
 * flight is the long ride and the flight is the rest. Section 10 of
 * `docs/training-plan.md` has the why.
 */
export const BC_WEEK: WeekDay[] = [
  {
    day: "Mon",
    slots: [{ id: "HL" }],
    detail: "The week's gym day in BC, legs only while the right wrist rests. Approach jumps first if that gym has the headroom the house doesn't. If the gym day lands on another day, swap the two.",
  },
  {
    day: "Tue",
    slots: [{ id: "Z", minutes: 60, recovery: true }],
    detail: "At the house, the day after the gym. Very easy, slower than any ride so far is fine. A walk instead if the legs ask for one.",
  },
  {
    day: "Wed",
    slots: [{ id: "JH" }, { id: "I", dose: "5 × 4 min" }, { id: "Z", minutes: 30 }],
    lead: "I",
    detail: "At the house. Hops and calves first, then the week's hard ride a few hours later: 15 minutes easy, five 4-minute efforts with 3 easy between, and 15 easy to finish, about an hour. One more effort than Dec 31. If the fifth falls more than a few hundred metres short of the first, stop there and call it done.",
  },
  {
    day: "Thu",
    slots: [{ id: "Z", minutes: 75 }],
    detail: "At the house. Easy, the day after the hard ride.",
  },
  {
    day: "Fri",
    slots: [
      { id: "JH" },
      {
        id: "I",
        dose: "2 × 15 min",
        between: 5,
        effort: "steady-hard: short sentences, a pace you could hold for 40 minutes",
        machine: "House bike threshold",
      },
      { id: "Z", minutes: 30 },
    ],
    lead: "I",
    detail: "At the house. Hops and calves first, then the steady-hard ride: 15 minutes easy, two 15-minute efforts with 5 easy between, 15 easy to finish, about 70 minutes. Three minutes longer each than Jan 2. Log it as House bike threshold, with the level and the distance of the two efforts.",
  },
  {
    day: "Sat",
    slots: [{ id: "Z", minutes: 105 }],
    detail: "At the house. The longest ride of the trip, slow enough to talk in full sentences the whole way. Eat before and bring a drink. The flight is tomorrow's rest.",
  },
  {
    day: "Sun",
    slots: [{ id: "Z", minutes: 60 }],
    detail: "At the house, if the trip runs long. An easy hour.",
  },
];

/** Days that differ from their week's template. */
export const DAY_OVERRIDES: Record<string, { slots?: Slot[]; note?: string }> = {
  [BC_ENDS]: {
    slots: [],
    note: "The flight home, about now. If the trip runs longer, the BC week carries on until it ends.",
  },
};

/**
 * What the calendar dates, asked for on December 15, 2026: "There doesn't seem
 * to be any progression at all in the calendar." A lift goes up when its last
 * sets earn it, so no row can call its weight in May, and its card prints the
 * rule instead (`Load.then`, `Item.rule`). The cardio can be dated, and is:
 * the intervals' length by the month, Sunday's Zone 2 by the block
 * (`BlockPhase.sunday`) and the run-walk Sunday by Sunday. `blockDays()`
 * writes each onto its day. Claude drew all three; they are the owner's to
 * move.
 *
 * Sunday is the only Zone 2 that grows. He offered longer on every Zone 2 day,
 * and was told the week reaches about three and a half hours this way, the top
 * of the range Section 11's notes read as free of cost to strength and size,
 * that the jump is what concurrent training costs first, and that more riding
 * deepens the cut.
 */
export const INTERVAL_STEPS: { from: string; dose: string }[] = [
  { from: BLOCK_START, dose: "4 × 3 min" },
  { from: "2027-02-01", dose: "4 × 4 min" },
];

/** The intervals' length on a date. */
export function intervalDose(date: string): string {
  return [...INTERVAL_STEPS].reverse().find((s) => s.from <= date)?.dose ?? INTERVAL_STEPS[0].dose;
}

/** An easy run every Sunday from here, inside that day's Zone 2. */
export const RUN_WALK_FROM = "2027-02-07";

/**
 * The Sunday run, one row a Sunday from `RUN_WALK_FROM`: the line where every
 * Sunday goes well. Redrawn December 21, 2026, so that no run is more than 10%
 * longer than the longest of the 30 days before it, the line past which a
 * study of 5,205 runners found more injuries (Frandsen 2025). It opens at 20
 * minutes, reaches 30 on March 21 and 50 on June 6, with a second short run
 * midweek from March making up the volume. The December 16 ladder went 5
 * minutes a step, to 30 on February 21 and an hour on June 6. `run` is the
 * minutes spent running. The fourth, tenth, sixteenth and last rows are deload
 * Sundays and step back. He was told the lungs are ahead of the shins,
 * Achilles and knees, which twice-weekly jumps already load, so a sore joint
 * repeats the row and the rows after it slide a week. The name is from the
 * first ladder.
 */
export const RUN_WALK: { how: string; run: number }[] = [
  { how: "Easy, with a walk break if you need one", run: 20 },
  { how: "Unbroken", run: 22 },
  { how: "Unbroken", run: 24 },
  { how: "Easy", run: 18 },
  { how: "Unbroken", run: 26 },
  { how: "Unbroken", run: 28 },
  { how: "Unbroken", run: 30 },
  { how: "Unbroken", run: 33 },
  { how: "Unbroken", run: 36 },
  { how: "Easy", run: 24 },
  { how: "Unbroken", run: 38 },
  { how: "Unbroken", run: 40 },
  { how: "Unbroken", run: 42 },
  { how: "Unbroken", run: 45 },
  { how: "Unbroken", run: 48 },
  { how: "Easy", run: 30 },
  { how: "Unbroken", run: 48 },
  { how: "Unbroken", run: 50 },
  { how: "Unbroken", run: 50 },
  { how: "Unbroken", run: 50 },
  { how: "Easy", run: 35 },
];

/** The longest run the ladder reaches. */
export const RUN_TOP = Math.max(...RUN_WALK.map((r) => r.run));

/**
 * The week's second run, inside Wednesday's Zone 2, agreed on December 21,
 * 2026: one run a week was a thin base for a sixteen-week half build. It
 * starts after February's four Sundays, 15 minutes for two weeks and on a
 * deload, 20 otherwise, and never grows past that in this block. It is on a
 * treadmill, the owner said that evening, and the race is for about 2 hours:
 * 5:41 a km, 10.6 km/h or 6.6 mph. A 1% incline costs about what the road does
 * at that speed (Jones and Doust 1996). An easy run sits about a minute to a
 * minute and a half a km slower.
 */
export const MIDWEEK_RUN_FROM = "2027-03-03";

export const midweekRun = (date: string, deload: boolean): number =>
  deload || date < "2027-03-17" ? 15 : 20;

export const MIDWEEK_RUN_NOTE =
  "The week's second run, slower than that if you can't talk in full sentences. Race pace for a 2-hour half is 6.6 mph, and this run isn't for that. If it lands on the day after the heavy day, ride instead. It waits until February's Sundays have left no joint sore.";

/**
 * The easy runs' speed, one small step a block, after the deload, while the
 * length climbs by the week. Asked for on December
 * 21, 2026, as part of a pace challenge for every cardio session. Claude drew
 * it; 6.6 mph is race pace and stays out until the build.
 */
export const RUN_SPEED: { from: string; mph: number }[] = [
  { from: RUN_WALK_FROM, mph: 5.2 },
  { from: "2027-03-01", mph: 5.3 },
  { from: "2027-04-12", mph: 5.5 },
  { from: "2027-05-24", mph: 5.6 },
];

/** The line under a Sunday's run. */
export const RUN_WALK_NOTE = "If a shin, Achilles or knee is sore after, repeat it next Sunday and let the rest slide a week.";

/** How the block goes up, for the panel above the calendar. Each lift's own rule is on its card. */
export const PROGRESSION: { what: string; rule: string }[] = [
  {
    what: "The incline press",
    rule: "Each tool keeps its own count. Monday's top set goes up a step at 7 clean reps on the bar, or 8 on the machine or dumbbells, and comes down one after two heavy days under 5. The sets of 8 go up a step when every set reaches the top of its range, then start again at 8.",
  },
  {
    what: "Legs",
    rule: "The split squat starts at 45 a hand for 6 and adds reps first. When both sets reach 8 clean on both legs, add 5 lb a hand and go back to 6. The leg press adds weight when both sets reach 8 with two reps left.",
  },
  {
    what: "Rows, arms and shoulders",
    rule: "Reps first, then weight. When both sets reach the top of the range, take the next pin, setting or dumbbell and start again at the bottom of it.",
  },
  {
    what: "Cardio",
    rule: "This is what the calendar dates. The intervals are 4 × 3 minutes in January and 4 × 4 from February, and each cardio card carries a pace challenge: on a machine, the same level about 1% faster than your best there, then the next level once you are 5% over your first go at this one. On easy days it only counts if you can still talk in full sentences. The runs step up with each block, 5.2 mph, 5.3, 5.5 and 5.6. Sunday's Zone 2 is 60 minutes in Block 1, 75 in Block 2 and 90 from Block 3. The run has a step for every Sunday from Feb 7: 30 minutes on Mar 21 and 50 by Jun 6, never more than 10% over the longest of the past month. Wednesday adds a second run from Mar 3, 15 minutes and then 20.",
  },
  {
    what: "Jumps",
    rule: `Nothing is loaded. Reach for a higher spot on the wall once most of a session's jumps touch the old one, up to ${DUNK_MARK}, where a dunk starts. The spot's height less your ${DUNK.reachM} m reach is the jump, and film checks it on the four deload Saturdays, standing and off a run-up.`,
  },
  {
    what: "What holds",
    rule: "The trap bar at 240, pullups at 2 × 5, dips at 1 × 10, the Y raise at 20, the leg curl at 140 and the weighted jumps at 20 a hand. The trap bar is capped, the pullups and dips are goals already met, and the other three were set to hold when the block was drafted.",
  },
  {
    what: "A bad day",
    rule: "A set that wasn't clean repeats its weight next time. A run that left a joint sore repeats, and the Sundays after it slide a week.",
  },
  {
    what: "Deload weeks",
    rule: "Every weight comes down 10–15% and the intervals sit out. The week after, each lift picks up at its last clean weight.",
  },
];

const BLOCK_TEST = "Block test: standing and approach jumps on film, then a max set of pullups";
const BLOCK_TEST_NOTE =
  "Before the pogo hops, film three standing jumps and then three approach jumps at the wall, from the side in slow motion. These four Saturdays are the only days that get filmed. The max set of pullups takes the place of the paused press session's 2 × 5.";

const DUNK_DAY_NOTE = `Warm up and go for ${DUNK_MARK} on the wall first, while the legs are fresh, and film three of the tries: they are the day's approach jumps. Then three standing jumps on film, and the max set of pullups in place of the paused press session's 2 × 5. If your hand gets there, the next step is one trip to a hoop with a ball.`;

/** The dates worth a star. */
export const MILESTONES: Record<
  string,
  {
    what: string;
    note?: string;
    /** The tile's own words, where the day isn't its week's usual one. */
    tile?: { big?: string; sub: string; brief?: string };
    /** A mark in the season chart's row of jumps. */
    jump?: "film" | "dunk";
  }
> = {
  "2027-01-04": { what: "The next block starts, in BC" },
  "2027-01-14": {
    what: "Measure the gym wall",
    note: `Once, with a tape measure: a rim is at ${RIM_MARK} and a dunk starts at ${DUNK_MARK}. Measure the spot you reach for now too, since its height less ${DUNK.reachM} m is your jump today. If the ceiling is under ${DUNK_MARK}, film is the test: a dunk is about 180 frames in the air at 240 a second.`,
  },
  "2027-01-18": {
    what: "The full week and the cut start",
    tile: { sub: "cut starts", brief: "the cut" },
    note: "2,500 kcal with protein at 180, about three quarters of a pound a week, until the scale reads 175–178.",
  },
  "2027-02-07": { what: "The first run" },
  "2027-02-27": {
    what: BLOCK_TEST,
    note: `${BLOCK_TEST_NOTE} A touch at ${HALFWAY_MARK}, halfway from the rim to a dunk, is on course for June.`,
    tile: { sub: "film day" },
    jump: "film",
  },
  "2027-03-03": { what: "The second weekly run starts" },
  "2027-04-10": { what: BLOCK_TEST, note: BLOCK_TEST_NOTE, tile: { sub: "film day" }, jump: "film" },
  "2027-05-22": {
    what: `First try at dunk height, ${DUNK_MARK} on the wall, and the block test`,
    note: DUNK_DAY_NOTE,
    tile: { sub: "dunk height", brief: DUNK_MARK },
    jump: "dunk",
  },
  "2027-06-01": { what: "The cut's limit", tile: { sub: "cut's limit" }, note: "Back to 2,800 from today if the cut is still running." },
  "2027-06-26": {
    what: `Second try at dunk height, ${DUNK_MARK} on the wall, and the block test`,
    note: `${DUNK_DAY_NOTE} This is the last rested Saturday before the half marathon build cuts the jumps to one session.`,
    tile: { sub: "dunk height", brief: DUNK_MARK },
    jump: "dunk",
  },
  "2027-06-27": {
    what: "The block ends",
    note: "The half marathon build starts tomorrow: sixteen weeks to Oct 17.",
  },
};

/** One day of the block, as `blockDays()` generates it. */
export interface BlockDay {
  date: string;
  /** A `BLOCK_PHASES` id. */
  phase: string;
  deload: boolean;
  slots: Slot[];
  lead?: PieceId;
  note?: string;
  milestone?: string;
  /** A try at dunk height, the only kind of day with a star. */
  star?: boolean;
  /** The tile's own words, from `MILESTONES`. */
  tile?: { big?: string; sub: string; brief?: string };
}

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
    plan: "Done Dec 9. The Smith is finished, to spare the spine, and the Bulgarian split squat has its slot, climbing from 45 a hand. About 60 for 6 a leg is the same work.",
    state: "done",
  },
  {
    name: "Pullups",
    target: "10 reps",
    plan: "Done Oct 25. Six sets of 5 a week hold it, and a max set on each deload week's Saturday.",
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
    plan: "Three chest days a week, about 11 hard sets, every press on an incline at about 30°, on the bar, the machine or dumbbells alike, with a fly, curls, pushdowns and lateral raises, and forearm work once the right wrist isn't sore. Read it from a tape at the nipple line once a month, a photo in the same light, and the reps at a fixed weight on Thursday's press. The cut slows it, so expect the most after the cut ends.",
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
    plan: "A cut: 2,500 kcal from Jan 18, protein at 180, about three quarters of a pound a week, which reaches 175–178 around mid-April; the end of May is the limit. The scale figure is a guess, so the mirror and the waist tape decide. Then back to 2,800.",
    state: "new",
  },
  {
    name: "Dunk",
    target: "Sat May 22",
    plan: `You're 6 ft 4 with a standing reach of ${DUNK.reachM} m, could nearly graze one in before August, and just about palm the ball. Touching a rim takes a jump of about 22 in and a dunk 28 to 30. You can't get to a hoop downtown, so the gym wall stands in for one, with the rim at ${RIM_MARK} and dunk height at ${DUNK_MARK}. The first try at ${DUNK_MARK} is Saturday May 22, about a month after the cut and on rested legs, and the second is June 26. Once you can touch it, make one trip to a hoop, because the wall proves the jump and only a rim proves the dunk.`,
    state: "new",
  },
  {
    name: "Half marathon",
    target: "about 2 hours",
    plan: "The TCS Toronto Waterfront half, on Oct 17 if it keeps its Sunday. Two hours is 5:41 a km, or 6.6 mph at 1% on a treadmill. An easy run every Sunday from February, to 50 minutes by June, and a second of 15 to 20 minutes on the treadmill on Wednesday from March, both inside the Zone 2 hours. The 16-week build starts Jun 28, after this block, with the jumps down to one session.",
    state: "new",
  },
];

/** The dates around the block, the weeks before it and the build after it included. The days themselves are the calendar's. */
export const KEY_DATES: {
  when: string;
  /** Its last day, so the page can fold what has passed. */
  until: string;
  what: string;
  detail: string;
  travel?: boolean;
}[] = [
  {
    when: "Nov 5–20",
    until: "2026-11-20",
    what: "The last stretch, as drawn",
    detail: "Trap bar 290, squat 215 then 220.",
  },
  { when: "Nov 21 – 29", until: "2026-11-29", what: "Mexico", detail: "The away routine if you feel like it, and a lot of walking.", travel: true },
  {
    when: "Wed Dec 9",
    until: "2026-12-09",
    what: "The squat goal",
    detail: "225 × 5, with the trap bar at 295. The Smith's last set.",
  },
  {
    when: "Mon Dec 14",
    until: "2026-12-14",
    what: "The trap bar goal",
    detail: "300 × 5. The lower back felt strained again that evening, so the trap bar is capped at 240 from here.",
  },
  {
    when: "Dec 15–20",
    until: "2026-12-20",
    what: "A week off",
    detail: "Walks, nothing more.",
  },
  {
    when: "Mon Dec 21",
    until: "2026-12-21",
    what: "Trial heavy day",
    detail: "Skipped for the right wrist. Dec 29 is the first go at the new heavy day, and the first test of the incline press, if the wrist allows. Dec 23's press test came out for the wrist too.",
  },
  {
    when: "Dec 24 – Jan 10",
    until: "2027-01-10",
    what: "BC, one gym day a week",
    detail: "Cardio first while the right wrist rests, asked for on Dec 28: the bike every day, about eight hours a week. Two hard rides a week, 4 × 4 and then 5 × 4 minutes hard and 2 × 12 and then 2 × 15 minutes steady-hard, a long ride of 90 and then 105 minutes, and easy hours between. The gym day on Dec 29 and Jan 4 is legs only, and the pushups, rows and curls are out until the wrist is cleared. The week off and these weeks stand in for January's deload.",
    travel: true,
  },
  {
    when: "Mon Jan 4",
    until: "2027-01-04",
    what: "The next block starts, in BC",
    detail: "One more week on the BC shape, with the flight home about Jan 10: legs at the gym on Monday, 5 × 4 minutes hard on Wednesday, 2 × 15 steady-hard on Friday and 105 minutes long on Saturday. The week of Jan 11 is the normal week at home, with the presses back if the physio clears the wrist. Food as now.",
  },
  {
    when: "Thu Jan 14",
    until: "2027-01-14",
    what: "Measure the gym wall",
    detail: `It stands in for a hoop: a rim is at ${RIM_MARK} and a dunk starts at ${DUNK_MARK}.`,
  },
  {
    when: "Mon Jan 18",
    until: "2027-01-18",
    what: "The full week, and the cut",
    detail: "Home. The four fixed sessions and the floating one, and 2,500 kcal with protein at 180, which works out to about three quarters of a pound a week.",
  },
  {
    when: "Jan 18 – Jun 27",
    until: "2027-06-27",
    what: "Four blocks, a deload after each",
    detail: "The deload weeks start Feb 22, Apr 5, May 17 and Jun 21. The Saturday of each, Feb 27, Apr 10, May 22 and Jun 26, takes three standing and three approach jumps on slow-motion film, for air time, and a max set of pullups, on rested legs.",
  },
  {
    when: "Sun Feb 7",
    until: "2027-02-07",
    what: "The first run",
    detail: "First thing on Sunday: 20 easy minutes. The calendar has every Sunday's step, to 30 minutes on Mar 21 and 50 by Jun 6.",
  },
  {
    when: "Wed Mar 3",
    until: "2027-03-03",
    what: "The second run",
    detail: "15 easy minutes on the treadmill, 5.2 to 5.6 mph at 1%, at the start of Wednesday's Zone 2, 20 from Mar 17, if February's Sundays left no joint sore.",
  },
  {
    when: "About mid-April",
    until: "2027-04-15",
    what: "The cut ends",
    detail: "Back to 2,800 when the scale reaches 175–178 or the abs show. A stalled press doesn't end it. Jun 1 is the limit.",
  },
  {
    when: "Sat May 22",
    until: "2027-05-22",
    what: "The first try at dunk height",
    detail: `${DUNK_MARK} on the gym wall, about a month after the cut ends. A hoop can wait until you touch it.`,
  },
  {
    when: "Sat Jun 26",
    until: "2027-06-26",
    what: "The second try at dunk height",
    detail: "The same spot, on the last rested Saturday before the half marathon build cuts the jumps to one session.",
  },
  {
    when: "Jun 28 – Oct 17",
    until: "2027-10-17",
    what: "Half marathon build",
    detail: "Sixteen weeks to the TCS Toronto Waterfront half, planned in June. Outside this block.",
  },
];

/** The cut's first day, about when the scale should get there, and its last day at 2,500 whatever the scale says. */
export const CUT_DATES = { start: "2027-01-18", likely: "2027-04-15", limit: "2027-05-31" };

/** Where the cut stops, on the 7-day average of the scale. */
export const CUT_TARGET = { min: 175, max: 178 };

/** The resting heart rate the block is after, in beats a minute on waking. */
export const RESTING_HR = { min: 50, max: 55 };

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
  "A deload after each block, in the weeks of Feb 22, Apr 5, May 17 and Jun 21: same sessions, weights down 10–15%, intervals out.",
  "No run is more than 10% longer than the longest of the past month, and it stops for a sore shin, Achilles or knee, not for hard breathing: the lungs are ahead of the tendons.",
];

export const BEFORE: { when: string; what: string; detail: string }[] = [
  {
    when: "Any day",
    what: "Film a first jump",
    detail:
      "Three standing jumps and three approach jumps from the side at 240 frames a second, once. After that it is the four deload Saturdays only. Frames in the air ÷ 240 is the time in seconds, and 48.3 × that time squared is the height in inches.",
  },
  {
    when: "Mornings",
    what: "Count your resting heart rate",
    detail: "On waking, a full 60 seconds at the wrist, when you can. None has been logged since Sep 5.",
  },
  {
    when: "Mornings",
    what: "Weigh in and tape",
    detail:
      "The scale on at least four mornings a week, and the waist at the navel once a week. The chest at the nipple line once a month.",
  },
  {
    when: "From Dec 25",
    what: "Start Zone 2 in BC",
    detail: "On the bike there, every day from Dec 28 while the wrist rests: easy hours, two hard rides a week and a long ride of 90 and then 105 minutes.",
  },
  {
    when: "Jan 11",
    what: "Find where each press starts",
    detail:
      "Not in BC: the presses came out on Dec 28 to rest the right wrist. The first week home, Jan 11, finds all three, at the weight where 8 leaves two reps, from the guesses, if the physio clears the wrist.",
  },
  {
    when: "Dec 29",
    what: "Find the leg press weight",
    detail: "On Dec 29: one set of 8 at 180, then 230 if that left more than three.",
  },
  {
    when: "By Jan 11",
    what: "Get the right wrist cleared",
    detail:
      "By the physio, before the week of Jan 11, the first with three pressing days: pressing, gripping, and when forearm work can start.",
  },
];
