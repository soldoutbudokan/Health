/**
 * What a day's card lists when its session has no `program.ts` entry: the
 * trial heavy days, the chest test day and the days in BC, December 21, 2026
 * to January 3, 2027. Asked for on December 19, 2026, when the owner found
 * those days empty on the page: the whole session sat in one small note.
 *
 * `data/last-stretch.csv` still schedules; this spells out the rows it can't
 * hold in columns. `summary` is the cell's two lines and `items` the card's
 * list, in the order done. Change a day here in the same commit as its row.
 *
 * The rides were redrawn the same day. The owner offered any amount on the
 * bike in BC and asked whether the plan was the best use of it; it wasn't,
 * at about 2 hours 40 a week with one short hard ride. It is now about 4
 * hours, then 4 and a half: a long ride on Sunday, two hard rides (intervals
 * on Thursday, a steady-hard ride on the second Saturday) and easy rides
 * between, with nothing hard the day before or after the gym day.
 */
export interface DayItem {
  name: string;
  /** Sets and reps, a weight or a time. Prints bold. */
  dose: string;
  /** How to do it, in a line. */
  how?: string;
}

export interface DayPlan {
  /** The calendar cell's lines, a few characters each. */
  summary: string[];
  items: DayItem[];
}

const EASY = "Easy enough to talk in full sentences. Sit tall with the bars high.";

const hops: DayItem = { name: "Pogo hops", dose: "2 × 20", how: "The only jump the ceiling allows. Quick off the floor, knees nearly straight." };
const calves: DayItem = { name: "Calf raise on the stairs", dose: "2 × 12 a side", how: "One leg at a time, heel below the step, three seconds down, no bounce." };
const pushups: DayItem = { name: "Pushups", dose: "3 sets, each two short", how: "On fists or a handle if the wrist dislikes a flat hand." };
const rows: DayItem = { name: "One-arm row", dose: "2 × 15 a side", how: "With the 25." };
const curls: DayItem = { name: "Dumbbell curl", dose: "2 × 12 a side", how: "With the 25." };

const ride = (min: number, how = EASY, name = "Bike, easy"): DayItem => ({ name, dose: `${min} min`, how });

const pressTrial: DayItem = {
  name: "Incline press",
  dose: "Sets of 5, up a step each",
  how: "Bench at about 30°, on the bar, the machine or dumbbells. Stop climbing when a set leaves two reps, then 2 × 8 to 10 lighter.",
};
const trapBar = (top: string): DayItem => ({
  name: "Trap bar deadlift",
  dose: `150 × 5, then ${top}`,
  how: "Last, no belt, one easy set. It stays out if the back isn't quiet.",
});

export const DAY_PLANS: Record<string, DayPlan> = {
  "2026-12-21": {
    summary: ["incline", "TB 240"],
    items: [
      { name: "Bike or sled, then the shoulder warmup", dose: "6 min" },
      pressTrial,
      { name: "Bulgarian split squat", dose: "2 × 6 a leg, 55 a hand" },
      { name: "Leg press", dose: "2 × 8", how: "Three reps left in each set. Hips stay on the pad and the knees don't lock." },
      { name: "Pullups", dose: "2 × 5" },
      { name: "Dips", dose: "1 × 10" },
      trapBar("240 × 5"),
    ],
  },
  "2026-12-22": { summary: [], items: [{ name: "Walk", dose: "30 min", how: "The day after the heavy day." }] },
  "2026-12-23": {
    summary: ["incline", "2 tools"],
    items: [
      { name: "Shoulder warmup", dose: "3 min" },
      {
        name: "Incline press, Life Fitness machine",
        dose: "Sets of 8, up a pin each",
        how: "First, since BC won't have it. Stop climbing when a set leaves two reps, then two more sets of 8 to 10 there.",
      },
      {
        name: "Incline press, bar or dumbbells",
        dose: "Sets of 8, up a step each",
        how: "If the wrist is fine after the machine. The same rule. Each number starts the next block on its tool.",
      },
    ],
  },
  "2026-12-25": { summary: ["ride 30"], items: [ride(30)] },
  "2026-12-26": {
    summary: ["home", "ride 45"],
    items: [hops, calves, pushups, rows, curls, ride(45, "A few hours later if the day allows. Saddle set so the knee keeps a little bend at the bottom.")],
  },
  "2026-12-27": { summary: ["long 60"], items: [ride(60, EASY, "Bike, long ride")] },
  "2026-12-28": { summary: ["ride 40"], items: [ride(40, "Easy. Tomorrow is the gym day.")] },
  "2026-12-29": {
    summary: ["gym", "TB 240"],
    items: [
      { name: "Approach jumps", dose: "3 × 3", how: "Only if this gym has the headroom the house doesn't." },
      { ...pressTrial, how: "On the bar or dumbbells, whichever still needs a number. Stop climbing when a set leaves two reps, then 2 × 8 to 10 lighter." },
      { name: "Bulgarian split squat", dose: "2 × 6 a leg, 55 a hand" },
      { name: "Leg press", dose: "2 × 8", how: "Set by feel on a different machine, three reps left." },
      { name: "Pullups", dose: "2 × 5" },
      { name: "Incline press, second tool", dose: "2 × 8 to 12", how: "In place of the dips, which keeps the day near 70 minutes." },
      { name: "Lateral raise", dose: "2 × 12 to 15" },
      trapBar("240 × 5, or the nearest load under it"),
    ],
  },
  "2026-12-30": { summary: ["ride 30"], items: [ride(30, "Very easy, the day after the heavy day. A walk instead if the back or legs ask.")] },
  "2026-12-31": {
    summary: ["home", "4×3 hard"],
    items: [
      calves,
      pushups,
      rows,
      curls,
      {
        name: "Bike, intervals",
        dose: "4 × 3 min hard",
        how: "10 minutes easy first, 3 easy between, 5 easy after: about 35 minutes. Hard means a few words at a time by the last minute. A few hours after the pushups if the day allows.",
      },
    ],
  },
  "2027-01-01": { summary: ["ride 45"], items: [ride(45, "Easy, or basketball in its place if there is a game.")] },
  "2027-01-02": {
    summary: ["home", "2×10"],
    items: [
      hops,
      calves,
      pushups,
      rows,
      curls,
      {
        name: "Bike, steady-hard",
        dose: "2 × 10 min",
        how: "10 minutes easy first, 5 easy between, 10 easy after: 45 minutes. Steady-hard means short sentences, a pace you could hold for half an hour. A few hours later if the day allows.",
      },
    ],
  },
  "2027-01-03": { summary: ["long 75"], items: [ride(75, EASY, "Bike, long ride")] },
};
