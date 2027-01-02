import type { ReactNode } from "react";

/** Le trajet, tracé au tableau comme un plan : cinq arrêts, et l'élève à l'arrêt en cours. Le texte dit tout le reste. */
const AT = [[38, 112], [116, 66], [186, 116], [262, 64], [326, 112]] as const;
const line = { fill: "var(--color-tableau)", stroke: "var(--color-craie-blanche)", strokeWidth: 2.2, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const THINGS: ReactNode[] = [
  // la maison
  <><path {...line} d="M-18 0v-18h36V0ZM-23-17 0-34 23-17Z" /><path {...line} d="M-5 0v-12H5V0" /></>,
  // le carrefour : un poteau et deux flèches
  <path key="c" {...line} d="M0 0v-40M0-38h17l5 5-5 5H0ZM0-24h-17l-5 5 5 5H0Z" />,
  // la boutique : auvent et comptoir
  <><path {...line} d="M-20 0v-22h40V0ZM-24-21l5-13h38l5 13Z" /><path {...line} d="M-11-21l2-13M0-21v-13M11-21 9-34M-13-8h26" /></>,
  // l'arbre
  <><path {...line} d="M-3 0v-16M3 0v-16" /><path {...line} d="M-9-16a10 10 0 0 1-4-18 13 13 0 0 1 26 0 10 10 0 0 1-4 18Z" /></>,
  // le portail de l'école
  <><path {...line} d="M-20 0v-36h40V0M-20-28h40" /><path {...line} d="M-10 0v-20M0 0v-20M10 0v-20M-20-10h40" /></>,
];
export function RoadScene({ active, count }: { active: number | null; count: number }) {
  return (
    <svg viewBox="0 0 364 150" className="tableau w-full rounded-md" aria-hidden>
      <path d="M0 132C20 126 24 122 38 122S78 76 116 76 150 126 186 126 224 74 262 74 296 122 326 122 350 122 364 116" fill="none" stroke="var(--color-craie-jaune)" strokeWidth="2.600" strokeDasharray="9 7" strokeLinecap="round" />
      {AT.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`} opacity={i < count ? 1 : 0.35}>
          {THINGS[i]}
          {active === i ? <g><circle cy="12" r="10" fill="var(--color-craie-jaune)" /><text y="16" textAnchor="middle" fontSize="12" fontWeight="800" fill="var(--color-tableau)">{i + 1}</text></g> : null}
        </g>
      ))}
    </svg>
  );
}
