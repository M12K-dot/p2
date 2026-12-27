import type { ReactNode } from "react";

/**
 * Cachets : chaque badge est un coup de tampon, avec le jour où l'élève l'a gagné.
 * Badge : cachet rond à l'encre bleue. Trophée : cachet à pans, à l'encre rouge.
 * Pas encore gagné : la place du cachet, tracée au crayon. Dessins sur une grille de 48 :
 * ce que l'élève a fait (livre lu, faute puis juste, jours cochés), pas un symbole de victoire.
 */
const L = { fill: "none", stroke: "currentColor", strokeWidth: 3.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const F = { fill: "currentColor", stroke: "none" } as const;

const GLYPHS: Record<string, ReactNode> = {
  /** point de départ : l'origine du repère */
  boussole: <><path {...L} d="M12 6v32h32M7 11l5-5 5 5M39 33l5 5-5 5" /><circle {...F} cx="12" cy="38" r="6" /></>,
  /** première leçon : le livre ouvert */
  pas: <path {...L} d="M24 13C19 9 13 8 5 9v28c8-1 14 0 19 4 5-4 11-5 19-4V9c-8-1-14 0-19 4ZM24 13v28" />,
  /** sans indice : le crayon seul */
  funambule: <><path {...L} d="m8 40 3-12L32 7l9 9-21 21ZM26 13l9 9" /><path {...F} d="m8 40 2-8 6 6Z" /></>,
  /** persévérance : faux, puis juste */
  baobab: <><path {...L} d="M5 8l13 13M18 8 5 21" /><path {...L} strokeWidth={5} d="m20 31 8 9L44 17" /></>,
  /** série : les jours cochés */
  flamme: <><path {...L} d="M6 9h36v32H6ZM6 18h36M16 4v9M32 4v9" /><path {...L} d="m15 29 6 6 12-12" /></>,
  etoile: <path {...F} d="m24 4 6 13 14 1.7-10.5 9.600L36.3 42 24 35l-12.3 7 2.8-13.700L4 18.7 18 17Z" />,
  /** trois compétences : trois lignes cochées */
  competences: <path {...L} d="m5 10 4 4 7-8M5 24l4 4 7-8M5 38l4 4 7-8M24 11h19M24 25h19M24 39h19" />,
  /** parties gagnées : le dé */
  damier: <><path {...L} d="M7 7h34v34H7Z" /><g {...F}><circle cx="16" cy="16" r="3.6" /><circle cx="32" cy="16" r="3.6" /><circle cx="24" cy="24" r="3.6" /><circle cx="16" cy="32" r="3.6" /><circle cx="32" cy="32" r="3.6" /></g></>,
  /** niveau : les marches */
  echelle: <path {...L} d="M4 42h11V31h11V20h11V9M31 14l6-6 6 6" />,
  /** chapitre bouclé : le cahier rempli */
  coupe: <><path {...L} d="M9 4h30v40H9ZM17 4v40" /><path {...L} d="m22 25 5 6 8-11" /></>,
  /** maître : le compas */
  couronne: <><circle {...L} cx="24" cy="9" r="4" /><path {...L} d="M22.5 13 11 43M25.5 13 37 43M15 32q9 6 18 0" /></>,
  /** le Gardien du discriminant : Δ */
  bouclier: <path {...L} strokeWidth={5.5} d="M24 7 43 40H5Z" />,
  constellation: <><path {...F} d="m15 3 3.7 8 8.8 1-6.5 6 1.7 8.600L15 22.3 7.3 26.6 9 18 2.5 12l8.8-1Z" /><path {...F} d="m35 20 2.9 6.2 6.8.8-5 4.7 1.3 6.7-6-3.4-6 3.4 1.3-6.7-5-4.7 6.8-.8Z" /><circle {...F} cx="16" cy="38" r="3.5" /></>,
  coeur: <path {...L} d="M24 42C11 33 5 26 5 17.500A9.7 9.7 0 0 1 24 14a9.7 9.7 0 0 1 19 3.500C43 26 37 33 24 42Z" />,
  /** dernier debout : l'arène et l'éclair */
  arene: <><path {...L} d="M4 34 12 26H36L44 34 36 42H12Z" /><path {...F} d="M28 2 13 19h9l-4 11L35 12H25Z" /></>,
  /** le boss de la classe : le drapeau au sommet */
  masque: <><path {...L} d="M3 43 20 17l9 12 5-6 11 20Z" /><path {...F} d="M19 3 34 8.5 19 14Z" /><path {...L} d="M20 17V3" /></>,
};
/** Deux badges partagent l'étoile en base : le code tranche. */
const BY_CODE: Record<string, string> = { MAITRISE_3: "competences" };

/** Petite rotation stable, comme un tampon posé à la main. */
const tilt = (code: string) => ([...code].reduce((s, c) => s + c.charCodeAt(0), 0) % 9) - 4;

export function BadgeIcon({ code = "", iconKey, trophy, earned, date, size = 88, title }: { code?: string; iconKey: string; trophy: boolean; earned: boolean; /** Jour écrit dans le cachet, déjà mis en forme : « 19 déc. ». */ date?: string; size?: number; title?: string }) {
  const glyph = GLYPHS[BY_CODE[code] ?? iconKey] ?? GLYPHS.etoile;
  const count = /_(\d+)$/.exec(code)?.[1], number = count && count !== "1" ? count : null;
  const ink = earned ? (trophy ? "var(--color-laterite-600)" : "var(--color-ndop-600)") : "var(--color-encre-3)";
  const outline = trophy ? "M22 4h52l18 18v52L74 92H22L4 74V22Z" : "M48 4a44 44 0 1 1 0 88 44 44 0 0 1 0-88Z";
  const inner = trophy ? "M24.5 10h47L86 24.500v47L71.5 86h-47L10 71.500v-47Z" : "M48 10.500a37.5 37.5 0 1 1 0 75 37.5 37.5 0 0 1 0-75Z";
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title} className="shrink-0" style={{ color: ink }}>
      <g transform={earned ? `rotate(${tilt(code || iconKey)} 48 48)` : undefined}>
        <path d={outline} fill="none" stroke="currentColor" strokeWidth={earned ? 4 : 2} strokeDasharray={earned ? undefined : "5 5"} />
        {earned ? <path d={inner} fill="none" stroke="currentColor" strokeWidth="1.5" /> : null}
        <g transform={`translate(${number ? 16 : 28} ${date ? 19 : 27}) scale(${number ? 0.72 : 0.84})`} opacity={earned ? 1 : 0.75}>{glyph}</g>
        {number ? <text x="67.5" y={date ? 47 : 56} textAnchor="middle" fontSize={number.length > 1 ? 24 : 30} fontWeight="800" fill="currentColor" fillOpacity={earned ? 1 : 0.75} style={{ fontFamily: "var(--font-display)", fontStretch: "75%" }}>{number}</text> : null}
        {date ? (
          <>
            <path d="M0 63h96v19H0Z" fill="#fff" />
            <path d="M3 63h90M3 82h90" stroke="currentColor" strokeWidth="2.5" />
            <text x="48" y="77.5" textAnchor="middle" fontSize="14" fontWeight="700" fill="currentColor" style={{ fontFamily: "var(--font-display)", fontStretch: "86%" }}>{date}</text>
          </>
        ) : null}
      </g>
    </svg>
  );
}
