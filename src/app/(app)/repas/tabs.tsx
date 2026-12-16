import { SegmentedTabs } from "@/components/ui/segmented-tabs";

export function MealTabs({ active }: { active: "semaine" | "composer" | "recettes" | "batch" }) {
  return (
    <SegmentedTabs
      label="Repas"
      active={active}
      tabs={[
        { key: "semaine", label: "Semaine", href: "/repas" },
        { key: "composer", label: "Composer", href: "/repas/composer" },
        { key: "recettes", label: "Recettes", href: "/repas/recettes" },
        { key: "batch", label: "Batch", href: "/repas/batch" },
      ]}
    />
  );
}
