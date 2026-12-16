import { notFound } from "next/navigation";
import { ShieldCheck } from "@/components/icons";
import { Card, PageTitle } from "@/components/ui/form";
import { formatDate } from "@/lib/dates";
import { isAdminEmail, listSignups } from "@/modules/admin/service";
import { getHouseholdContext, getSessionUser } from "@/server/context";

const ROLE_LABELS: Record<string, string> = { owner: "Propriétaire", parent: "Parent", caregiver: "Aidant" };

/**
 * Page Admin, en lecture seule : qui s'est inscrit. Réservée aux e-mails de ADMIN_EMAILS ;
 * pour toute autre personne, la page n'existe pas (404).
 */
export default async function AdminPage() {
  const user = await getSessionUser();
  if (!isAdminEmail(user?.email)) notFound();
  const ctx = await getHouseholdContext();
  const rows = await listSignups();

  const people = new Set(rows.map((row) => row.email)).size;
  const households = new Set(rows.map((row) => row.householdName).filter(Boolean)).size;

  return (
    <div className="flex w-full max-w-3xl flex-col gap-5">
      <PageTitle eyebrow="Réservé à l'administrateur" icon={<ShieldCheck size={24} aria-hidden />}>
        Admin
      </PageTitle>

      <Card title="En bref">
        <p className="text-sm text-ink">
          {people} {people > 1 ? "personnes inscrites" : "personne inscrite"} · {households}{" "}
          {households > 1 ? "foyers" : "foyer"}
        </p>
      </Card>

      <Card title="Inscrits (du plus récent au plus ancien)">
        <ul className="flex flex-col divide-y divide-line">
          {rows.map((row, index) => (
            <li key={`${row.email}-${row.householdName ?? ""}-${index}`} className="flex flex-col gap-0.5 py-3">
              <span className="font-semibold text-ink">{row.userName}</span>
              <span className="text-sm break-all text-ink-soft">{row.email}</span>
              <span className="text-meta text-ink-soft">
                Inscrit le {formatDate(row.signedUpAt, ctx.timezone)}
                {row.lastSeenAt ? ` · vu le ${formatDate(row.lastSeenAt, ctx.timezone)}` : ""}
              </span>
              <span className="text-meta text-ink-soft">
                {row.householdName
                  ? `${row.householdName} · ${ROLE_LABELS[row.role ?? ""] ?? row.role} · ${row.memberCount} ${
                      (row.memberCount ?? 0) > 1 ? "membres" : "membre"
                    }`
                  : "Pas encore de foyer"}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
