"use client";

import {
  Baby,
  CalendarDays,
  CheckCircle2,
  House,
  type AppIcon,
  Menu,
  Settings,
  ShoppingCart,
  Users,
  Utensils,
  X,
} from "@/components/icons";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/cn";
import { Pill, PillGroup, PillLink } from "./sliding-pill";

type NavItem = { href: string; label: string; icon: AppIcon };

const MAIN: NavItem[] = [
  { href: "/accueil", label: "Accueil", icon: House },
  { href: "/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/repas", label: "Repas", icon: Utensils },
  { href: "/courses", label: "Courses", icon: ShoppingCart },
];
const MORE: NavItem[] = [
  { href: "/taches", label: "Tâches", icon: CheckCircle2 },
  { href: "/enfants", label: "Enfants", icon: Baby },
  { href: "/famille", label: "Famille", icon: Users },
];
/** Paramètres : dans le menu « Plus » (mobile) et en bas du menu latéral (ordinateur). */
const SETTINGS: NavItem = { href: "/parametres", label: "Paramètres", icon: Settings };
const MORE_MENU: NavItem[] = [...MORE, SETTINGS];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Icône de la barre du bas, avec la pastille qui glisse derrière la rubrique active. */
function NavIcon({ value, icon: Icon }: { value: string; icon: AppIcon }) {
  return (
    <span className="relative isolate flex h-7 w-12 items-center justify-center">
      <Pill value={value} className="inset-0 rounded-full bg-accent-soft" />
      <Icon size={22} strokeWidth={1.9} className="group-data-active:stroke-[2.4]" aria-hidden />
    </span>
  );
}

/** Barre fixe en bas de l'écran (mobile) : 4 rubriques + « Plus » (Tâches, Enfants, Famille, Paramètres). */
export function BottomNav() {
  const pathname = usePathname();
  // Le panneau « Plus » est lié à la page où il a été ouvert : il se referme tout seul en changeant de page.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);
  const moreActive = MORE_MENU.some((item) => isActive(pathname, item.href));
  const activeItem = MAIN.find((item) => isActive(pathname, item.href))?.href ?? (moreActive ? "plus" : "");

  return (
    <div className="lg:hidden">
      {open ? (
        <>
          <button
            type="button"
            aria-label="Fermer le menu"
            className="fixed inset-0 z-30 bg-plum/30"
            onClick={() => setOpen(false)}
          />
          <div
            id="menu-plus"
            className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex flex-col gap-1 rounded-2xl border border-line bg-surface p-2 shadow-card"
          >
            {MORE_MENU.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-semibold",
                  isActive(pathname, item.href) ? "bg-accent-soft text-accent" : "text-ink hover:bg-muted",
                )}
              >
                <item.icon size={20} aria-hidden />
                {item.label}
              </Link>
            ))}
          </div>
        </>
      ) : null}
      {/* layoutRoot : barre fixe, la pastille ne doit pas tenir compte du défilement de la page. */}
      <motion.nav
        layoutRoot
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] v2:bg-surface/90 v2:backdrop-blur-md"
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
          <PillGroup id="barre-du-bas" active={activeItem}>
            {MAIN.map((item) => (
              <li key={item.href}>
                <PillLink
                  value={item.href}
                  href={item.href}
                  className="flex h-full flex-col items-center justify-center gap-1 text-badge font-medium text-ink-faint transition-colors not-data-active:hover:text-ink-soft data-active:text-accent v2:data-active:font-bold"
                >
                  <NavIcon value={item.href} icon={item.icon} />
                  {item.label}
                </PillLink>
              </li>
            ))}
            <li>
              <button
                type="button"
                aria-expanded={open}
                aria-controls="menu-plus"
                onClick={() => setOpen(!open)}
                className={cn(
                  "flex h-full w-full flex-col items-center justify-center gap-1 text-badge font-medium",
                  open || moreActive ? "text-accent" : "text-ink-faint hover:text-ink-soft",
                )}
              >
                <NavIcon value="plus" icon={open ? X : Menu} />
                Plus
              </button>
            </li>
          </PillGroup>
        </ul>
      </motion.nav>
    </div>
  );
}

/** Menu latéral fixe (ordinateur, à partir de 1024 px). */
export function SidebarNav({ header }: { header: ReactNode }) {
  const pathname = usePathname();
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface lg:flex v2:bg-surface/90 v2:backdrop-blur-md">
      <div className="flex flex-col gap-5 p-5">{header}</div>
      <nav aria-label="Navigation principale" className="flex flex-1 flex-col gap-1 px-3">
        {[...MAIN, ...MORE].map((item) => (
          <SidebarLink key={item.href} item={item} pathname={pathname} />
        ))}
      </nav>
      <div className="border-t border-line p-4">
        <SidebarLink item={SETTINGS} pathname={pathname} />
      </div>
    </aside>
  );
}

function SidebarLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const active = isActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
        active ? "bg-accent-soft text-accent v2:bg-plum v2:text-on-accent" : "text-ink-soft hover:bg-muted hover:text-ink",
      )}
    >
      <item.icon size={20} strokeWidth={active ? 2.4 : 1.9} aria-hidden />
      {item.label}
    </Link>
  );
}
