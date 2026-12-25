import type { ReactNode } from "react";

/** Le trajet : une piste de latérite, cinq arrêts dessinés, et l'élève à l'arrêt en cours. Purement décoratif, le texte dit tout. */
const AT = [[38, 118], [116, 72], [186, 122], [262, 70], [326, 116]] as const;
const ink = "var(--color-encre)", wall = "var(--color-craie)", lat = "var(--color-laterite-500)", dark = "var(--color-laterite-700)", ndop = "var(--color-ndop-700)", sun = "var(--color-soleil-400)", leaf = "var(--color-kola-500)";
const THINGS: ReactNode[] = [
  // la maison : murs clairs, toit de tôle, porte
  <><path d="M-20 0V-20H20V0Z" fill={wall} stroke={ink} strokeWidth="2" /><path d="M-26-19 0-36 26-19Z" fill={lat} stroke={ink} strokeWidth="2" strokeLinejoin="round" /><path d="M-6 0v-13h12V0Z" fill={ndop} /><rect x="10" y="-15" width="6" height="6" fill={sun} /></>,
  // le carrefour : poteau et deux flèches
  <><path d="M0 0v-40" stroke={ink} strokeWidth="3.500" strokeLinecap="round" /><path d="M-2-38h20l6 5.500-6 5.500H-2Z" fill={sun} stroke={ink} strokeWidth="2" strokeLinejoin="round" /><path d="M2-24h-18l-6 5 6 5H2Z" fill={wall} stroke={ink} strokeWidth="2" strokeLinejoin="round" /></>,
  // la boutique : auvent rayé et comptoir
  <><path d="M-22 0v-24h44V0Z" fill={wall} stroke={ink} strokeWidth="2" /><path d="M-26-22l4-13h44l4 13Z" fill={ndop} stroke={ink} strokeWidth="2" strokeLinejoin="round" /><path d="M-13-35-15-22M0-35v13M13-35l2 13" stroke={sun} strokeWidth="3.500" /><rect x="-15" y="-14" width="30" height="6" fill={lat} /></>,
  // le grand arbre : tronc large, trois masses de feuilles
  <><path d="M-7 0c3-8 2-14-1-21h16c-3 7-4 13-1 21Z" fill={dark} /><circle cx="-13" cy="-26" r="12" fill={leaf} /><circle cx="13" cy="-26" r="12" fill={leaf} /><circle cx="0" cy="-37" r="14" fill={leaf} /></>,
  // le portail de l'école : deux piliers, un fronton, une cloche
  <><path d="M-22 0v-32M22 0v-32" stroke={ink} strokeWidth="6" /><path d="M-27-30h54v-10h-54Z" fill={sun} stroke={ink} strokeWidth="2" /><path d="M-15 0v-20M-7 0v-20M7 0v-20M15 0v-20M-19-12h38" stroke={ndop} strokeWidth="2.500" /></>,
];
export function RoadScene({ active, count }: { active: number | null; count: number }) {
  return (
    <svg viewBox="0 0 364 150" className="w-full rounded-2xl bg-ndop-50" aria-hidden>
      <path d="M0 138C30 128 20 128 38 126S78 82 116 80 150 130 186 130 224 80 262 78 296 124 326 124 350 126 364 120" fill="none" stroke={dark} strokeWidth="17" strokeLinecap="round" />
      <path d="M0 138C30 128 20 128 38 126S78 82 116 80 150 130 186 130 224 80 262 78 296 124 326 124 350 126 364 120" fill="none" stroke="var(--color-laterite-300)" strokeWidth="13" strokeLinecap="round" />
      <path d="M0 138C30 128 20 128 38 126S78 82 116 80 150 130 186 130 224 80 262 78 296 124 326 124 350 126 364 120" fill="none" stroke={wall} strokeWidth="1.500" strokeDasharray="7 8" />
      {AT.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} opacity={i < count ? 1 : 0.25}>
          {THINGS[i]}
          {active === i ? <g><circle cy="9" r="9.500" fill={sun} stroke={ink} strokeWidth="2.500" /><text y="13" textAnchor="middle" fontSize="11" fontWeight="800" fill={ink}>{i + 1}</text></g> : null}
        </g>
      ))}
    </svg>
  );
}
