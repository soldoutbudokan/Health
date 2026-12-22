import { round } from "./nutrition";

/**
 * How much of something was eaten, as a person would say it. The log keeps what
 * one serving is and how many there were, "16 pieces (40 g)" and 0.3125, and
 * the meals printed just that until December 22, 2026: "0.31 × 16 pieces".
 * This prints "5 pieces, 13 g". Display only, and a serving it can't read falls
 * back to the multiplier.
 */

const FRACTIONS: [number, string][] = [
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [1 / 2, "½"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
];

/** Units that take no plural. */
const MEASURED = "g|kg|mg|mL|ml|L|oz|fl oz|tbsp|tsp|kcal";
const COUNTED = "pieces?|chips|crackers|slices?|almonds|nuts|shrimp|cookies";
const NUMBER = String.raw`\d+(?:\.\d+)?`;
/** "~119 g", "assumed ~90 g", "~13 pieces", "~45 g with sauce": an amount that scales. */
const AMOUNT = new RegExp(`^(assumed )?(about |~)?(${NUMBER}) ?(${MEASURED}|${COUNTED})((?: [a-z]+){0,3})$`);
const IS_MEASURED = new RegExp(`^(${MEASURED})( .*)?$`);

/** 1.75 → "1¾", 5.0004 → "5", 1.27 → "1.27", 43.2 of something small → "about 43". */
function count(n: number, small = false): string {
  const whole = Math.floor(n + 1e-9);
  const rest = n - whole;
  if (Math.abs(n - Math.round(n)) < 0.03 && Math.round(n) > 0) return `${Math.round(n)}`;
  const near = FRACTIONS.find(([f]) => Math.abs(rest - f) < 0.012);
  if (near && whole < 10) return `${whole > 0 ? whole : ""}${near[1]}`;
  if (small && n > 3) return `about ${Math.round(n)}`;
  return `${round(n, n < 2 ? 2 : 1)}`;
}

/** Grams and the like, to no more places than a label has. An estimate over 100 rounds to 5. */
function measure(n: number, about: boolean): string {
  if (n >= 100) return `${about ? Math.round(n / 5) * 5 : Math.round(n)}`;
  return `${round(n, n < 10 ? 1 : 0)}`;
}

/** Scales "~119 g", "15 mL / 17 g" or "28 g, ~13 pieces". Undefined when it is anything else. */
function scaled(text: string, by: number): string | undefined {
  const parts = text.split(/(, | \/ )/);
  const out = parts.map((p, i) => {
    if (i % 2 === 1) return p;
    const m = AMOUNT.exec(p);
    if (!m) return undefined;
    const [, assumed = "", about = "", n, unit, tail] = m;
    const size = Number(n) * by;
    const figure = IS_MEASURED.test(unit) ? measure(size, about !== "") : `${Math.round(size)}`;
    return `${assumed}${about ? "~" : ""}${figure} ${unit}${tail}`;
  });
  return out.includes(undefined) ? undefined : out.join("");
}

/** The thing itself, for more than one of it: "cookie" → "cookies", "patty" → "patties". */
function plural(noun: string): string {
  const words = noun.split(" ");
  const last = words.length - 1;
  const w = words[last];
  if (/^(medium|large|small|venti|grande|tall)$/.test(w) || (/s$/.test(w) && !/ss$/.test(w))) return noun;
  words[last] = /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : /(ch|sh|ss|x|z)$/.test(w) ? `${w}es` : `${w}s`;
  return words.join(" ");
}

export function portion(servings: number, per: string): string {
  if (servings === 1) return per;
  const fallback = `${round(servings, 2)} × ${per}`;

  // "a bit (~20 g)": nothing to count, so the weight says it.
  const loose = /^(a bit|a little|some)\b(.*?) ?\((.+)\)$/.exec(per);
  if (loose) {
    const weight = scaled(loose[3], servings);
    return weight ? `${loose[1]}${loose[2]}, ${weight}` : fallback;
  }

  // The amount, what's in the brackets, then anything after: "1 venti (24 fl oz), less ice".
  const m = new RegExp(
    `^(about |~)?(\\d+/\\d+|${NUMBER}) ?([^(),;]*?)(?: \\(([^()]+)\\))?((?:,|;) .+)?$`,
  ).exec(per);
  if (!m) return fallback;
  const [, about = "", figure, noun, inside, after = ""] = m;
  if (!noun) return fallback;
  const [top, bottom = "1"] = figure.split("/");
  const one = Number(top) / Number(bottom);
  const many = one * servings;
  const weight = inside === undefined ? undefined : scaled(inside, servings);

  if (IS_MEASURED.test(noun)) {
    const spoon = /^(tbsp|tsp)/.test(noun);
    const size = spoon ? (about ? `${round(many, 1)}` : count(many)) : measure(many, about !== "");
    return `${about}${size} ${noun}${weight ? ` (${weight})` : ""}${after}`;
  }

  // Half a plate of three tamales is half of that plate, not a smaller plate.
  if (inside !== undefined && weight === undefined) {
    if (many < 1 && one === 1) {
      return `${count(many)} of ${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun} (${inside})${after}`;
    }
    return `${about}${count(many)} ${many > 1 ? plural(noun) : noun} (each: ${inside})${after}`;
  }
  const things = many > 1.02 ? plural(noun) : one > 1 ? noun.replace(/s$/, "") : noun;
  const n = one > 3 && about ? `${Math.round(many)}` : count(many, one > 3);
  return `${about}${n} ${things}${weight ? `, ${weight}` : ""}${after}`;
}

const WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const HALVES: Record<string, string> = { "¼": ".25", "⅓": ".33", "½": ".5", "⅔": ".67", "¾": ".75" };

/** Letters and figures only, so "Half a medium" and "½ medium" come out the same. */
export const plain = (text: string): string =>
  text
    .toLowerCase()
    .replace(/\bhalf an? /g, "½ ")
    .replace(/(\d?)([¼⅓½⅔¾])/g, (_, whole, part) => `${whole || "0"}${HALVES[part]}`)
    .replace(new RegExp(`\\b(${WORDS.join("|")})\\b`, "g"), (w) => `${WORDS.indexOf(w) + 1}`)
    .replace(/[^a-z0-9.]+|\.(?!\d)/g, " ")
    .replace(/ +/g, " ")
    .trim();

/** Every part of a log line's description that `said` hasn't covered already. */
export function unsaid(what: string, said: string): string {
  const covered = ` ${plain(said)} `;
  return what
    .split(/, /)
    .filter((part) => !covered.includes(` ${plain(part)} `))
    .join(", ");
}
