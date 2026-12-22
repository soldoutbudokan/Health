import type { FoodSource } from "@/lib/types";

const LABELS: Record<FoodSource, { text: string; title: string }> = {
  recipe: { text: "recipe", title: "From your Recipes repo" },
  packaged: { text: "label", title: "From a manufacturer's nutrition panel" },
  staple: { text: "standard", title: "Standard reference values for a common food" },
  usda: { text: "USDA", title: "USDA FoodData Central" },
  off: { text: "Open Food Facts", title: "Open Food Facts (crowd-sourced label data)" },
  claude: { text: "looked up", title: "Looked up by Claude from web sources" },
  custom: { text: "by hand", title: "Entered by hand rather than from a label or a recipe" },
};

/** Where a row's numbers came from, as a sentence: what a meal says when it's opened. */
export const sourceSentence = (source: FoodSource): string => `${LABELS[source].title}.`;

/**
 * Provenance is load-bearing in a nutrition tracker: a recipe estimate and a
 * label reading deserve different levels of trust, and the badge is how that
 * survives into the catalog. In the log it is the sentence above.
 */
export function SourceBadge({ source }: { source: FoodSource }) {
  const l = LABELS[source];
  return (
    <span title={l.title} className="src">
      {l.text}
    </span>
  );
}
