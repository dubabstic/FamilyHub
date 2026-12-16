import { Field, Select, TextArea, Toggle } from "@/components/ui/form";
import { MEAL_MOMENT_LABELS } from "@/modules/meals/labels";

const MOMENT_OPTIONS = (["meal", "snack"] as const).map((value) => ({ value, label: MEAL_MOMENT_LABELS[value] }));

export function RecipeFields({
  defaults = {},
}: {
  defaults?: {
    name?: string;
    instructions?: string;
    prepMinutes?: string;
    servings?: string;
    isFavorite?: boolean;
    forBaby?: boolean;
    moment?: "meal" | "snack";
    portionSize?: string;
    portionUnit?: string;
  };
}) {
  return (
    <>
      <Field label="Nom" name="name" required maxLength={120} defaultValue={defaults.name} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Temps (minutes)" name="prepMinutes" inputMode="numeric" defaultValue={defaults.prepMinutes} />
        <Field label="Portions" name="servings" inputMode="numeric" defaultValue={defaults.servings} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <Select label="Pour" name="moment" defaultValue={defaults.moment ?? "meal"} options={MOMENT_OPTIONS} />
        <Field label="1 portion" name="portionSize" inputMode="decimal" placeholder="150" defaultValue={defaults.portionSize} />
        <Field label="Unité" name="portionUnit" maxLength={20} placeholder="g, pot…" defaultValue={defaults.portionUnit} />
      </div>
      <TextArea label="Préparation (facultatif)" name="instructions" rows={5} defaultValue={defaults.instructions} />
      <Toggle name="forBaby" defaultChecked={defaults.forBaby} label="Recette bébé (proposée en premier pour le batch)" />
      <Toggle name="isFavorite" defaultChecked={defaults.isFavorite} label="Recette favorite" />
    </>
  );
}
