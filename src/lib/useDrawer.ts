import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

/**
 * A calendar day that opens as a drawer under its week, for `/next-block` and
 * `/last-stretch`. Tapping the open day shuts it.
 *
 * A drawer closing above the tapped tile would pull it out from under the
 * finger, so the page first scrolls by whatever the tile moved. Then, if the
 * new drawer runs off the foot of the screen, the page glides up as far as the
 * drawer needs, and never so far that the tile goes under the nav. The drawer
 * is whatever carries `data-drawer`.
 *
 * Its own button or Escape shuts it as well, and both go back to the tile. A
 * long day closed from its foot would otherwise leave the page weeks further on.
 */
export function useDrawer(initial: string) {
  const [selected, setSelected] = useState(initial);
  const tapped = useRef<{ tile: HTMLElement; top: number } | null>(null);

  const select = (date: string, tile: HTMLElement) => {
    tapped.current = { tile, top: tile.getBoundingClientRect().top };
    setSelected((cur) => (cur === date ? "" : date));
  };

  useLayoutEffect(() => {
    if (!tapped.current) return;
    const { tile, top } = tapped.current;
    tapped.current = null;
    window.scrollBy({ top: tile.getBoundingClientRect().top - top, behavior: "instant" });

    const drawer = document.querySelector("[data-drawer]");
    if (!selected || !drawer) return;
    const nav = Math.max(0, document.querySelector(".site-nav")?.getBoundingClientRect().bottom ?? 0);
    const over = drawer.getBoundingClientRect().bottom + 16 - window.innerHeight;
    const room = tile.getBoundingClientRect().top - nav - 12;
    const up = Math.min(over, room);
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (up > 8) window.scrollBy({ top: up, behavior: quiet ? "instant" : "smooth" });
  }, [selected]);

  const close = () => {
    const tile = document.querySelector<HTMLElement>('.nb-tile[aria-expanded="true"], .ls-tile[aria-expanded="true"]');
    setSelected("");
    // Once the drawer is out of the page, or the scroll would be measured with it.
    requestAnimationFrame(() => tile?.focus());
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && selected) close();
  };

  return { selected, select, close, onKeyDown };
}
