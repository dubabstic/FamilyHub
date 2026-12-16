import { CookingPot, Fridge, Plus, RotateCcw, Snowflake, Trash2, Utensils } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { IconBadge } from "@/components/ui/event-card";
import { ButtonLink, Empty, PageTitle, SectionTitle } from "@/components/ui/form";
import { PressLink } from "@/components/ui/press";
import { ProgressBar } from "@/components/ui/progress";
import { formatShortDay, todayIn, utcToZoned } from "@/lib/dates";
import { formatQuantity } from "@/lib/format";
import { clearFinishedLotsAction, deleteLotAction, givePortionBackAction, moveLotAction } from "@/modules/batch/actions";
import { lotAge } from "@/modules/batch/portions";
import { listLots } from "@/modules/batch/service";
import { MEAL_MOMENT_LABELS } from "@/modules/meals/labels";
import type { MealSlot } from "@/modules/meals/schema";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";
import { MealTabs } from "../tabs";
import { ServeForm } from "./serve-form";
import { BatchTips } from "./tips";

type Lot = Awaited<ReturnType<typeof listLots>>[number];

/** Moment proposé quand on sert : goûter pour un lot goûter, sinon selon l'heure du foyer. */
function slotFor(moment: Lot["moment"], time: string): MealSlot {
  if (moment === "snack") return "snack";
  const hour = Number(time.slice(0, 2));
  return hour < 10 ? "breakfast" : hour < 15 ? "lunch" : "dinner";
}

const STORAGE = {
  fridge: { title: "Frigo", icon: Fridge, other: "freezer" as const, move: "Au congélateur", hint: "Plus de 2 jours au frigo" },
  freezer: { title: "Congélateur", icon: Snowflake, other: "fridge" as const, move: "Au frigo", hint: "Plus de 3 mois au congélateur" },
};

function ageText(days: number) {
  return days === 0 ? "fait aujourd'hui" : days === 1 ? "fait hier" : `fait il y a ${days} jours`;
}

export default async function BatchPage() {
  const ctx = await getHouseholdContext();
  const lots = await listLots(ctx);
  const canWrite = can(ctx.role, "content.write");
  const today = todayIn(ctx.timezone);
  const { time } = utcToZoned(new Date(), ctx.timezone);
  const active = lots.filter((l) => l.portionsLeft > 0);
  const finished = lots.filter((l) => l.portionsLeft === 0);
  const left = (moment: Lot["moment"]) => active.filter((l) => l.moment === moment).reduce((n, l) => n + l.portionsLeft, 0);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle
        eyebrow="Repas de la famille"
        icon={<Utensils size={24} aria-hidden />}
        aside={
          canWrite ? (
            <PressLink
              href="/repas/batch/nouveau"
              aria-label="Nouvelle session de batch cooking"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-on-accent shadow-accent hover:bg-accent-hover"
            >
              <Plus size={20} aria-hidden />
            </PressLink>
          ) : (
            <span aria-hidden className="h-10 w-10" />
          )
        }
      >
        Repas
      </PageTitle>
      <MealTabs active="batch" />

      {active.length > 0 ? (
        <p className="text-sm text-ink-soft">
          En stock : <strong className="text-ink">{left("meal")} repas</strong> et{" "}
          <strong className="text-ink">{left("snack")} goûter{left("snack") > 1 ? "s" : ""}</strong>.
        </p>
      ) : null}

      <BatchTips />

      {active.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card v2:rounded-3xl">
          <Empty>Aucune portion en stock. Prépare plusieurs repas ou goûters d&apos;un coup, puis sers-les un par un.</Empty>
          {canWrite ? (
            <ButtonLink href="/repas/batch/nouveau">
              <CookingPot size={18} aria-hidden /> Nouvelle session
            </ButtonLink>
          ) : null}
        </div>
      ) : (
        (["fridge", "freezer"] as const).map((storage) => {
          const here = active.filter((l) => l.storage === storage);
          if (here.length === 0) return null;
          const Icon = STORAGE[storage].icon;
          return (
            <section key={storage} className="flex flex-col gap-3">
              <SectionTitle eyebrowInV2>
                <span className="inline-flex items-center gap-1.5">
                  <Icon size={16} aria-hidden /> {STORAGE[storage].title}
                </span>
              </SectionTitle>
              <ul className="flex flex-col gap-3">
                {here.map((lot) => (
                  <LotCard key={lot.id} lot={lot} today={today} time={time} canWrite={canWrite} />
                ))}
              </ul>
            </section>
          );
        })
      )}

      {finished.length > 0 ? (
        <details className="group rounded-2xl border border-line bg-surface shadow-card v2:rounded-3xl [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold text-ink-soft">
            Terminés ({finished.length})
          </summary>
          <ul className="flex flex-col divide-y divide-line px-4">
            {finished.map((lot) => (
              <li key={lot.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate text-sm text-ink">
                  {lot.label} · {lot.portionsMade} {MEAL_MOMENT_LABELS[lot.moment].toLowerCase()}
                  {lot.portionsMade > 1 ? "s" : ""} du {formatShortDay(lot.preparedOn)}
                </span>
                {canWrite ? (
                  <ActionButton action={givePortionBackAction} id={lot.id} label="+1" icon={<RotateCcw size={14} aria-hidden />} />
                ) : null}
              </li>
            ))}
          </ul>
          {canWrite ? (
            <div className="flex border-t border-line px-4 py-2">
              <ActionButton
                action={clearFinishedLotsAction}
                id="tous"
                label="Vider les lots terminés"
                variant="danger"
                icon={<Trash2 size={14} aria-hidden />}
                className="self-start"
              />
            </div>
          ) : null}
        </details>
      ) : null}
    </div>
  );
}

function LotCard({ lot, today, time, canWrite }: { lot: Lot; today: string; time: string; canWrite: boolean }) {
  const { days, pastHint } = lotAge(lot.preparedOn, today, lot.storage);
  const storage = STORAGE[lot.storage];
  const who = lot.children.map((c) => c.name).join(", ");
  return (
    <li
      data-tinted-card
      data-tone="meals"
      className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card v2:rounded-3xl"
    >
      <div className="flex items-start gap-3">
        <IconBadge icon={CookingPot} tone="meals" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-h3 font-semibold break-words text-ink">{lot.label}</h3>
          <p className="text-meta text-ink-soft">
            <span className="font-semibold text-meals">{MEAL_MOMENT_LABELS[lot.moment]}</span>
            {who ? ` · ${who}` : ""}
            {lot.portionSize ? ` · ${formatQuantity(lot.portionSize, lot.portionUnit)} par portion` : ""}
          </p>
          <p className="flex flex-wrap items-center gap-1.5 text-meta text-ink-soft">
            {ageText(days)} ({formatShortDay(lot.preparedOn)})
            {pastHint ? (
              <span
                title="Simple repère d'organisation, pas une règle médicale."
                className="rounded-full bg-accent-soft px-2 py-0.5 text-badge font-semibold text-accent"
              >
                {storage.hint}
              </span>
            ) : null}
          </p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block text-h2 leading-none font-bold text-ink tabular-nums">
            {lot.portionsLeft}
            <span className="text-sm font-medium text-ink-faint">/{lot.portionsMade}</span>
          </span>
          <span className="text-badge text-ink-soft">portion{lot.portionsLeft > 1 ? "s" : ""}</span>
        </p>
      </div>
      <ProgressBar value={lot.portionsLeft / lot.portionsMade} tone="accent" />
      {lot.notes ? <p className="text-meta whitespace-pre-line text-ink-soft">{lot.notes}</p> : null}
      {canWrite ? (
        <>
          <ServeForm lotId={lot.id} today={today} defaultSlot={slotFor(lot.moment, time)} />
          <div className="flex flex-wrap items-center gap-1 border-t border-line pt-2">
            {lot.portionsLeft < lot.portionsMade ? (
              <ActionButton
                action={givePortionBackAction}
                id={lot.id}
                label="+1 portion"
                icon={<RotateCcw size={14} aria-hidden />}
              />
            ) : null}
            <ActionButton
              action={moveLotAction}
              id={`${lot.id}:${storage.other}`}
              label={storage.move}
              icon={lot.storage === "fridge" ? <Snowflake size={14} aria-hidden /> : <Fridge size={14} aria-hidden />}
            />
            <span className="ml-auto">
              <ActionButton
                action={deleteLotAction}
                id={lot.id}
                label={`Supprimer le lot ${lot.label}`}
                variant="danger"
                icon={<Trash2 size={16} aria-hidden />}
                iconOnly
              />
            </span>
          </div>
        </>
      ) : null}
    </li>
  );
}
