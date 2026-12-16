import { School } from "@/components/icons";
import { runSentence } from "@/modules/childcare/labels";
import type { ChildcareRunKind } from "@/modules/childcare/schema";
import { Avatar } from "./avatar";
import { IconBadge } from "./event-card";
import { PressLink } from "./press";

type Run = {
  childId: string;
  childName: string;
  day: string;
  kind: ChildcareRunKind;
  memberId: string;
  memberName: string;
};

/** Trajets de crèche d'un jour, en toutes lettres ; un appui ouvre le tableau de la semaine. */
export function ChildcareCard({ runs }: { runs: Run[] }) {
  const first = runs[0];
  if (!first) return null;
  return (
    <PressLink
      href={`/agenda/creche?du=${first.day}&enfant=${first.childId}`}
      className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-card transition-colors hover:border-accent/40"
    >
      <IconBadge icon={School} tone="school" />
      <ul className="flex min-w-0 flex-1 flex-col gap-2">
        {runs.map((run) => (
          <li key={`${run.childId}-${run.kind}`} className="flex items-center gap-3">
            <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{runSentence(run)}</span>
            <Avatar id={run.memberId} name={run.memberName} size="xs" decorative />
          </li>
        ))}
      </ul>
    </PressLink>
  );
}
