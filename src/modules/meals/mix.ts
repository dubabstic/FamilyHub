/**
 * Bouton « Mélanger » : propose un repas au hasard, avec des associations proches de la liste de départ
 * et en évitant ce qui a été mangé récemment. Aucun accès à la base : facile à tester.
 */
import { FOOD_GROUPS, type FoodGroup, GROUP_LIMITS, MEAL_IDEAS } from "./foods";

export type MixFood = { id: string; name: string; group: FoodGroup };

const normalize = (name: string) => name.trim().toLowerCase();
const pairKey = (a: string, b: string) => [normalize(a), normalize(b)].sort().join("|");

const KNOWN_PAIRS = new Set(
  MEAL_IDEAS.flatMap((idea) => idea.flatMap((a, i) => idea.slice(i + 1).map((b) => pairKey(a, b)))),
);
const KNOWN_FOODS = new Set(MEAL_IDEAS.flat().map(normalize));

const mixKey = (ids: readonly string[]) => [...ids].sort().join("|");

/** Toutes les façons de prendre de 0 à `max` aliments. */
function choices(foods: MixFood[], max: number): MixFood[][] {
  const singles = foods.map((f) => [f]);
  const pairs = max >= 2 ? foods.flatMap((a, i) => foods.slice(i + 1).map((b) => [a, b])) : [];
  return [[], ...singles, ...pairs];
}

export function suggestMix({
  foods,
  lockedIds = [],
  recentMeals = [],
  currentIds = [],
  random = Math.random,
}: {
  /** Aliments proposables (sans les masqués). */
  foods: MixFood[];
  /** Aliments que la personne veut garder. */
  lockedIds?: readonly string[];
  /** Repas des 2 dernières semaines (identifiants d'aliments). */
  recentMeals?: readonly (readonly string[])[];
  /** Mélange affiché : on en propose toujours un autre. */
  currentIds?: readonly string[];
  random?: () => number;
}): string[] | null {
  const locked = new Set(lockedIds);
  const recent = new Set([...recentMeals, currentIds].filter((m) => m.length > 0).map(mixKey));
  const timesEaten = new Map<string, number>();
  for (const id of recentMeals.flat()) timesEaten.set(id, (timesEaten.get(id) ?? 0) + 1);

  // Un aliment ajouté à la main n'a pas d'association connue : il n'est utilisé que si on le garde.
  const usable = foods.filter((f) => locked.has(f.id) || KNOWN_FOODS.has(normalize(f.name)));

  const candidates = (relaxed: boolean) => {
    const goesWith = (a: MixFood, b: MixFood) => {
      if (locked.has(a.id) && locked.has(b.id)) return true;
      const free = (f: MixFood) => locked.has(f.id) && (relaxed || !KNOWN_FOODS.has(normalize(f.name)));
      return free(a) || free(b) || KNOWN_PAIRS.has(pairKey(a.name, b.name));
    };
    let mixes: MixFood[][] = [[]];
    for (const group of FOOD_GROUPS) {
      const inGroup = usable.filter((f) => f.group === group);
      const keep = inGroup.filter((f) => locked.has(f.id));
      const options = choices(inGroup, GROUP_LIMITS[group]).filter((c) => keep.every((k) => c.includes(k)));
      mixes = mixes.flatMap((mix) =>
        options
          .filter((option) => {
            const all = [...mix, ...option];
            return option.every((food) => all.every((other) => other === food || goesWith(food, other)));
          })
          .map((option) => [...mix, ...option]),
      );
    }
    return mixes.filter(
      (mix) =>
        mix.some((f) => f.group === "vegetable") &&
        mix.some((f) => f.group === "starch" || f.group === "protein") &&
        !recent.has(mixKey(mix.map((f) => f.id))),
    );
  };

  let pool = candidates(false);
  if (pool.length === 0) pool = candidates(true);
  // Un repas de 3 aliments ou plus quand c'est possible.
  if (pool.some((mix) => mix.length >= 3)) pool = pool.filter((mix) => mix.length >= 3);
  if (pool.length === 0) return null;

  // Moins ses aliments ont été mangés récemment, plus un mélange a de chances de sortir.
  const weights = pool.map((mix) => {
    const eaten = mix.reduce((sum, f) => sum + (locked.has(f.id) ? 0 : (timesEaten.get(f.id) ?? 0)), 0);
    return 1 / (1 + eaten) ** 2;
  });
  let target = random() * weights.reduce((sum, w) => sum + w, 0);
  const index = weights.findIndex((w) => (target -= w) < 0);
  return pool[index === -1 ? pool.length - 1 : index]!.map((f) => f.id);
}
