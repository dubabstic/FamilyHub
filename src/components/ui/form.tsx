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

const controlClass = "rounded border border-neutral-400 px-3 py-2 text-base";

export function TextArea({ label, name, ...props }: { label: string; name: string } & ComponentProps<"textarea">) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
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
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <select name={name} className={controlClass} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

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
    <fieldset className="flex flex-col gap-1 text-sm">
      <legend className="mb-1 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {options.map((option) => (
          <label key={option.value} className="flex items-center gap-2">
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={defaultValues.includes(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{children}</h1>
      {aside}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-neutral-600">{children}</p>;
}
