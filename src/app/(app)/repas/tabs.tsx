import { SegmentedTabs } from "@/components/ui/segmented-tabs";

export function MealTabs({ active }: { active: "semaine" | "recettes" }) {
  return (
    <SegmentedTabs
      label="Repas"
      active={active}
      tabs={[
        { key: "semaine", label: "Cette semaine", href: "/repas" },
        { key: "recettes", label: "Recettes", href: "/repas/recettes" },
      ]}
    />
  );
}
