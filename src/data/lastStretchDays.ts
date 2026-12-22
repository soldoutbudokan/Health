/**
 * What a day's card lists when its session has no `program.ts` entry: the
 * trial heavy days and the days in BC, December 21, 2026
 * to January 3, 2027. Asked for on December 19, 2026, when the owner found
 * those days empty on the page: the whole session sat in one small note.
 *
 * `data/last-stretch.csv` still schedules; this spells out the rows it can't
 * hold in columns. `big` heads the tile, `summary` is the lines under it and
 * `items` the card's list, in the order done. Change a day here in the same
 * commit as its row.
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
  /** The tile's headline, where "Cardio" seven days running says less: "Ride 45". */
  big?: string;
  /** The lines under it, a few characters each. */
  summary?: string[];
  /** Blank on a day off that only has a word for its tile. */
  items?: DayItem[];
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
  how: "Bench at about 30°, on the bar, the machine or dumbbells. Stop going up when a set leaves two reps, then 2 × 8 to 10 lighter.",
};
const trapBar = (top: string): DayItem => ({
  name: "Trap bar deadlift",
  dose: `150 × 5, then ${top}`,
  how: "Last, no belt, one easy set. It stays out if the back isn't quiet.",
});

export const DAY_PLANS: Record<string, DayPlan> = {
  "2026-12-21": {
    summary: ["incline", "bar 240"],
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
  "2026-12-22": { big: "Walk 30" },
  "2026-12-24": { big: "Flight", summary: ["to BC"] },
  "2026-12-25": { big: "Ride 30", items: [ride(30, `${EASY} Note the level, distance and time: this ride sets the pace to beat.`)] },
  "2026-12-26": {
    big: "Ride 45",
    summary: ["pushups"],
    items: [hops, calves, pushups, rows, curls, ride(45, "The Dec 25 level, about 1% faster, if you can still talk. A few hours later if the day allows. Saddle set so the knee keeps a little bend at the bottom.")],
  },
  "2026-12-27": { big: "Long 60", items: [ride(60, `${EASY} Hold yesterday's pace for the hour.`, "Bike, long ride")] },
  "2026-12-28": { big: "Ride 40", items: [ride(40, "Easy, with no pace to beat. Tomorrow is the gym day.")] },
  "2026-12-29": {
    summary: ["gym", "bar 240"],
    items: [
      { name: "Approach jumps", dose: "3 × 3", how: "Only if this gym has the headroom the house doesn't." },
      { ...pressTrial, how: "On the bar or dumbbells, if the right wrist allows. Stop going up when a set leaves two reps, then 2 × 8 to 10 lighter." },
      { name: "Bulgarian split squat", dose: "2 × 6 a leg, 45 a hand", how: "Lighter than Dec 14 on purpose. The next block climbs from here, reps before weight." },
      { name: "Leg press", dose: "2 × 8", how: "Set by feel on a different machine, three reps left." },
      { name: "Pullups", dose: "2 × 5" },
      { name: "Incline press, second tool", dose: "2 × 8 to 12", how: "In place of the dips, which keeps the day near 70 minutes." },
      { name: "Lateral raise", dose: "2 × 12 to 15" },
      { ...trapBar("240 × 5"), how: "Or the nearest load under 240 this gym can make. Last, no belt, one easy set. It stays out if the back isn't quiet." },
    ],
  },
  "2026-12-30": { big: "Ride 30", items: [ride(30, "Very easy, the day after the heavy day. A walk instead if the back or legs ask.")] },
  "2026-12-31": {
    big: "Hard 4 × 3",
    summary: ["pushups"],
    items: [
      calves,
      pushups,
      rows,
      curls,
      {
        name: "Bike, intervals",
        dose: "4 × 3 min hard",
        how: "10 minutes easy first, 3 easy between, 5 easy after: about 35 minutes. Hard means a few words at a time by the last minute. Note the level and distance: they set next Thursday's number. A few hours after the pushups if the day allows.",
      },
    ],
  },
  "2027-01-01": { big: "Ride 45", items: [ride(45, "About 1% faster than Dec 26 at the same level, if you can still talk. Or basketball in its place if there is a game.")] },
  "2027-01-02": {
    big: "Hard 2 × 10",
    summary: ["pushups"],
    items: [
      hops,
      calves,
      pushups,
      rows,
      curls,
      {
        name: "Bike, steady-hard",
        dose: "2 × 10 min",
        how: "10 minutes easy first, 5 easy between, 10 easy after: 45 minutes. Steady-hard means short sentences, a pace you could hold for half an hour. Note the level and distance for Jan 9. A few hours later if the day allows.",
      },
    ],
  },
  "2027-01-03": { big: "Long 75", items: [ride(75, `${EASY} Hold Dec 27's pace for the extra 15 minutes.`, "Bike, long ride")] },
};
