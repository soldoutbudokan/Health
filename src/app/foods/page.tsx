"use client";

import { useDeferredValue, useMemo, useState } from "react";
import type { Food } from "@/lib/types";
import { PANTRY_FOODS } from "@/data/pantry";
import { RECIPE_FOODS } from "@/data/recipes";
import { RESTAURANT_FOODS } from "@/data/restaurants";
import { PACKAGED_FOODS, STAPLE_FOODS } from "@/data/staples";
import { BUILTIN_FOODS, caloriesPerProteinGram, foodLabel, searchFoods } from "@/lib/search";
import { round } from "@/lib/nutrition";
import { typeset } from "@/lib/labels";
import { Caret, Cross } from "@/components/Marks";
import { SourceBadge, sourceSentence } from "@/components/SourceBadge";

/**
 * The catalog. A client component because everything on it is interactive and
 * none of it is data from disk: the foods are a static module, the same in every
 * build.
 *
 * It is a reference, not a log. Nothing here can be eaten, starred or deleted.
 * A row opens for its note, and a log row that copies a catalog entry gets
 * numbers that have already been checked.
 *
 * It was every note printed in full until December 22, 2026: 49,000 pixels of
 * them, under filters that could reach 155 of the 413 foods.
 */

const KINDS: { name: string; foods: Food[] }[] = [
  { name: "All", foods: BUILTIN_FOODS },
  { name: "Recipes", foods: RECIPE_FOODS },
  { name: "Packaged", foods: PACKAGED_FOODS },
  { name: "Staples", foods: STAPLE_FOODS },
  { name: "Restaurants", foods: RESTAURANT_FOODS },
  { name: "Catered", foods: PANTRY_FOODS },
];

const SORTS = [
  { key: "name", name: "A to Z" },
  { key: "protein", name: "Most protein" },
  { key: "cost", name: "Leanest" },
] as const;

/** Past this many calories a gram, a food isn't there for its protein and the figure is noise. */
const NO_SOURCE = 50;
const costOf = (f: Food) => {
  const cost = caloriesPerProteinGram(f.macros);
  return cost !== null && cost <= NO_SOURCE ? cost.toFixed(1) : null;
};

/** How many stand open. The rest are behind a fold, so the page works without its JavaScript. */
const SHOWN = 40;

const kcal = (n: number) => round(n).toLocaleString("en-US");
const grams = (n: number | undefined) => (n === undefined ? undefined : round(n, 1).toLocaleString("en-US"));

/** A number in a column. Its decimal hangs in a slot of its own, so the units line up whether it has one or not. */
function Num({ n }: { n: number | undefined }) {
  if (n === undefined) return null;
  const [whole, tenth] = round(n, 1).toLocaleString("en-US").split(".");
  return (
    <>
      {whole}
      <span className="tenth">{tenth && `.${tenth}`}</span>
    </>
  );
}

export default function Foods() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All");
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("name");
  // The fold's rows are in the page as built, for a copy with no JavaScript. Once
  // the search or a button is used they are drawn only while the fold is open:
  // redrawing 373 hidden rows held a slow phone for a second on the first letter.
  const [used, setUsed] = useState(false);
  const [unfolded, setUnfolded] = useState(false);

  // The field keeps up with the typing and the list follows it.
  const asked = useDeferredValue(query);
  const ask = (text: string) => {
    setUsed(true);
    setQuery(text);
  };

  // A kind's count is what it holds of the search, so a tap never opens an empty list.
  const byKind = useMemo(
    () => new Map(KINDS.map((k) => [k.name, asked ? searchFoods(k.foods, asked, 9999) : k.foods])),
    [asked],
  );

  const found = useMemo(() => {
    const list = byKind.get(kind)!;
    if (sort === "protein") return [...list].sort((a, b) => b.macros.protein - a.macros.protein);
    if (sort === "cost") {
      // Fewest calories a gram first. A food with no protein has no ratio, so it goes last.
      const cost = (f: Food) => caloriesPerProteinGram(f.macros) ?? Infinity;
      return [...list].sort((a, b) => cost(a) - cost(b));
    }
    // A search keeps its own order, the best match first.
    return asked ? list : [...list].sort((a, b) => foodLabel(a).localeCompare(foodLabel(b)));
  }, [byKind, asked, kind, sort]);

  /** "373 more, from C to Z": what the fold holds, in the list's own order. */
  const behind = (() => {
    const rest = found.slice(SHOWN);
    if (rest.length === 0) return "";
    if (sort === "protein") return `with ${round(rest[0].macros.protein)} g of protein or less`;
    if (sort === "cost") return `at ${costOf(rest[0]) ?? `over ${NO_SOURCE}`} kcal a gram of protein and up`;
    if (asked) return "that match less closely";
    const letter = (f: Food) => foodLabel(f).charAt(0).toUpperCase();
    const [a, z] = [letter(rest[0]), letter(rest[rest.length - 1])];
    return a === z ? `under ${a}` : `from ${a} to ${z}`;
  })();

  const rows = (foods: Food[]) => (
    <ul>
      {foods.map((f) => (
        <Row key={f.id} food={f} />
      ))}
    </ul>
  );

  return (
    <div className="iron">
      <div className="board">
        <div className="iron-in">
          <h1>Foods</h1>
          <p className="board-lede">
            {BUILTIN_FOODS.length} foods, a serving each. Open one for where its numbers came from.
          </p>

          <div className="find">
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <path
                d="M13.2 13.2L18 18M15 8.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0z"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <input
              id="food-filter"
              type="search"
              value={query}
              onChange={(e) => ask(e.target.value)}
              placeholder="Name, brand or kind of food"
              aria-label="Search the foods by name, brand or kind"
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button type="button" onClick={() => ask("")} aria-label="Clear the search">
                <Cross size={16} />
              </button>
            )}
          </div>

          <div className="find-by">
            <div className="chips tnum" role="group" aria-label="Kind">
              {KINDS.map((k) => (
                <button
                  key={k.name}
                  type="button"
                  onClick={() => {
                    setUsed(true);
                    setKind(k.name);
                  }}
                  aria-pressed={kind === k.name}
                  data-none={byKind.get(k.name)!.length === 0 ? "" : undefined}
                >
                  {k.name} <small>{byKind.get(k.name)!.length}</small>
                </button>
              ))}
            </div>
            <div className="seg-named">
              <span id="food-order">Sort</span>
              <div className="seg" role="group" aria-labelledby="food-order">
              {SORTS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setUsed(true);
                    setSort(s.key);
                  }}
                  aria-pressed={sort === s.key}
                >
                  {s.key === "name" && query ? "Best match" : s.name}
                </button>
              ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="floor">
        <div className="iron-in">
          {found.length === 0 ? (
            <p className="card empty">
              Nothing matches &ldquo;{query}&rdquo;{kind !== "All" && ` in ${kind.toLowerCase()}`}. A one-off is logged with
              its own numbers and never gets an entry here.
            </p>
          ) : (
            <section className="card foods" data-sort={sort}>
              <header className="food-line">
                <h2 className="tnum" aria-live="polite">
                  {found.length === 1 ? "1 food" : `${found.length} foods`}
                </h2>
                <span>kcal</span>
                <span data-sorted={sort === "protein" ? "" : undefined}>
                  <span>Protein, g</span>
                  <span>Prot.</span>
                </span>
                <span>Carbs, g</span>
                <span>Fat, g</span>
                <span>Fiber, g</span>
                <span data-sorted={sort === "cost" ? "" : undefined}>kcal a gram of protein</span>
              </header>
              {rows(found.slice(0, SHOWN))}
              {found.length > SHOWN && (
                <details className="fold foods-rest" open={unfolded} onToggle={(e) => setUnfolded(e.currentTarget.open)}>
                  <summary>
                    <span className="tnum">
                      {found.length - SHOWN} more, {behind}
                    </span>
                    <Caret className="fold-caret" size={16} />
                  </summary>
                  {(unfolded || !used) && rows(found.slice(SHOWN))}
                </details>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/** A food, its serving and its numbers. Opens for the rest: the micros, the note and the source. */
function Row({ food: f }: { food: Food }) {
  const m = f.macros;
  const cost = costOf(f);
  // The first three have columns where there's room, so there they aren't said twice.
  const more = [
    { name: "Carbs", v: grams(m.carbs), unit: "g", column: true },
    { name: "Fat", v: grams(m.fat), unit: "g", column: true },
    { name: "Fiber", v: grams(m.fiber), unit: "g", column: true },
    { name: "Sugar", v: grams(m.sugar), unit: "g" },
    { name: "Sodium", v: m.sodium === undefined ? undefined : kcal(m.sodium), unit: "mg" },
  ];

  return (
    <li>
      <details className="fold">
        <summary className="food-line tnum">
          <div>
            <p className="meal-name">
              {typeset(foodLabel(f))} <SourceBadge source={f.source} />
            </p>
            <p className="meal-sub">
              {f.brand && `${typeset(f.brand)}, `}
              {/* "1 order" stays on one line. */}
              {typeset(f.per).replace(/^(\d+) /, "$1\u00a0")}
              <span className="food-cost">{cost !== null && `, ${cost} kcal a gram of protein`}</span>
            </p>
          </div>
          <span>{kcal(m.calories)}</span>
          <span className="prot">
            <Num n={m.protein} />
          </span>
          <span>
            <Num n={m.carbs} />
          </span>
          <span>
            <Num n={m.fat} />
          </span>
          <span>
            <Num n={m.fiber} />
          </span>
          <span>{cost}</span>
          <Caret className="fold-caret meal-caret" />
        </summary>
        <div className="meal-more">
          <dl className="food-more tnum">
            {more.map((n) => (
              <div key={n.name} data-column={n.column ? "" : undefined}>
                <dt>{n.name}</dt>
                <dd data-none={n.v === undefined ? "" : undefined}>
                  {n.v === undefined ? "not recorded" : `${n.v}\u00a0${n.unit}`}
                </dd>
              </div>
            ))}
          </dl>
          {f.note && <p>{typeset(f.note)}</p>}
          <p>{sourceSentence(f.source)}</p>
        </div>
      </details>
    </li>
  );
}
