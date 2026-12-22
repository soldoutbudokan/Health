"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/**
 * One pointer and one tab stop for a whole chart. A hover, a tap, a drag across
 * or an arrow key reads the nearest mark. Every bar was a button until December
 * 22, 2026: 444 tab stops on Today, each too thin for a thumb.
 *
 * `centres` are the marks across the plot, 0 to 1. `rest` is the one read when
 * nothing is being pointed at, and a new `scope` goes back to it.
 */
export function useScrub(centres: number[], rest: number, scope: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [held, setHeld] = useState<{ at: number; scope: string } | null>(null);
  const live = held !== null && held.scope === scope;
  const at = Math.min(live ? held.at : rest, centres.length - 1);

  const read = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const x = (clientX - box.left) / box.width;
    let best = 0;
    for (let i = 1; i < centres.length; i++) {
      if (Math.abs(centres[i] - x) < Math.abs(centres[best] - x)) best = i;
    }
    setHeld({ at: best, scope });
  };

  return {
    at,
    live,
    bind: {
      ref,
      role: "slider" as const,
      tabIndex: 0,
      "aria-valuemin": 0,
      "aria-valuemax": centres.length - 1,
      "aria-valuenow": at,
      onPointerDown: (e: PointerEvent) => read(e.clientX),
      onPointerMove: (e: PointerEvent) => {
        if (e.pointerType === "mouse" || e.buttons > 0) read(e.clientX);
      },
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType === "mouse") setHeld(null);
      },
      onKeyDown: (e: KeyboardEvent) => {
        const last = centres.length - 1;
        const to = {
          ArrowLeft: at - 1,
          ArrowDown: at - 1,
          ArrowRight: at + 1,
          ArrowUp: at + 1,
          PageDown: at - 7,
          PageUp: at + 7,
          Home: 0,
          End: last,
        }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        setHeld({ at: Math.max(0, Math.min(to, last)), scope });
      },
    },
  };
}
