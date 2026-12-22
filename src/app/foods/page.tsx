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
 * A row opens for its note and its id, and a log row that copies a catalog entry
 * gets numbers that have already been checked.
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

/** How many stand open. The rest are behind a fold, so the page works without its JavaScript. */
const SHOWN = 40;

const kcal = (n: number) => round(n).toLocaleString("en-US");
const grams = (n: number | undefined) => (n === undefined ? undefined : round(n, 1).toLocaleString("en-US"));

/** A number in a column. Its decimal hangs in a slot of its own, so the units line up whether it has one or not. */
function Num({ n }: { n: number | null | undefined }) {
  if (n === undefined || n === null) return null;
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

  const found = useMemo(() => {
    const from = KINDS.find((k) => k.name === kind)!.foods;
    const list = searchFoods(from, asked, 9999);
    if (sort === "protein") return [...list].sort((a, b) => b.macros.protein - a.macros.protein);
    if (sort === "cost") {
      // Fewest calories a gram first. A food with no protein has no ratio, so it goes last.
      const cost = (f: Food) => caloriesPerProteinGram(f.macros) ?? Infinity;
      return [...list].sort((a, b) => cost(a) - cost(b));
    }
    // A search keeps its own order, the best match first.
    return asked ? list : [...list].sort((a, b) => foodLabel(a).localeCompare(foodLabel(b)));
  }, [asked, kind, sort]);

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
            {BUILTIN_FOODS.length} foods with their numbers checked. Open one for where they came from.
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
                >
                  {k.name} <small>{k.foods.length}</small>
                </button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="Order">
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
                <span>
                  <span>Protein</span>
                  <span>Prot.</span>
                </span>
                <span>Carbs</span>
                <span>Fat</span>
                <span>Fiber</span>
                <span>kcal a gram of protein</span>
              </header>
              {rows(found.slice(0, SHOWN))}
              {found.length > SHOWN && (
                <details className="fold foods-rest" open={unfolded} onToggle={(e) => setUnfolded(e.currentTarget.open)}>
                  <summary>
                    <span className="tnum">The other {found.length - SHOWN}</span>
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

/** A food, its serving and its numbers. Opens for the rest: the micros, the note, the source and the id. */
function Row({ food: f }: { food: Food }) {
  const m = f.macros;
  const cost = caloriesPerProteinGram(m);
  const more = [
    ["Carbs", grams(m.carbs), "g"],
    ["Fat", grams(m.fat), "g"],
    ["Fiber", grams(m.fiber), "g"],
    ["Sugar", grams(m.sugar), "g"],
    ["Sodium", m.sodium === undefined ? undefined : kcal(m.sodium), "mg"],
  ] as const;

  return (
    <li>
      <details className="fold">
        <summary className="food-line tnum">
          <div>
            <p className="meal-name">
              {typeset(foodLabel(f))} <SourceBadge source={f.source} />
            </p>
            <p className="meal-sub">
              {f.brand && `${f.brand}, `}
              {/* "1 order" stays on one line. */}
              {typeset(f.per).replace(/^(\d+) /, "$1\u00a0")}
              <span className="food-cost">{cost !== null && `, ${grams(cost)} kcal a gram of protein`}</span>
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
          <span>
            <Num n={cost} />
          </span>
          <Caret className="fold-caret meal-caret" />
        </summary>
        <div className="meal-more">
          <p className="tnum">
            {more
              .filter(([, v]) => v !== undefined)
              .map(([name, v, unit]) => `${name} ${v}\u00a0${unit}`)
              .join(", ")}
            {more.some(([, v]) => v === undefined) &&
              `. No ${more
                .filter(([, v]) => v === undefined)
                .map(([name]) => name.toLowerCase())
                .join(" or ")} recorded`}
            .
          </p>
          {f.note && <p>{typeset(f.note)}</p>}
          <p>
            {sourceSentence(f.source)} Its id is <code>{f.id}</code>.
          </p>
        </div>
      </details>
    </li>
  );
}
