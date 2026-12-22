"use client";

import { useEffect } from "react";

/**
 * Stops the stick figures nobody is looking at, and all of them for anyone
 * whose device asks for less motion. They are SMIL, which CSS can't stop, and
 * a calendar day mounts its own as it opens, so this watches the page for new
 * ones. It draws nothing.
 */
export function StillFigures() {
  useEffect(() => {
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    const inView = new WeakSet<Element>();
    const set = (s: SVGSVGElement) =>
      quiet.matches || !inView.has(s) ? s.pauseAnimations() : s.unpauseAnimations();

    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) inView.add(e.target);
        else inView.delete(e.target);
        set(e.target as SVGSVGElement);
      }
    });
    const figures = () => document.querySelectorAll<SVGSVGElement>("svg.ex-anim");
    const watch = () => figures().forEach((s) => seen.observe(s));
    const all = () => figures().forEach(set);

    watch();
    all();
    quiet.addEventListener("change", all);
    const added = new MutationObserver(watch);
    added.observe(document.querySelector(".arena") ?? document.body, { childList: true, subtree: true });
    return () => {
      quiet.removeEventListener("change", all);
      added.disconnect();
      seen.disconnect();
    };
  }, []);
  return null;
}
