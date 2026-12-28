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
 *
 * Redrawn again December 28, when the right wrist was still sore and the
 * owner asked for cardio every day until he is home, built as high as it can
 * go by then. He had ridden an hour a day since Dec 25 without finding it
 * hard. So it is about eight hours a week, mostly easy, with two hard rides
 * (4 × 4 minutes on Dec 31, 2 × 12 steady-hard on Jan 2) and a long ride of
 * 90. The pushups, rows and curls came out for the wrist, and the gym day
 * kept only the legs.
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

/** A ride's minutes, with the level and distance to aim at where the day has one. */
const ride = (min: number, how = EASY, name = "Bike, easy", aim?: string): DayItem => ({
  name,
  dose: aim ? `${min} min, ${aim}` : `${min} min`,
  how,
});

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
  "2026-12-28": { big: "Ride 60", items: [ride(60, `${EASY} Tomorrow is the gym day, so no pace to beat: Dec 27's pace is plenty.`, "Bike, easy", "level 5, about 26 km")] },
  "2026-12-29": {
    big: "Gym, legs",
    summary: ["no press"],
    items: [
      { name: "Bike, easy", dose: "10 min" },
      { name: "Approach jumps", dose: "3 × 3", how: "Only if this gym has the headroom the house doesn't." },
      { name: "Bulgarian split squat", dose: "2 × 6 a leg, 45 a hand", how: "Holding the dumbbells only if the wrist doesn't mind; else bodyweight, 2 × 12. The next block climbs from here, reps before weight." },
      { name: "Leg press", dose: "2 × 8", how: "Set by feel on a different machine, three reps left. Hips on the pad, knees short of lockout." },
      { name: "Lying leg curl", dose: "2 × 5 at 140", how: "Or the nearest that machine has." },
      { name: "Straight-knee calf raise", dose: "2 × 12 a side", how: "Slow, on the leg press." },
      { name: "Bike, easy", dose: "15 min", how: "At the gym, to finish. No press, pullups, dips or trap bar until the wrist is cleared." },
    ],
  },
  "2026-12-30": { big: "Ride 60", items: [ride(60, "Very easy, the day after the gym. Short of the distance is fine, or a walk if the legs ask.", "Bike, easy", "level 4 or 5, about 24 km")] },
  "2026-12-31": {
    big: "Hard 4 × 4",
    summary: ["hops"],
    items: [
      hops,
      calves,
      {
        name: "Bike, intervals",
        dose: "4 × 4 min hard, level 8, about 1.9 km each",
        how: "The level and distance are a guess, since nothing hard is logged yet: if the first effort feels too easy, the rest go at level 9. The easy minutes at level 5. 15 minutes easy first, 3 easy between, 15 easy after: about an hour. Hard means a word or two at a time by the end of each, and the fourth should go as far as the first, so start a touch under what feels right. Log it as House bike intervals, with the level and the distance of the four efforts. A few hours after the hops.",
      },
    ],
  },
  "2027-01-01": { big: "Ride 75", items: [ride(75, `${EASY} Dec 27's level and about 1% faster. Or basketball for part of it, if there is a game.`, "Bike, easy", "level 5, about 33 km")] },
  "2027-01-02": {
    big: "Steady 2 × 12",
    summary: ["hops"],
    items: [
      hops,
      calves,
      {
        name: "Bike, steady-hard",
        dose: "2 × 12 min, level 7, about 5.5 km each",
        how: "A guess from Dec 26, when 52 minutes at level 7 went at about 26 km/h without much trouble: this is a little quicker, for shorter. The easy minutes at level 5. 15 minutes easy first, 5 easy between, 15 easy after: about an hour. Steady-hard is short sentences, a pace you could hold for 40 minutes, not a sprint. Log it as House bike threshold, with the level and the distance of the two efforts; Jan 8 goes 2 × 15 from it.",
      },
    ],
  },
  "2027-01-03": { big: "Long 90", items: [ride(90, `${EASY} Dec 27's pace held for half an hour longer, not faster. Eat first and bring a drink. Jan 9 goes to 105.`, "Bike, long ride", "level 5, about 39 km")] },
};
