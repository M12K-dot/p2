import type { ReactNode } from "react";

/**
 * Médailles dessinées à la main (SVG, aucune image à télécharger).
 * Badge : médaillon rond. Trophée : écu à pans. Non obtenu : gravé en creux, gris.
 * Les glyphes sont centrés sur une grille de 48.
 */
const STROKE = { fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const GLYPHS: Record<string, ReactNode> = {
  boussole: (<g {...STROKE}><circle cx="24" cy="24" r="10" /><path d="M24 15.5 27.2 24 24 32.5 20.8 24Z" fill="currentColor" fillOpacity={0.35} /><circle cx="24" cy="24" r="1.4" fill="currentColor" /></g>),
  pas: (<g fill="currentColor"><ellipse cx="19" cy="28" rx="4" ry="6" /><circle cx="17" cy="19.5" r="1.6" /><circle cx="20.6" cy="19" r="1.5" /><ellipse cx="29" cy="22" rx="4" ry="6" /><circle cx="27" cy="13.5" r="1.6" /><circle cx="30.6" cy="13" r="1.5" /></g>),
  funambule: (<g {...STROKE}><path d="M11 30h26" /><circle cx="24" cy="15" r="2.6" fill="currentColor" /><path d="M24 18v7m0 0-3 5m3-5 3 5M15 21l9 2 9-2" /></g>),
  baobab: (<g {...STROKE}><path d="M20 35c1-5 1-10 0-14h8c-1 4-1 9 0 14" /><path d="M20 21c-4 0-7-2-7-5s3-5 6-4c1-3 9-3 10 0 3-1 6 1 6 4s-3 5-7 5" /><path d="M16 35h16" /></g>),
  flamme: (<g {...STROKE}><path d="M24 35c-5 0-8-3.5-8-8 0-5 4-7 5-12 3 2 4 5 4 7 1-1 2-3 2-5 3 3 5 6 5 10 0 4.5-3 8-8 8Z" fill="currentColor" fillOpacity={0.25} /><path d="M24 35c-2 0-3.5-1.5-3.5-3.5 0-2.5 2-3.5 3.5-6 1.5 2.5 3.5 3.5 3.5 6S26 35 24 35Z" /></g>),
  etoile: (<g {...STROKE}><path d="m24 12 3.6 7.6 8.4 1-6.2 5.8 1.6 8.3L24 30.6l-7.4 4.1 1.6-8.3-6.2-5.8 8.4-1Z" fill="currentColor" fillOpacity={0.25} /></g>),
  damier: (<g fill="currentColor"><rect x="14" y="14" width="6.6" height="6.6" rx="1" /><rect x="27.4" y="14" width="6.6" height="6.6" rx="1" /><rect x="20.7" y="20.7" width="6.6" height="6.6" rx="1" /><rect x="14" y="27.4" width="6.6" height="6.6" rx="1" /><rect x="27.4" y="27.4" width="6.6" height="6.6" rx="1" /><rect x="13" y="13" width="22" height="22" rx="2" fill="none" stroke="currentColor" strokeWidth="2" /></g>),
  echelle: (<g {...STROKE}><path d="M18 35V13M30 35V13M18 30h12M18 24h12M18 18h12" /></g>),
  coupe: (<g {...STROKE}><path d="M17 13h14v6a7 7 0 0 1-14 0Z" fill="currentColor" fillOpacity={0.25} /><path d="M17 15h-4c0 4 2 6 5 6.5M31 15h4c0 4-2 6-5 6.5M24 26v5M19 35h10M21 31h6" /></g>),
  couronne: (<g {...STROKE}><path d="M13 31 15 17l6 6 3-9 3 9 6-6 2 14Z" fill="currentColor" fillOpacity={0.25} /><path d="M14 35h20" /></g>),
  bouclier: (<g {...STROKE}><path d="M24 12 34 16v7c0 6-4 10-10 13-6-3-10-7-10-13v-7Z" fill="currentColor" fillOpacity={0.2} /><path d="M19.5 27.5h9L24 19Z" /></g>),
  constellation: (<g {...STROKE}><path d="M13 32 20 20 29 25 35 13" strokeOpacity={0.55} /><path d="m13 28.6 1 2.3 2.4 1-2.4 1.1-1 2.4-1-2.4-2.4-1.1 2.4-1ZM20 15.500l1.3 3.1 3.2 1.4-3.2 1.300L20 24.500l-1.3-3.2-3.2-1.3 3.2-1.400ZM29 21.300l1 2.7 2.7 1-2.7 1-1 2.7-1-2.7-2.7-1 2.7-1ZM35 9.500l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="currentColor" strokeWidth="1" /></g>),
  coeur: (<g {...STROKE}><path d="M24 34.500C15 28.5 12.5 24 12.5 20a5.8 5.8 0 0 1 11.5-1.600A5.8 5.8 0 0 1 35.5 20c0 4-2.5 8.5-11.5 14.500Z" fill="currentColor" fillOpacity={0.25} /><path d="m18.5 23.5 4 4 7-7.5" /></g>),
  masque: (<g {...STROKE}><path d="M14 15c3.5-3.5 16.5-3.5 20 0 1 8-3 17-10 20.500C17 32 13 23 14 15Z" fill="currentColor" fillOpacity={0.22} /><path d="M18.5 21.500h3.500M26 21.500h3.500M24 21v6M20.5 30h7M19 12l-2-3M24 11V7.500M29 12l2-3" /></g>),
};

export function BadgeIcon({ iconKey, trophy, earned, size = 56, title }: { iconKey: string; trophy: boolean; earned: boolean; size?: number; title?: string }) {
  const glyph = GLYPHS[iconKey] ?? GLYPHS.etoile;
  const body = earned ? (trophy ? "var(--color-soleil-400)" : "var(--color-ndop-700)") : "var(--color-craie-2)";
  const rim = earned ? (trophy ? "var(--color-laterite-600)" : "var(--color-soleil-400)") : "var(--color-trait)";
  const ink = earned ? (trophy ? "var(--color-encre)" : "#fbf7ef") : "var(--color-encre-3)";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {trophy ? (
        <path d="M24 2.5 42.5 13v22L24 45.5 5.5 35V13Z" fill={body} stroke={rim} strokeWidth="3" strokeLinejoin="round" />
      ) : (
        <>
          <circle cx="24" cy="24" r="21.5" fill={body} stroke={rim} strokeWidth="3" />
          <circle cx="24" cy="24" r="17" fill="none" stroke={ink} strokeOpacity={0.18} strokeWidth="1.2" strokeDasharray="2 3" />
        </>
      )}
      <g style={{ color: ink }}>{glyph}</g>
    </svg>
  );
}
