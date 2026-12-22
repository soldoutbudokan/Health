import { addDays, parseDateKey } from "./nutrition";

/**
 * `formatDateKey` in `nutrition.ts` reads the clock and the ambient locale.
 * Both are fine in a browser-only app and both are hazards here: every page is
 * pre-rendered on the build machine and then hydrated in a browser, and any
 * value that differs between those two moments is a hydration mismatch.
 *
 * So the day a label is relative to arrives as an argument — the build day,
 * threaded down from the server component — and the locale is pinned. Server
 * and client then render the identical string, and "Today" means the day the
 * snapshot was taken, the only day this build knows.
 */
export function formatDay(key: string, today: string): string {
  if (!key) return "";
  if (key === today) return "Today";
  if (key === addDays(today, -1)) return "Yesterday";
  return parseDateKey(key).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/** Curled quotes, a double prime for inches, and one kind of dash between words. */
const curl = (text: string): string => {
  let open = false;
  return text
    .replace(/"/g, (_, i: number) => {
      const before = text[i - 1] ?? " ";
      // A quote on a number closes one that is open, and is inches if none is.
      if (!open && /\d/.test(before)) return "\u2033";
      open = !open && /[\s([–—/,]/.test(before);
      return open ? "\u201c" : "\u201d";
    })
    .replace(/(^|[\s([–—/])'(?=\S)(?!n\b)/g, "$1\u2018")
    .replace(/'/g, "\u2019")
    .replace(/ (?:—|--) /g, " \u2013 ");
};

/**
 * A log line as it should be set: an en dash in a range ("700–1150 kcal"), sets
 * and reps as "2 × 5" however they were typed, "lb" for "lbs", and a set, a
 * date, a hyphened word or a number and its unit that stay on one line. Dates written with
 * hyphens are left alone. U+2060 joins what the line may not break. Display
 * only; the file keeps what was typed.
 */
export const typeset = (text: string): string =>
  curl(text)
    .replace(/(?<![\d-])(\d[\d,.]*)-(\d[\d,.]*)(?![\d-])/g, "$1–$2")
    .replace(/(\d)–(?=\d)/g, "$1–\u2060")
    .replace(/\b([A-Z])-(?=[A-Z])/g, "$1-\u2060")
    .replace(/([a-z])-(?=[a-z])/g, "$1-\u2060")
    .replace(/(\d) ?[x×] ?(?=\d)/g, "$1\u00a0×\u00a0")
    .replace(/\blbs\b/g, "lb")
    .replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Zone|Block) (?=\d)/g, "$1\u00a0")
    .replace(/(\d) (?=(?:g|kg|mg|mL|ml|L|oz|fl oz|kcal|lb|in|cm|min|reps?)\b)/g, "$1\u00a0");

/** "Nov 16". */
export const monthDay = (key: string): string =>
  parseDateKey(key).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "Nov 2–8", or "Sep 28 – Oct 4" across a month. */
export const dateRange = (from: string, to: string): string =>
  from.slice(0, 7) === to.slice(0, 7)
    ? `${monthDay(from)}–${Number(to.slice(8))}`
    : `${monthDay(from)} – ${monthDay(to)}`;

/** The day in the middle of a sentence: "today", "yesterday", "Sat, Aug 1". */
export function dayName(key: string, today: string): string {
  const day = formatDay(key, today);
  return day === "Today" || day === "Yesterday" ? day.toLowerCase() : day;
}

/** Long form for headings and captions: "Tuesday, August 4, 2026". */
export function formatFullDay(key: string): string {
  if (!key) return "";
  return parseDateKey(key).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
