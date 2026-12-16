/**
 * Composants de base de FamilyHub (formulaires, boutons, cartes, titres).
 * Couleurs, rayons et ombres viennent uniquement des jetons de app/globals.css.
 */
import { ChevronDown } from "@/components/icons";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PressButton, PressLink } from "./press";

const labelText = "text-meta font-medium text-ink-soft v2:font-semibold v2:text-ink";
const controlClass =
  "min-h-11 w-full rounded-xl border border-line bg-muted px-3.5 py-2.5 text-base text-ink transition-colors focus:border-accent focus:bg-surface focus:outline-none aria-[invalid=true]:border-danger v2:min-h-12 v2:bg-surface v2:focus:ring-4 v2:focus:ring-accent/15";

export function Field({
  label,
  name,
  errors,
  className,
  ...inputProps
}: { label: string; name: string; errors?: string[] } & ComponentProps<"input">) {
  const errorId = errors?.length ? `${name}-error` : undefined;
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className={labelText}>{label}</span>
      <input
        name={name}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        className={controlClass}
        {...inputProps}
      />
      {errorId ? (
        <span id={errorId} className="text-meta text-danger">
          {errors?.join(" ")}
        </span>
      ) : null}
    </label>
  );
}

export function TextArea({ label, name, ...props }: { label: string; name: string } & ComponentProps<"textarea">) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={labelText}>{label}</span>
      <textarea name={name} rows={3} className={controlClass} {...props} />
    </label>
  );
}

export function Select({
  label,
  name,
  options,
  ...props
}: {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
} & ComponentProps<"select">) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className={labelText}>{label}</span>
      {/* Flèche dessinée par l'app : celle du navigateur est collée au bord. */}
      <span className="relative">
        <select name={name} className={cn(controlClass, "appearance-none truncate pr-10")} {...props}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-soft"
        />
      </span>
    </label>
  );
}

/** Cases à cocher présentées en pilules (enfants concernés, responsables…). */
export function CheckboxGroup({
  label,
  name,
  options,
  defaultValues = [],
}: {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  defaultValues?: readonly string[];
}) {
  if (options.length === 0) return null;
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className={cn(labelText, "mb-1.5")}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="cursor-pointer">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={defaultValues.includes(option.value)}
              className="peer sr-only"
            />
            <span className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3.5 text-meta font-medium text-ink-soft transition-colors peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:text-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Case « interrupteur » simple (ex. journée entière). */
export function Toggle({ label, ...props }: { label: string } & ComponentProps<"input">) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink">
      <input type="checkbox" className="h-5 w-5 rounded" {...props} />
      {label}
    </label>
  );
}

const buttonBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-50";
export const buttonStyles = {
  primary: cn(buttonBase, "bg-accent text-on-accent shadow-accent hover:bg-accent-hover"),
  soft: cn(buttonBase, "bg-accent-soft text-accent hover:bg-accent-soft/70"),
  outline: cn(buttonBase, "border border-line bg-surface text-ink hover:bg-muted"),
  ghost: "inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-meta font-medium text-ink-soft hover:bg-muted disabled:opacity-50",
  danger: "inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-meta font-medium text-danger hover:bg-accent-soft disabled:opacity-50",
} as const;

export function Button({ className, ...props }: ComponentProps<typeof PressButton>) {
  return <PressButton className={cn(buttonStyles.primary, className)} {...props} />;
}

export function SecondaryButton({ className, ...props }: ComponentProps<typeof PressButton>) {
  return <PressButton className={cn(buttonStyles.outline, className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: { variant?: keyof typeof buttonStyles } & ComponentProps<typeof PressLink>) {
  return <PressLink className={cn(buttonStyles[variant], className)} {...props} />;
}

export function FormMessage({ state }: { state: { ok: boolean; message?: string } | null }) {
  if (!state || state.ok || !state.message) return null;
  return (
    <p role="alert" className="rounded-xl bg-accent-soft px-3.5 py-2.5 text-meta font-medium text-danger">
      {state.message}
    </p>
  );
}

/** Carte blanche standard, avec titre de section facultatif. */
export function Card({
  title,
  aside,
  children,
  className,
}: {
  title?: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card v2:rounded-3xl v2:p-5", className)}>
      {title ? (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h2 font-semibold text-ink">{title}</h2>
          {aside}
        </div>
      ) : null}
      {children}
    </section>
  );
}

/** Titre de section posé sur le fond (hors carte). */
export function SectionTitle({
  children,
  aside,
  eyebrowInV2 = false,
}: {
  children: ReactNode;
  aside?: ReactNode;
  /** V2 : titre en micro-label (petites majuscules espacées), ex. rayons des courses. */
  eyebrowInV2?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2
        className={cn(
          "text-h2 font-semibold text-ink",
          eyebrowInV2 && "v2:px-1 v2:font-sans v2:text-eyebrow v2:font-bold v2:tracking-[0.08em] v2:text-ink-faint v2:uppercase",
        )}
      >
        {children}
      </h2>
      {aside}
    </div>
  );
}

export function PageTitle({
  children,
  aside,
  back,
  icon,
  eyebrow,
}: {
  children: ReactNode;
  aside?: ReactNode;
  back?: { href: string; label: string };
  icon?: ReactNode;
  /** V2 : micro-label au-dessus du titre (ex. « Aujourd'hui • mercredi »). */
  eyebrow?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      {back ? (
        <Link href={back.href} className="self-start text-meta font-medium text-ink-soft hover:text-ink">
          ← {back.label}
        </Link>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
        {eyebrow ? (
          <span className="hidden text-eyebrow font-bold tracking-[0.08em] text-ink-faint uppercase v2:block">{eyebrow}</span>
        ) : null}
        <h1 className="flex min-w-0 items-center gap-2.5 text-h1 font-bold text-ink">
          {/* V2 : le grand titre suffit, l'icône disparaît. */}
          {icon ? <span className="shrink-0 text-ink v2:hidden">{icon}</span> : null}
          <span className="min-w-0 break-words">{children}</span>
        </h1>
        </div>
        {aside}
      </div>
    </div>
  );
}

export function Empty({ children, illustration }: { children: ReactNode; illustration?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      {illustration}
      <p className="text-sm text-ink-soft">{children}</p>
    </div>
  );
}

/** Liste dans une carte, séparée par de fines lignes. */
export function RowList({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("flex flex-col divide-y divide-line", className)}>{children}</ul>;
}

/** Zone de suppression discrète en bas d'une carte d'édition. */
export function DangerRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line pt-4 text-meta text-ink-soft">
      <span>{label}</span>
      {children}
    </div>
  );
}

/**
 * Bloc repliable (formulaire d'ajout…) : fermé par défaut pour garder l'écran épuré.
 * Fonctionne sans JavaScript (élément <details>).
 */
export function Disclosure({
  summary,
  open = false,
  children,
  id,
}: {
  summary: ReactNode;
  open?: boolean;
  children: ReactNode;
  id?: string;
}) {
  return (
    <details
      id={id}
      open={open}
      className="group rounded-2xl border border-line bg-surface shadow-card [&_summary::-webkit-details-marker]:hidden"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-center gap-2 rounded-2xl px-4 text-sm font-semibold text-accent group-open:justify-start group-open:border-b group-open:border-line group-open:text-ink">
        {summary}
      </summary>
      <div className="p-4">{children}</div>
    </details>
  );
}
