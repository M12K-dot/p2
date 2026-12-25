import { cn } from "@/lib/cn";

/**
 * Le signe : la figure de (a + b)², deux carrés et deux rectangles. Le P est dans le
 * carré de a, et le carré de b porte le 2 : le signe seul se lit donc « P² ».
 * Tracé sur une grille de 64 avec a = 38 et b = 17 ; aucune police à charger.
 */
export const SIGNE = {
  /** carré de a, avec le P évidé */
  a: "M3 23h38v38H3ZM12 29.500h12.500a9 9 0 0 1 0 18H19.500V55H12ZM19.500 35.500v6h4.500a3 3 0 0 0 0-6Z",
  b: "M44 3h17v17H44Z",
  deux: "M48.700 9.200c0-2 1.500-3.300 3.700-3.300s3.700 1.200 3.700 3.100c0 2.800-4.100 4-7.100 7.900h7.400",
  ab: "M4.250 4.250h35.500v14.500H4.250ZM45.250 24.250h14.500v35.500h-14.500Z",
} as const;

/** `craie` : au tableau, craie blanche et craie jaune. `deux` : le signe est seul, il doit dire le nom. */
export function Signe({ craie = false, deux = false, className }: { craie?: boolean; deux?: boolean; className?: string }) {
  const encre = craie ? "var(--color-craie-blanche)" : "var(--color-ndop-700)";
  return (
    <svg viewBox="3 3 58 58" aria-hidden className={cn("block aspect-square shrink-0", className)}>
      <path d={SIGNE.a} fill={encre} fillRule="evenodd" />
      <path d={SIGNE.ab} fill="none" stroke={encre} strokeWidth="2.500" />
      <path d={SIGNE.b} fill={craie ? "var(--color-craie-jaune)" : "var(--color-marge)"} />
      {deux ? <path d={SIGNE.deux} fill="none" stroke={craie ? "var(--color-tableau)" : "#fff"} strokeWidth="2.700" /> : null}
    </svg>
  );
}

/** Le signe et le nom écrit à côté : « P2 » se lit toujours, même en petit. La taille suit celle du texte. */
export function Logo({ craie = false, className }: { craie?: boolean; className?: string }) {
  return (
    <span role="img" aria-label="P2" className={cn("inline-flex items-center gap-[0.28em] font-display leading-none font-extrabold", craie ? "text-craie-blanche" : "text-encre", className ?? "text-[1.7rem]")}>
      <Signe craie={craie} className="h-[1.12em]" />
      <span aria-hidden>P2</span>
    </span>
  );
}
