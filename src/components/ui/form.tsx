/**
 * Composants d'interface minimaux et neutres (Phase 2).
 * Volontairement sans direction artistique : elle sera appliquée plus tard.
 */
import type { ComponentProps, ReactNode } from "react";

export function Field({
  label,
  name,
  errors,
  ...inputProps
}: { label: string; name: string; errors?: string[] } & ComponentProps<"input">) {
  const errorId = errors?.length ? `${name}-error` : undefined;
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        name={name}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={errorId}
        className="rounded border border-neutral-400 px-3 py-2 text-base"
        {...inputProps}
      />
      {errorId ? (
        <span id={errorId} className="text-red-700">
          {errors?.join(" ")}
        </span>
      ) : null}
    </label>
  );
}

export function Button({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="rounded border border-neutral-800 bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      className="rounded border border-neutral-400 px-3 py-1 text-sm disabled:opacity-50"
      {...props}
    >
      {children}
    </button>
  );
}

export function FormMessage({ state }: { state: { ok: boolean; message?: string } | null }) {
  if (!state || state.ok || !state.message) return null;
  return (
    <p role="alert" className="text-sm text-red-700">
      {state.message}
    </p>
  );
}

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded border border-neutral-300 p-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
