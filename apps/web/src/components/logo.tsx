/** Marque P2 : un Δ (discriminant) posé sur une parabole. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="var(--color-ndop-700)" />
      <path d="M7 12c4 18 22 18 26 0" fill="none" stroke="var(--color-soleil-400)" strokeWidth="3" strokeLinecap="round" />
      <path d="M20 9.5 27.5 23h-15Z" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="20" cy="30.5" r="2.2" fill="var(--color-laterite-500)" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-xl font-extrabold tracking-tight">P2<span className="text-laterite-500">.</span>maths</span>
    </span>
  );
}
