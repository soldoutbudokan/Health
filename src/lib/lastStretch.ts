import { PROGRAM, exerciseOn } from "@/data/program";
import { DAY_PLANS } from "@/data/lastStretchDays";
import { addDays } from "./nutrition";
import { formatDay } from "./labels";
import {
  bestReps,
  bestWeight,
  byExercise,
  sameExercise,
  sessionSets,
  setLabel,
  topSet,
} from "./training";
import {
  CARDIO_SESSIONS,
  GYM_SESSIONS,
  SESSION_LABELS,
  type Session,
  type SessionType,
  type TrainingGoals,
  type WorkoutSet,
} from "./trainingTypes";

/**
 * The Last Stretch: the calendar from September 7, 2026 to the day the three
 * remaining strength goals close — trap bar 300 × 5, Smith squat 225 × 5,
 * ten bodyweight pullups — on the line where every session goes well. The
 * bench rides along at an assumed rate and is not a condition of finishing.
 *
 * This is the one place on the site that says what to do on a date. The
 * dashboard records and never schedules, and that rule stands; this page is
 * the exception the owner asked for on September 7, 2026, and it is confined
 * to `/last-stretch`. Nothing here migrates onto the dashboard.
 *
 * The plan is `data/last-stretch.csv`, one row per day. Everything computed
 * about it lives here as pure functions so the page can compute on the build
 * machine and hand the client component plain data: the client never sees
 * the CSVs, never reads the clock, and keeps no state beyond which day is
 * open.
 *
 * A tick is derived, never clicked. A day is done when `data/sessions.csv`
 * carries a session of the planned type on that date — the log is the only
 * writer, and a checkbox that saved to the browser would be a second copy of
 * the truth, which is the design this repo abandoned twice. Logging the
 * session is what ticks the box.
 */

/** What a day is for. Every SessionType, plus a day with nothing planned. */
export type PlanSlot = SessionType | "rest";

export interface PlanDay {
  date: string;
  slot: PlanSlot;
  /** break · return · trip · block-1 · deload · block-2 · contingency */
  phase: string;
  deload: boolean;
  /** Skipping it is following the plan. */
  optional: boolean;
  /** Planned top-set loads. Absent where the day has no such lift. */
  trapBar?: number;
  /**
   * Reps for the trap bar's top set where the plan sets them, added November
   * 28, 2026, so a 5 lb step the plates can't make can be written as one more
   * rep at the weight below, `290×6`, the way the stacks write theirs. No row
   * uses it now: 295 went back in once the 2.5s turned up. Absent means 5.
   */
  trapBarReps?: number;
  /**
   * The heavy lower's back-off sets, added September 29, 2026: a top set of 5,
   * then one set of 5 about 10% lighter. Absent means both sets at the top
   * weight, which is every light lower and every deload.
   */
  trapBarBackoff?: number;
  squat?: number;
  squatBackoff?: number;
  /**
   * The Bulgarian split squat, a hand, on the light lower days from December
   * 5, 2026, where it replaced the Smith squat. Blank before. It climbs 5 a
   * hand a clean session and is graded on the program's 6 reps.
   */
  splitSquat?: number;
  legCurl?: number;
  /**
   * Reps for the leg curl, cable row and lat pulldown where the plan sets
   * them, added September 22, 2026. All three stacks move in 10s, so a 5 lb step is written as
   * the pin below for one more rep. Absent means the program's usual reps.
   */
  legCurlReps?: number;
  /**
   * Per dumbbell, on the light lower days only, added September 19, 2026.
   * The heavy day's jumps are bodyweight by prescription and carry no number
   * on purpose. This one holds rather than climbs: the jump is graded on
   * speed, and 20 lbs a hand is already about a fifth of bodyweight, which is
   * the top of the band where a loaded jump is still a jump. Section 10 of
   * docs/training-plan.md says why.
   */
  weightedJumps?: number;
  bench?: number;
  benchBackoff?: number;
  /** "2×5", "test (9)", "2×4 easy, optional" — a string on purpose. */
  pullups?: string;
  /**
   * The accessory line, upper days only, added September 17, 2026. These are
   * rules rendered as numbers, not targets: the row rides at 82–84% of the
   * planned bench, the pulldown climbs toward bodyweight for the pullup, the
   * curl steps once a block, the Y raise and the fly hold. Section 10 of
   * docs/training-plan.md says why. Graded like the other loads.
   */
  cableRow?: number;
  cableRowReps?: number;
  latPulldown?: number;
  latPulldownReps?: number;
  /** The curl slot: preacher until Oct 2, 2026, Bayesian cable curl after. */
  curl?: number;
  /** The incline dumbbell curl, a hand, for when the cables are taken. */
  curlBackup?: number;
  yRaise?: number;
  /**
   * Both handles together, so 22.5 a hand is 45. The stack reads a hand, so
   * this is always twice a figure the stack can set.
   */
  cableFly?: number;
  /** "1×10", "1×8" on a deload — bodyweight, so a string like pullups. */
  dips?: string;
  /** A goal closing, or a step worth naming. */
  milestone?: string;
  note?: string;
}

export const PHASES: Record<string, { label: string; blurb: string }> = {
  break: {
    label: "The break",
    blurb: "BC, and the first deload in the log. The away routine plus the trunk block, daily.",
  },
  return: {
    label: "The return",
    blurb:
      "Belt on. The 14th learns it at 270 and 185; the 22nd takes the one 10 lb jump. Weekdays only, the weekend being spoken for; two forced rest days and a five-day trip sit inside this phase.",
  },
  trip: {
    label: "The trip",
    blurb: "A maintenance week, not a deload. The away routine in September, the daily routine in Mexico; each day's note says what goes with it.",
  },
  "block-1": {
    label: "Block 1",
    blurb:
      "The first uninterrupted weeks, on the standing shape: heavy lower Tuesday, heavy upper Thursday, the fasted weekend for the light days. Five pounds a session on the heavy days when both sets move well. No deload: the one planned for the week of Oct 12 came off on Sep 30, and that week's heavy days are in Ottawa.",
  },
  deload: {
    label: "Deload",
    blurb: "Same sessions, every weight down 10–15%.",
  },
  "block-2": {
    label: "Block 2",
    blurb:
      "Where the goals close. Trap bar 290 and squat 220 on Nov 17, then Mexico, then 290 and 220 again on Dec 1, 295 and the squat's 225 × 5 on Dec 9, and the trap bar's 300 × 5 on Dec 14. Ten pullups came early, on Oct 25.",
  },
  contingency: {
    label: "Contingency",
    blurb:
      "Buffer after the goals, to Jan 3. Both lifts closed, so the rest of the week of Dec 14 is off and the triples at 300 came out: the trap bar stays at 240 or under from here. Dec 21 was skipped for the right wrist, so Dec 29, at a gym in BC, is the first try at the next block's heavy day. BC runs from Dec 24 on one gym day a week, with the bike on every other day, about four hours a week with two hard rides, and pushups, rows, curls and calf raises at the house twice a week; the ceiling there is too low for jumps. The daily routine came off the calendar on Dec 15. The next block starts Jan 4.",
  },
};

export const PHASE_ORDER = [
  "break",
  "return",
  "trip",
  "block-1",
  "deload",
  "block-2",
  "contingency",
];

/* ------------------------------------------------------------- one day */

export type DayStatus =
  /** A session of the planned type was logged on the day. */
  | "done"
  /** Something was logged, but not the planned type. */
  | "swapped"
  /** The day has passed with nothing logged. */
  | "missed"
  /** Optional, and passed without a session — following the plan. */
  | "skipped"
  /** Nothing was planned. */
  | "rest"
  /** Today or later. */
  | "upcoming";

export interface PlannedLift {
  exercise: string;
  prescription: string;
  /** The plan's load for this day, where the file carries one. */
  planned?: string;
  /** The most recent logged top set before this day, for context. */
  last?: string;
  optional?: boolean;
  note?: string;
  /** The warmup ramp, top set and back-off with the plates for each. */
  ramp?: RampStep[];
  /** The trap bar's setup checklist, on the heavy lower days that carry it. */
  setup?: SetupCue;
}

/**
 * What the trap bar's setup checklist needs from the plan and the log. The
 * checklist itself is fixed text in `TrapBarSetup`; these two figures are the
 * line above it.
 */
export interface SetupCue {
  /** The day's planned top set, lbs. */
  top: number;
  /** The heaviest logged set of 5 or more before this day. Proof, not a plan. */
  best?: { weight: number; reps: number };
}

export interface RampStep {
  label: "Warmup" | "Top set" | "Back-off";
  weight: number;
  reps: number;
  /** Plates on each side of the bar, "45 + 45 + 25". */
  perSide: string;
}

export interface LoggedLift {
  exercise: string;
  sets: string;
  /** "125", or "120 × 6" where the plan sets the reps. */
  planned?: string;
  verdict?: "hit" | "under" | "over";
}

export interface DayView {
  plan: PlanDay;
  status: DayStatus;
  /**
   * What the cell shows under the session name, one entry per line:
   * "270 / 185" (trap bar, squat — top sets only; the back-offs are in the
   * day's detail) on a lower day, "165 / 150" (top set, back-offs) on a heavy
   * upper, "135 ×8" then "test" on a light upper with a pullup test. A phone
   * splits the "a / b" line in two.
   */
  summary: string[];
  lifts: PlannedLift[];
  logged?: {
    type: SessionType;
    label: string;
    fatigue?: number;
    flags: string[];
    note?: string;
    lifts: LoggedLift[];
  };
}

export interface WeekView {
  /** The Monday. */
  start: string;
  phase: string;
  days: DayView[];
}

/* ---------------------------------------------------------------- ramp */

/**
 * The trap bar's warmup ramp on a heavy lower, asked for on November 11, 2026
 * after the Nov 3 ramp spent 270 × 4 ahead of a top set at 290. Eleven warmup
 * reps: 5 near half, 3 near 70%, 2 near 83%, then a single near 93% that
 * checks the day without costing anything. Written out per top weight because
 * each step has to load from the gym's plates on the 60 lb home bar. A top
 * weight with no row here shows no ramp; add the row, don't guess one.
 *
 * The plates, as the owner gave them on November 28, 2026: one 45, one 35, one
 * 25 and one 10 a side, sometimes a 5, and a pair of 2.5s he can usually find.
 * So 290 is the four big plates, 295 adds the 2.5 and 300 the 5, and 260 and
 * 265 can't be made at all. Until that day this file assumed any number of
 * each plate and printed two 45s a side.
 */
const TRAP_BAR_LBS = 60;
const PLATES = [45, 35, 25, 10, 5, 2.5];
/** The plates that aren't always at the bar. */
const SMALL = [5, 2.5];
const RAMP_FROM = "2026-11-17";
const TRAP_BAR_RAMPS: Record<number, [weight: number, reps: number][]> = {
  290: [[150, 5], [200, 3], [240, 2], [270, 1]],
  295: [[150, 5], [200, 3], [245, 2], [275, 1]],
  300: [[150, 5], [210, 3], [250, 2], [280, 1]],
  // The capped set from December 14, 2026: one warmup, then 240. No stretch row
  // reads it, since the trial days are `full-body`; `/next-block` does.
  240: [[150, 5]],
};

/**
 * One of each plate a side, largest first, which is also the order they go on
 * the bar. Uses as few of the small plates as it can, since they aren't
 * always there. Undefined when the plates can't make the weight.
 */
function perSide(weight: number): string | undefined {
  const target = (weight - TRAP_BAR_LBS) / 2;
  const small = (p: number[]) => p.filter((x) => SMALL.includes(x)).length;
  const better = (a: number[], b: number[]) => {
    if (small(a) !== small(b)) return small(a) < small(b);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
    }
    return false;
  };
  let best: number[] | undefined;
  for (let mask = 0; mask < 1 << PLATES.length; mask++) {
    const pick = PLATES.filter((_, i) => mask & (1 << i));
    if (pick.reduce((x, y) => x + y, 0) !== target) continue;
    if (!best || better(pick, best)) best = pick;
  }
  return best?.join(" + ");
}

/**
 * The ramp to a top set, with the plates for every step. Shared with the next
 * block's heavy day, whose one set is 240 × 5 after a single warmup, with no
 * back-off. Until December 14, 2026 that day took a triple at 300.
 */
export function trapBarRampFor(top: number, topReps: number, backoff?: number): RampStep[] | undefined {
  const warmups = TRAP_BAR_RAMPS[top];
  if (!warmups) return undefined;
  const step = (label: RampStep["label"], weight: number, reps: number): RampStep => ({
    label,
    weight,
    reps,
    perSide: perSide(weight) ?? "these plates can't make it",
  });
  return [
    ...warmups.map(([w, r]) => step("Warmup", w, r)),
    step("Top set", top, topReps),
    ...(backoff === undefined ? [] : [step("Back-off", backoff, 5)]),
  ];
}

/**
 * Only a home heavy lower with a back-off gets one: the light days need two
 * warmup sets and no table, and the `full-body` trial days from Dec 21 put the
 * trap bar last at 240, which takes one warmup set.
 */
function trapBarRamp(plan: PlanDay): RampStep[] | undefined {
  if (plan.slot !== "heavy-lower" || plan.date < RAMP_FROM) return undefined;
  if (plan.trapBar === undefined || plan.trapBarBackoff === undefined) return undefined;
  return trapBarRampFor(plan.trapBar, plan.trapBarReps ?? 5, plan.trapBarBackoff);
}

/**
 * The setup checklist, asked for on November 14, 2026, after film of Nov 3's
 * 290 × 3 showed the bar set about 4 in behind mid-foot and rolling forward as
 * the first rep started. Every heavy lower from the same date as the ramp,
 * the BC row included: where to stand does not depend on whose bar it is.
 */
const SETUP_FROM = RAMP_FROM;

function trapBarSetup(plan: PlanDay, sets: WorkoutSet[]): SetupCue | undefined {
  if (plan.slot !== "heavy-lower" || plan.date < SETUP_FROM) return undefined;
  if (plan.trapBar === undefined) return undefined;
  const best = bestWeight(
    sets.filter((s) => s.date < plan.date),
    "Trap bar deadlift",
    5,
  );
  return {
    top: plan.trapBar,
    best:
      best?.weightLbs !== undefined && best.reps !== undefined
        ? { weight: best.weightLbs, reps: best.reps }
        : undefined,
  };
}

/** The curl column holds whichever curl the slot carried on that date. */
const isCurl = (exercise: string) =>
  sameExercise(exercise, "Bayesian cable curl") || sameExercise(exercise, "Preacher curl");

/** Which plan column an exercise on the program reads its load from. */
function plannedLoad(plan: PlanDay, exercise: string): string | undefined {
  const fmt = (n: number | undefined) => (n === undefined ? undefined : `${n} lbs`);
  const withBackoff = (top: number | undefined, backoff: number | undefined) =>
    top !== undefined && backoff !== undefined ? `${top} lbs, back-off ${backoff}` : fmt(top);
  if (sameExercise(exercise, "Trap bar deadlift")) return withBackoff(plan.trapBar, plan.trapBarBackoff);
  if (sameExercise(exercise, "Smith machine squat")) return withBackoff(plan.squat, plan.squatBackoff);
  if (sameExercise(exercise, "Bulgarian split squat")) {
    return plan.splitSquat === undefined ? undefined : `${plan.splitSquat} lbs a hand`;
  }
  if (sameExercise(exercise, "Lying leg curl")) return fmt(plan.legCurl);
  if (sameExercise(exercise, "Weighted jumps")) {
    return plan.weightedJumps === undefined ? undefined : `${plan.weightedJumps} lbs a hand`;
  }
  if (sameExercise(exercise, "Bench press")) {
    if (plan.bench === undefined) return undefined;
    return plan.benchBackoff !== undefined
      ? `${plan.bench} lbs, back-offs ${plan.benchBackoff}`
      : `${plan.bench} lbs`;
  }
  if (sameExercise(exercise, "Pullups")) return plan.pullups;
  if (sameExercise(exercise, "Cable row")) return fmt(plan.cableRow);
  if (sameExercise(exercise, "Lat pulldown")) return fmt(plan.latPulldown);
  if (isCurl(exercise)) {
    if (plan.curl === undefined) return undefined;
    return plan.curlBackup === undefined
      ? `${plan.curl} lbs`
      : `${plan.curl} lbs, or ${plan.curlBackup} a hand on the incline curl`;
  }
  if (sameExercise(exercise, "Incline dumbbell curl")) return fmt(plan.curlBackup);
  if (sameExercise(exercise, "Seated Y raise")) return fmt(plan.yRaise);
  if (sameExercise(exercise, "Cable fly")) {
    if (plan.cableFly === undefined) return undefined;
    return `${plan.cableFly} lbs, ${plan.cableFly / 2} a hand`;
  }
  if (sameExercise(exercise, "Dips")) return plan.dips;
  return undefined;
}

/** The number a logged top set is graded against, if the plan has one. */
function plannedNumber(plan: PlanDay, exercise: string): number | undefined {
  if (sameExercise(exercise, "Trap bar deadlift")) return plan.trapBar;
  if (sameExercise(exercise, "Smith machine squat")) return plan.squat;
  if (sameExercise(exercise, "Bulgarian split squat")) return plan.splitSquat;
  if (sameExercise(exercise, "Lying leg curl")) return plan.legCurl;
  if (sameExercise(exercise, "Weighted jumps")) return plan.weightedJumps;
  if (sameExercise(exercise, "Bench press")) return plan.bench;
  if (sameExercise(exercise, "Cable row")) return plan.cableRow;
  if (sameExercise(exercise, "Lat pulldown")) return plan.latPulldown;
  if (isCurl(exercise)) return plan.curl;
  if (sameExercise(exercise, "Incline dumbbell curl")) return plan.curlBackup;
  if (sameExercise(exercise, "Seated Y raise")) return plan.yRaise;
  if (sameExercise(exercise, "Cable fly")) return plan.cableFly;
  return undefined;
}

/** Reps the plan sets for a lift, where it overrides the program's. */
function plannedReps(plan: PlanDay, exercise: string): number | undefined {
  if (sameExercise(exercise, "Trap bar deadlift")) return plan.trapBarReps;
  if (sameExercise(exercise, "Lying leg curl")) return plan.legCurlReps;
  if (sameExercise(exercise, "Cable row")) return plan.cableRowReps;
  if (sameExercise(exercise, "Lat pulldown")) return plan.latPulldownReps;
  // The split squat steps on reps, so a 2 × 5 at the planned weight is short.
  if (sameExercise(exercise, "Bulgarian split squat") && plan.splitSquat !== undefined) {
    return PROGRAM.find((p) => p.id === plan.slot)?.exercises.find((e) =>
      sameExercise(e.name, exercise),
    )?.reps;
  }
  return undefined;
}

/**
 * The most recent logged top set of an exercise strictly before a date —
 * "270 × 5 on Aug 28" — so the day's card shows where the lift last was
 * beside where the plan wants it. Weight wins, then reps, then time.
 */
export function lastPerformed(
  sets: WorkoutSet[],
  exercise: string,
  before: string,
  today: string,
): string | undefined {
  let lastDate: string | undefined;
  for (const s of sets) {
    if (s.date >= before || !sameExercise(s.exercise, exercise)) continue;
    if (!lastDate || s.date > lastDate) lastDate = s.date;
  }
  if (!lastDate) return undefined;
  const onDay = sets.filter(
    (s) => s.date === lastDate && sameExercise(s.exercise, exercise),
  );
  const best =
    topSet(onDay, exercise) ??
    onDay.reduce<WorkoutSet | undefined>(
      (b, s) => (s.reps !== undefined && (!b || (b.reps ?? 0) < s.reps) ? s : b),
      undefined,
    ) ??
    onDay[0];
  return `${setLabel(best)} on ${formatDay(lastDate, today)}`;
}

/**
 * From November 20, 2026, by request, every bench day is the planned weight
 * (155) for as many sets as the day has, each to max reps over the full range:
 * the bar to the chest with the blades pinned, no hard lockout. The program's
 * sets × reps no longer describe those days, so the card says this instead.
 */
const BENCH_MAX_REPS_FROM = "2026-11-20";

function benchMaxReps(plan: PlanDay): boolean {
  return plan.bench !== undefined && plan.date >= BENCH_MAX_REPS_FROM;
}

function summaryOf(plan: PlanDay): string[] {
  // A day written out in `lastStretchDays.ts` names its own two lines.
  const written = DAY_PLANS[plan.date];
  if (written) return written.summary;
  const lines: string[] = [];
  if (plan.trapBar !== undefined || plan.squat !== undefined) {
    const trap = plan.trapBarReps !== undefined ? `${plan.trapBar} ×${plan.trapBarReps}` : `${plan.trapBar ?? "–"}`;
    lines.push(`${trap} / ${plan.squat ?? "–"}`);
  }
  if (plan.bench !== undefined) {
    lines.push(
      benchMaxReps(plan)
        ? `${plan.bench} max reps`
        : plan.slot === "light-upper"
        ? `${plan.bench} ×8`
        : plan.benchBackoff !== undefined
          ? `${plan.bench} / ${plan.benchBackoff}`
          : `${plan.bench}`,
    );
  }
  if (plan.pullups?.startsWith("test")) lines.push("pullup test");
  return lines;
}

/** BC's rides are planned as `conditioning` and may be logged as Zone 2 or intervals. */
const answers = (type: SessionType, slot: PlanSlot): boolean =>
  type === slot || (slot === "conditioning" && CARDIO_SESSIONS.includes(type));

/**
 * The session logged on a date. Two can share a day — Aug 22 carried a light
 * upper and a basketball row — so the planned type wins, then a lifting day,
 * then whatever is there.
 */
function loggedOn(sessions: Session[], date: string, slot: PlanSlot): Session | undefined {
  const onDay = sessions.filter((s) => s.date === date);
  return (
    onDay.find((s) => answers(s.type, slot)) ??
    onDay.find((s) => GYM_SESSIONS.includes(s.type)) ??
    onDay[0]
  );
}

export function statusOf(
  plan: PlanDay,
  logged: Session | undefined,
  today: string,
): DayStatus {
  if (logged) {
    return answers(logged.type, plan.slot) || plan.slot === "rest" ? "done" : "swapped";
  }
  if (plan.slot === "rest") return "rest";
  if (plan.date >= today) return "upcoming";
  return plan.optional ? "skipped" : "missed";
}

export function dayView(
  plan: PlanDay,
  sessions: Session[],
  sets: WorkoutSet[],
  today: string,
): DayView {
  const logged = loggedOn(sessions, plan.date, plan.slot);
  const status = statusOf(plan, logged, today);
  const program = plan.slot === "rest" ? undefined : PROGRAM.find((p) => p.id === plan.slot);

  // A day before a swap shows the lift it was planned with, not its successor.
  const lifts: PlannedLift[] = (program?.exercises ?? []).map((slot) => {
    const e = exerciseOn(slot, plan.date);
    const reps = plannedReps(plan, e.name);
    return {
      exercise: e.name,
      prescription:
        sameExercise(e.name, "Bench press") && benchMaxReps(plan)
          ? "Sets to max reps, full range"
          : sameExercise(e.name, "Trap bar deadlift") && reps !== undefined && plan.trapBarBackoff !== undefined
          ? `Top set of ${reps}, then a back-off of 5`
          : reps !== undefined && reps !== e.reps && e.sets !== undefined
          ? `${e.sets} × ${reps}`
          : e.prescription,
      planned: plannedLoad(plan, e.name),
      last: lastPerformed(sets, e.name, plan.date, today),
      optional: e.optional,
      note: e.note,
      ramp: sameExercise(e.name, "Trap bar deadlift") ? trapBarRamp(plan) : undefined,
      setup: sameExercise(e.name, "Trap bar deadlift") ? trapBarSetup(plan, sets) : undefined,
    };
  });

  // A session with no program entry lists what `lastStretchDays.ts` wrote out for it.
  const written = DAY_PLANS[plan.date];
  if (!program && written) {
    for (const item of written.items) {
      lifts.push({ exercise: item.name, prescription: item.how ?? "", planned: item.dose });
    }
  }

  const view: DayView = { plan, status, summary: summaryOf(plan), lifts };

  if (logged) {
    const daySets = sessionSets(sets, plan.date, logged.type);
    const loggedLifts: LoggedLift[] = byExercise(daySets)
      .filter((g) =>
        g.sets.some(
          (s) =>
            s.kind === "compound" ||
            s.kind === "isolation" ||
            s.kind === "jump" ||
            // The cable fly closes the light upper as a finisher but still has
            // a number on the plan; the sled, a timed finisher, has none.
            (s.kind === "finisher" && plannedNumber(plan, g.exercise) !== undefined),
        ),
      )
      .map((g) => {
        const top = topSet(g.sets, g.exercise);
        const planned = plannedNumber(plan, g.exercise);
        const reps = plannedReps(plan, g.exercise);
        const weight = top?.weightLbs;
        let verdict: LoggedLift["verdict"];
        if (planned !== undefined && weight !== undefined) {
          if (weight !== planned) verdict = weight > planned ? "over" : "under";
          else {
            // Same pin as planned: where the plan sets reps, every set at that
            // pin has to reach them, the way a set that is not clean repeats.
            const done = g.sets
              .filter((s) => s.weightLbs === weight && s.reps !== undefined)
              .map((s) => s.reps!);
            const fewest = done.length > 0 ? Math.min(...done) : undefined;
            verdict =
              reps === undefined || fewest === undefined || fewest === reps
                ? "hit"
                : fewest > reps
                  ? "over"
                  : "under";
          }
        }
        return {
          exercise: g.exercise,
          sets: g.sets.map(setLabel).join("  "),
          planned:
            planned === undefined ? undefined : reps !== undefined ? `${planned} × ${reps}` : `${planned}`,
          verdict,
        };
      });
    view.logged = {
      type: logged.type,
      label: SESSION_LABELS[logged.type],
      fatigue: logged.fatigue,
      flags: logged.flags,
      note: logged.note,
      lifts: loggedLifts,
    };
  }

  return view;
}

/* --------------------------------------------------------------- weeks */

/** The Monday on or before a date. */
export function mondayOf(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  return addDays(date, -dow);
}

/**
 * The plan as Monday-start weeks. A week's phase is its Monday's phase — the
 * week of Sep 21 holds two return days and five trip days and is filed under
 * the return, which is what the heading needs; each day still carries its
 * own phase for the detail.
 */
export function weeks(
  plans: PlanDay[],
  sessions: Session[],
  sets: WorkoutSet[],
  today: string,
): WeekView[] {
  const byDate = new Map(plans.map((p) => [p.date, p]));
  if (plans.length === 0) return [];
  const first = mondayOf(plans[0].date);
  const last = plans[plans.length - 1].date;
  const out: WeekView[] = [];
  for (let start = first; start <= last; start = addDays(start, 7)) {
    const days: DayView[] = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(start, i);
      const plan =
        byDate.get(date) ??
        ({ date, slot: "rest", phase: "", deload: false, optional: false } as PlanDay);
      days.push(dayView(plan, sessions, sets, today));
    }
    out.push({ start, phase: byDate.get(start)?.phase ?? days[0].plan.phase, days });
  }
  return out;
}

/* --------------------------------------------------------------- goals */

export interface GoalTrack {
  id: string;
  name: string;
  target: number;
  unit: string;
  /** Best so far, from the log. */
  current?: number;
  currentOn?: string;
  /** The plan's date for closing it, from the milestone column. */
  plannedOn?: string;
  /** The date the log first met the target, if it has. */
  hitOn?: string;
  /** Bench is tracked but not a condition of finishing. */
  rider: boolean;
}

const MILESTONE_KEY: Record<string, RegExp> = {
  deadlift: /trap bar/i,
  squat: /squat/i,
  pullups: /pullup/i,
  bench: /bench/i,
};

/**
 * The three goals the stretch is about, plus the bench as a rider. Graded on
 * real top sets only, the same rule the training page keeps: nothing
 * estimated feeds this. `/next-block` passes its own list, which adds the
 * dips: they closed in August, before the stretch, so the stretch never
 * tracked them, but the next block holds them like the rest.
 */
export function goalTracks(
  goals: TrainingGoals,
  plans: PlanDay[],
  sets: WorkoutSet[],
  wanted: string[] = ["deadlift", "squat", "pullups", "bench"],
): GoalTrack[] {
  return wanted
    .map((id) => goals.goals.find((g) => g.id === id))
    .filter((g): g is NonNullable<typeof g> => g !== undefined)
    .map((g) => {
      const isReps = g.metric === "reps";
      const best = isReps
        ? bestReps(sets, g.exercise)
        : bestWeight(sets, g.exercise, g.reps ?? 5);
      const current = isReps ? best?.reps : best?.weightLbs;
      const key = MILESTONE_KEY[g.id];
      const plannedOn = plans.find((p) => p.milestone && key?.test(p.milestone))?.date;

      let hitOn: string | undefined;
      for (const s of sets) {
        if (!sameExercise(s.exercise, g.exercise)) continue;
        const value = isReps
          ? s.weightLbs === undefined
            ? s.reps
            : undefined
          : s.reps !== undefined && s.reps >= (g.reps ?? 5)
            ? s.weightLbs
            : undefined;
        if (value !== undefined && value >= g.target && (!hitOn || s.date < hitOn)) {
          hitOn = s.date;
        }
      }

      return {
        id: g.id,
        name: g.name,
        target: g.target,
        unit: g.unit,
        current,
        currentOn: best?.date,
        plannedOn,
        hitOn,
        rider: g.id === "bench",
      };
    });
}

/** Planned sessions that have passed, and how many were logged as planned. */
export function tally(views: DayView[], today: string): { done: number; due: number } {
  let done = 0;
  let due = 0;
  for (const v of views) {
    if (v.plan.slot === "rest" || v.plan.optional || v.plan.date >= today) continue;
    due++;
    if (v.status === "done") done++;
  }
  return { done, due };
}
