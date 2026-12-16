import { Lightbulb } from "@/components/icons";
import { BATCH_DISCLAIMER, BATCH_TIPS } from "@/modules/batch/tips";

/** Encadré de conseils, replié par défaut (fonctionne sans JavaScript). */
export function BatchTips({ open = false, only }: { open?: boolean; only?: number[] }) {
  const tips = only ? BATCH_TIPS.filter((_, i) => only.includes(i)) : BATCH_TIPS;
  return (
    <details
      open={open}
      data-tinted-card
      data-tone="meals"
      className="group rounded-2xl border border-line bg-meals-soft/60 v2:rounded-3xl [&_summary::-webkit-details-marker]:hidden"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold text-ink">
        <Lightbulb size={18} aria-hidden className="text-meals" /> Conseils batch cooking
        <span className="ml-auto text-meta font-medium text-ink-soft group-open:hidden">Voir</span>
      </summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        <ul className="flex flex-col gap-2">
          {tips.map((tip) => (
            <li key={tip.title} className="text-sm text-ink">
              <strong className="font-semibold">{tip.title}.</strong> {tip.text}
            </li>
          ))}
        </ul>
        <p className="text-meta text-ink-soft italic">{BATCH_DISCLAIMER}</p>
      </div>
    </details>
  );
}
