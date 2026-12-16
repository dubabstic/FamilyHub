import { Baby, ChevronRight, Plus } from "@/components/icons";
import Link from "next/link";
import { ActionForm } from "@/components/ui/action-form";
import { Avatar } from "@/components/ui/avatar";
import { ENTRY_STYLE } from "@/components/ui/category-style";
import { Card, Disclosure, Empty, Field, PageTitle, TextArea } from "@/components/ui/form";
import { HomeIllustration } from "@/components/ui/illustrations";
import { TONE_CLASSES } from "@/components/ui/tones";
import { cn } from "@/lib/cn";
import { formatAge, todayIn } from "@/lib/dates";
import { createChildAction } from "@/modules/children/actions";
import { CHILD_FIELD_LABELS } from "@/modules/children/labels";
import type { ChildEntryKind } from "@/modules/children/schema";
import { listChildren, listEntries } from "@/modules/children/service";
import { getHouseholdContext } from "@/server/context";
import { can } from "@/server/permissions";

const PILL_LABELS: Record<ChildEntryKind, string> = { key_info: "Infos clés", observation: "Suivi", note: "Notes" };

export default async function ChildrenPage({ searchParams }: PageProps<"/enfants">) {
  const ctx = await getHouseholdContext();
  const children = await listChildren(ctx);
  // Pour les pastilles : quels types d'informations existent pour chaque enfant.
  const entries = await Promise.all(children.map((kid) => listEntries(ctx, kid.id)));
  const today = new Date(`${todayIn(ctx.timezone)}T12:00:00`);
  const canWrite = can(ctx.role, "content.write");

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle eyebrow={`Foyer ${ctx.householdName}`} icon={<Baby size={24} aria-hidden />}>
        Mes enfants
      </PageTitle>
      {children.length === 0 ? (
        <Card>
          <Empty illustration={<HomeIllustration />}>Ajoutez votre premier enfant pour suivre ses infos importantes.</Empty>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {children.map((kid, index) => {
            const kinds = (Object.keys(PILL_LABELS) as ChildEntryKind[]).filter((k) =>
              entries[index]?.some((e) => e.kind === k),
            );
            return (
              <li key={kid.id}>
                <Link
                  href={`/enfants/${kid.id}`}
                  className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card hover:border-accent/40 v2:rounded-3xl v2:p-5"
                >
                  <Avatar id={kid.id} name={kid.firstName} size="lg" decorative className="v2:h-[72px] v2:w-[72px] v2:text-xl" />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-h2 font-semibold text-ink v2:font-heading v2:text-2xl v2:font-extrabold v2:tracking-tight">{kid.firstName}</span>
                    <span className="text-meta text-ink-soft">{formatAge(kid.birthDate, today)}</span>
                    {kinds.length > 0 ? (
                      <span className="flex flex-wrap gap-1.5 pt-0.5">
                        {kinds.map((k) => (
                          <span
                            key={k}
                            className={cn("rounded-full px-2 py-0.5 text-badge font-medium", TONE_CLASSES[ENTRY_STYLE[k].tone].badge)}
                          >
                            {PILL_LABELS[k]}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight size={18} className="shrink-0 text-ink-faint" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {canWrite ? (
        <Disclosure
          open={children.length === 0 || (await searchParams).ajouter === "1"}
          summary={
            <>
              <Plus size={18} aria-hidden /> Ajouter un enfant
            </>
          }
        >
          <ActionForm action={createChildAction} submitLabel="Ajouter" labels={CHILD_FIELD_LABELS} resetOnSuccess>
            <Field label="Prénom" name="firstName" required maxLength={60} />
            <Field label="Date de naissance" name="birthDate" type="date" required max={todayIn(ctx.timezone)} />
            <TextArea label="Notes générales (facultatif)" name="notes" maxLength={2000} />
          </ActionForm>
        </Disclosure>
      ) : null}
    </div>
  );
}
