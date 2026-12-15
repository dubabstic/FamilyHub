import type { ChildcareRunKind } from "./schema";

export const RUN_LABELS: Record<ChildcareRunKind, string> = { drop_off: "Déposer", pick_up: "Rechercher" };

/** « Alex va déposer Tom à la crèche ». */
export function runSentence(run: { kind: ChildcareRunKind; memberName: string; childName: string }): string {
  return `${run.memberName} va ${run.kind === "drop_off" ? "déposer" : "rechercher"} ${run.childName} à la crèche`;
}
