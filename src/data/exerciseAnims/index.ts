import type { Anim } from "./types";
import { CARDIO } from "./cardio";
import { LOWER } from "./lower";
import { UPPER } from "./upper";

/** Every stick figure, by id. Most ids are a lift's `LoadId` in `nextBlock.ts`. */
export const EXERCISE_ANIMS = { ...UPPER, ...LOWER, ...CARDIO } satisfies Record<string, Anim>;

export type AnimId = keyof typeof EXERCISE_ANIMS;

/** The loads whose figure goes by another name: both bike sessions pedal the same bike. */
const LOAD_ANIM: Record<string, AnimId> = { intervals: "bike", zone2: "bike" };

/** The figure for a card's line: its own `anim`, or its load's. Nothing for a press line, whose three tools each draw theirs. */
export function animFor(item: { anim?: AnimId; load?: string }): AnimId | undefined {
  if (item.anim) return item.anim;
  if (!item.load) return undefined;
  const id = LOAD_ANIM[item.load] ?? item.load;
  return id in EXERCISE_ANIMS ? (id as AnimId) : undefined;
}
