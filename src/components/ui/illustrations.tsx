/**
 * Illustrations « flat » douces, réservées aux moments clés (accueil, listes vides).
 * Dessinées en SVG avec les couleurs du thème : légères, nettes à toutes les tailles.
 */
export function HomeIllustration({ className = "h-28 w-40" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 112" className={className} aria-hidden>
      <ellipse cx="80" cy="104" rx="70" ry="8" className="fill-meals-soft" />
      <circle cx="132" cy="24" r="10" className="fill-meals-soft" />
      {/* arbres */}
      <rect x="22" y="70" width="4" height="30" rx="2" className="fill-meals" opacity="0.5" />
      <ellipse cx="24" cy="62" rx="14" ry="20" className="fill-health" opacity="0.35" />
      <rect x="134" y="76" width="4" height="24" rx="2" className="fill-meals" opacity="0.5" />
      <ellipse cx="136" cy="70" rx="11" ry="15" className="fill-health" opacity="0.5" />
      {/* maison */}
      <rect x="50" y="52" width="60" height="48" rx="6" className="fill-surface stroke-line" strokeWidth="2" />
      <path d="M42 56 L80 24 L118 56" className="fill-none stroke-accent" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="72" y="74" width="16" height="26" rx="4" className="fill-school" opacity="0.7" />
      <rect x="56" y="62" width="12" height="12" rx="3" className="fill-school-soft stroke-school" strokeWidth="1.5" />
      <rect x="92" y="62" width="12" height="12" rx="3" className="fill-school-soft stroke-school" strokeWidth="1.5" />
      {/* cœur */}
      <path
        d="M80 50 c-6 -5 -12 -9 -12 -14 a6 6 0 0 1 12 -2 a6 6 0 0 1 12 2 c0 5 -6 9 -12 14z"
        className="fill-accent"
      />
    </svg>
  );
}

export function StarIllustration({ className = "h-24 w-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 112 96" className={className} aria-hidden>
      <path d="M18 30 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2z" className="fill-kids" opacity="0.6" />
      <path d="M94 20 l1.5 4.5 l4.5 1.5 l-4.5 1.5 l-1.5 4.5 l-1.5 -4.5 l-4.5 -1.5 l4.5 -1.5z" className="fill-accent" opacity="0.7" />
      <path d="M90 70 l1.5 4.5 l4.5 1.5 l-4.5 1.5 l-1.5 4.5 l-1.5 -4.5 l-4.5 -1.5 l4.5 -1.5z" className="fill-school" opacity="0.6" />
      <path
        d="M56 12 l11 22 l24 3.5 l-17.5 17 l4 24 l-21.5 -11.3 l-21.5 11.3 l4 -24 l-17.5 -17 l24 -3.5z"
        className="fill-meals stroke-meals"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle cx="49" cy="46" r="2.5" className="fill-ink" />
      <circle cx="63" cy="46" r="2.5" className="fill-ink" />
      <path d="M50 54 q6 5 12 0" className="fill-none stroke-ink" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Logo : maison au cœur + nom. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden>
        <rect width="40" height="40" rx="12" className="fill-accent" />
        <path d="M10 20 L20 11 L30 20 V29 a2 2 0 0 1 -2 2 H12 a2 2 0 0 1 -2 -2z" className="fill-none stroke-on-accent" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M20 27 c-3 -2.5 -5.5 -4.3 -5.5 -6.6 a2.7 2.7 0 0 1 5.5 -1 a2.7 2.7 0 0 1 5.5 1 c0 2.3 -2.5 4.1 -5.5 6.6z" className="fill-on-accent" />
      </svg>
      {compact ? null : <span className="font-heading text-xl font-bold tracking-tight text-ink">FamilyHub</span>}
    </span>
  );
}
