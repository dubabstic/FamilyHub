import { Field, TextArea } from "@/components/ui/form";

export function RecipeFields({
  defaults = {},
}: {
  defaults?: { name?: string; instructions?: string; prepMinutes?: string; servings?: string; isFavorite?: boolean };
}) {
  return (
    <>
      <Field label="Nom" name="name" required maxLength={120} defaultValue={defaults.name} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Temps (minutes)" name="prepMinutes" inputMode="numeric" defaultValue={defaults.prepMinutes} />
        <Field label="Portions" name="servings" inputMode="numeric" defaultValue={defaults.servings} />
      </div>
      <TextArea label="Préparation (facultatif)" name="instructions" rows={5} defaultValue={defaults.instructions} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isFavorite" defaultChecked={defaults.isFavorite} />
        Favori
      </label>
    </>
  );
}
