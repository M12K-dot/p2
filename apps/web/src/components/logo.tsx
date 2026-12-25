import { cn } from "@/lib/cn";

/**
 * Le signe : P2 écrit comme on l'écrit en maths, P au carré. Lettres tracées à la main
 * sur une grille de 68 × 64 ; aucune police à charger, lisible dès 16 px.
 */
export const LOGO_P = "M9 13h19.5a14.5 14.5 0 0 1 0 29H20v12H9ZM20 23v9h8a4.5 4.5 0 0 0 0-9Z";
export const LOGO_2 = "M46.5 16.5c0-3.5 2.3-5.5 5.2-5.5s5.3 1.9 5.3 5c0 4.5-6 6.5-10.3 12.5v.5H59";

/** `craie` : sur le tableau, P à la craie blanche et 2 à la craie jaune. Sinon encre bleue et stylo rouge. */
export function Logo({ craie = false, className }: { craie?: boolean; className?: string }) {
  return (
    <svg viewBox="8 7 53 48" role="img" aria-label="P2" className={cn("block w-auto", className ?? "h-8")}>
      <path d={LOGO_P} fill={craie ? "var(--color-craie-blanche)" : "var(--color-ndop-700)"} fillRule="evenodd" />
      <path d={LOGO_2} fill="none" stroke={craie ? "var(--color-craie-jaune)" : "var(--color-marge)"} strokeWidth="6" />
    </svg>
  );
}
