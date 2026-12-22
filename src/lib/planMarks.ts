import { BLOCK_PHASES, pieceById } from "@/data/nextBlock";
import type { PlanDay } from "./lastStretch";
import { blockDays } from "./nextBlockCalendar";
import { addDays } from "./nutrition";
import type { PlanMarks } from "./training";
import { GYM_SESSIONS, type SessionType } from "./trainingTypes";

/**
 * The lifting days and the deloads of both plans, as dates. The strip of seven
 * days counts what was lifted against them. Until December 22, 2026 it counted
 * against four a week, so a planned week off read as four missed.
 *
 * Server components only, so the plans' data stays out of Today's bundle.
 */
export function planMarks(stretch: PlanDay[]): PlanMarks {
  const block = blockDays();
  const eased = stretch.filter((d) => d.deload).map((d) => d.date);
  return {
    from: stretch[0]?.date ?? block[0].date,
    lifts: [
      ...stretch.filter((d) => !d.optional && GYM_SESSIONS.includes(d.slot as SessionType)).map((d) => d.date),
      ...block.filter((d) => d.slots.some((s) => ["heavy", "bench"].includes(pieceById(s.id).kind))).map((d) => d.date),
    ],
    deloads: [
      ...eased.filter((d) => !eased.includes(addDays(d, -1))),
      ...BLOCK_PHASES.filter((p) => p.deload).map((p) => p.start),
    ],
  };
}
