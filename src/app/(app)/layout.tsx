import Link from "next/link";
import { signOutAction } from "@/server/auth/actions";
import { getHouseholdContext } from "@/server/context";

const NAV = [
  { href: "/agenda", label: "Agenda" },
  { href: "/repas", label: "Repas" },
  { href: "/courses", label: "Courses" },
  { href: "/taches", label: "Tâches" },
  { href: "/enfants", label: "Enfants" },
  { href: "/famille", label: "Famille" },
] as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getHouseholdContext();
  return (
    <div className="flex min-h-full flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-300 px-4 py-3">
        <div className="flex items-center gap-4">
          <span className="font-semibold">{ctx.householdName}</span>
          <nav className="flex gap-3 text-sm">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="underline">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <form action={signOutAction} className="flex items-center gap-3 text-sm">
          <span>{ctx.user.name}</span>
          <button type="submit" className="underline">
            Se déconnecter
          </button>
        </form>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">{children}</main>
    </div>
  );
}
