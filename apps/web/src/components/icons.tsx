import type { ReactNode } from "react";

/**
 * Pictogrammes de P2, dessinés sur une grille de 24, trait de 1,9 : des objets de la classe
 * (cartable, cahier, tableau, copie, médaille) et des signes de maths, jamais un symbole
 * passe-partout. Le plein marque la partie à regarder. Décoratifs : le libellé est toujours à côté.
 */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const plein = { fill: "currentColor", stroke: "none" } as const;
const PATHS = {
  // ── l'app ──
  /** cartable */
  accueil: <><path d="M9 6V4h6v2M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12.500H4Z" /><path d="M4 11.500c0 1.3.7 2 2 2h12c1.3 0 2-.7 2-2" /><path d="M8.5 12v3.800M15.5 12v3.8" strokeWidth={2.9} strokeLinecap="butt" /></>,
  /** dé */
  jeux: <><path d="M4.5 4.500h15v15h-15Z" /><g {...plein}><circle cx="8.7" cy="8.7" r="1.5" /><circle cx="15.3" cy="8.7" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="8.7" cy="15.3" r="1.5" /><circle cx="15.3" cy="15.3" r="1.5" /></g></>,
  /** porte entrouverte sur un autre monde */
  univers: <><path d="M4.500 21V3h15v18M2.500 21h19" /><path d="M9 21V6l8-2v17" /><circle {...plein} cx="11.400" cy="13" r="1.200" /></>,
  /** deux fiches de révision, une racine carrée dessus */
  memo: <><path d="M7.5 5V3.500H21V16h-1.5" /><path d="M3 8h13.500v12.500H3Z" /><path d="m5.5 14.8 1.3-.6 1.9 3.3 2.3-6.500h3" /></>,
  /** médaille de remise des prix */
  recompenses: <><path d="M8 3h8l-2.6 6.500h-2.800Z" /><path d="M8 3 5.5 6.500l3 3.700M16 3l2.5 3.5-3 3.7" /><circle cx="12" cy="15.3" r="5.7" /><path {...plein} d="m12 11.8 1.050 2.2 2.4.3-1.750 1.650.45 2.400L12 17.200l-2.150 1.150.45-2.4-1.750-1.650 2.4-.3Z" /></>,
  /** les trois marches */
  classement: <><path d="M2.5 20.500h19M3.5 20.500V13H9M9 20.500V7h6v13.500M15 16h5.500v4.5" /><path d="m11 11 1.3-1v5.5" /></>,
  /** tableau de la salle de classe */
  classes: <><path d="M2.5 4h19v12h-19ZM7 16l-1.5 4.500M17 16l1.5 4.500M9.5 18.500h5" /><path d="m6 12.5 3.5-4 3 2.500L17.5 7" /></>,
  famille: <><circle cx="8" cy="6.8" r="3" /><circle cx="17.3" cy="10.8" r="2.2" /><path d="M2.5 20.500V17a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v3.500M16 16h2.500a3 3 0 0 1 3 3v1.5" /></>,
  /** carte d'élève */
  compte: <><path d="M2.5 5h19v14.500h-19Z" /><circle {...plein} cx="8" cy="10.3" r="2.2" /><path d="M4.8 16.500a3.2 3.2 0 0 1 6.4 0M14 10h4.500M14 14h4.5" /></>,
  plus: <path d="M4 7h16M4 12h16M4 17h10" />,
  /** A et é : deux langues */
  langue: <><path d="m2.5 18 4.7-12h.6l4.7 12M4.3 14h6.4" /><path d="M14.8 14.500h6.400a3.2 3.2 0 1 0-.9 2.600M17.5 8.500l1.7-2.3" /></>,
  sortie: <path d="M12.5 3.500H4.500v17h8M9 12h11.500M16.5 8l4 4-4 4" />,

  // ── ce qu'on gagne ──
  /** calendrier coché : des jours de suite */
  serie: <><path d="M3.5 5h17v15.500h-17ZM3.5 9.500h17M8 2.800V6.500M16 2.800V6.5" /><path d="m8 14.8 2.8 2.8 5.2-5.4" strokeWidth={2.4} /></>,
  etoile: <path {...plein} d="m12 2.5 2.9 6.4 7 .8-5.2 4.7 1.4 6.9-6.1-3.5-6.1 3.5 1.4-6.900L2.1 9.700l7-.8Z" />,
  /** cahier de textes : ce qu'il y a à faire aujourd'hui */
  mission: <><path d="M5 3h14v18H5Z" /><path d="m8 8 1.2 1.200L11.5 7M8 13.500l1.2 1.2 2.3-2.200M14 8.300h2M14 13.800h2M8 18h8" /></>,
  trophee: <><path d="M7 3.500h10V10a5 5 0 0 1-10 0ZM7 5.500H3.500C3.5 9 5 10.5 7.3 11M17 5.500h3.500c0 3.5-1.5 5-3.8 5.500M12 15v3M7.5 20.500h9M9.5 18h5v2.500h-5Z" /></>,

  /** un combattant debout sur l'arène, l'éclair au-dessus */
  tournoi: <><path d="M2.500 17.500 6 14h12l3.500 3.500-3.500 3.500H6Z" /><path {...plein} d="M13.5 2 7.500 9.500h3.700L10 14.500 16.500 7h-3.900Z" /></>,

  // ── correction et actions ──
  juste: <path d="m3.5 13 5.5 6L20.5 5" strokeWidth={2.9} />,
  faux: <path d="m5.5 5.5 13 13M18.5 5.500l-13 13" strokeWidth={2.9} />,
  /** main levée : demander un indice */
  indice: <path d="M7.8 21v-3.800L4.7 12.800c-1-1.5 1.1-2.9 2.2-1.500L8.6 13.300V6a1.350 1.350 0 0 1 2.7 0v4.800M11.3 10.500V4.300a1.350 1.350 0 0 1 2.7 0v6.200M14 10.700V5.500a1.350 1.350 0 0 1 2.7 0v6M16.7 11.300V8.300a1.3 1.3 0 0 1 2.6 0v6.200c0 2.3-1.3 3.2-1.3 4.700V21" />,
  fleche: <path d="M4 12h15.500M13.5 6l6 6-6 6" />,
  retour: <path d="M20 12H4.500M10.5 6l-6 6 6 6" />,
  retourner: <path d="M4.5 9.500A8 8 0 1 1 4 13M4 4v5.500h5.5" />,
  jouer: <path {...plein} d="M7 4.500v15L19.5 12Z" />,
  cadenas: <><path {...plein} fillRule="evenodd" d="M4.5 10.500h15V21h-15ZM12 13.500a1.6 1.6 0 0 0-.8 3v2h1.600v-2a1.6 1.6 0 0 0-.8-3Z" /><path d="M8 10.500V7.300a4 4 0 0 1 8 0v3.2" /></>,

  // ── types d'exercice ──
  /** cahier d'exercices : la marge et les lignes */
  exercices: <><path d="M4.5 3h15v18h-15ZM9 3v18M12 8h4.500M12 12h4.500M12 16h3" /></>,
  /** situation-problème : aller de A à B par étapes */
  quetes: <><circle cx="5.5" cy="18.5" r="2" /><path {...plein} d="M18.5 2.500a3.5 3.5 0 0 1 3.5 3.500c0 2.5-3.5 6-3.5 6S15 8.5 15 6a3.5 3.5 0 0 1 3.5-3.500Z" /><path d="M7.5 18.500h7.500a2.7 2.7 0 0 0 0-5.400H9.500a2.7 2.7 0 0 1 0-5.400H12" /></>,
  /** point que l'on déplace sur une droite */
  manipuler: <><path d="M4 3v17h17M6.5 17.5 19 6" /><circle cx="12.7" cy="11.8" r="2.6" fill="currentColor" /></>,
  /** la méthode, marche après marche */
  etapes: <path d="M3 20.500h5.500V15H14V9.500h5.500V4M17 6.5 19.5 4 22 6.5" />,
  /** l'addition posée */
  calcul: <><path d="M4 9.500h5M6.5 7v5M13 5h6M13 11h6M4 15.500h16" /><path d="M13 20h6" strokeWidth={2.9} /></>,
  cartes: <><path d="M7.5 5V3.500H21V16h-1.5" /><path d="M3 8h13.500v12.500H3Z" /><path d="M8 12.300a1.9 1.9 0 1 1 2.6 1.800c-.6.250-.8.6-.8 1.2" /><circle {...plein} cx="9.8" cy="17.7" r="1.1" /></>,
  /** le sommet de la matière */
  epreuve: <><path d="m2.5 20.5 8-11 4 5.5 2-2.5 5 8Z" /><path {...plein} d="M10.5 2.5 17 5l-6.5 2.500Z" /><path d="M10.5 9.500v-7" /></>,

  // ── techniques de mémorisation ──
  phrase: <path d="M7 7.5 2.5 12 7 16.500M11.5 7.5 7 12l4.5 4.500M12.5 7.5 17 12l-4.5 4.500M17 7.500l4.5 4.5-4.5 4.5" strokeWidth={1.7} />,
  image: <><path d="M3 4.500h18v15H3Z" /><path d="M6.5 16h7V9Z" /><circle {...plein} cx="17" cy="9" r="1.6" /></>,
  histoire: <><path d="M12 6.500C9.5 4.7 6.5 4.3 3 4.700v13.500c3.5-.4 6.5 0 9 1.8 2.5-1.8 5.5-2.2 9-1.800V4.700c-3.5-.4-6.5 0-9 1.800ZM12 6.500V20" /></>,
  geste: <path d="M8.5 13V5a1.5 1.5 0 0 1 3 0v6M11.5 11a1.5 1.5 0 0 1 3 0v1M14.5 11.500a1.5 1.5 0 0 1 3 0v1M17.5 12.300a1.3 1.3 0 0 1 2.6 0v3.200c0 3.5-2 6-5.6 6-3 0-4.5-1.3-6-4l-2.3-4c-.8-1.5 1-2.5 2.1-1.200l1.2 1.4" />,
  /** tambour */
  rythme: <><ellipse cx="12" cy="6.5" rx="7.5" ry="2.8" /><path d="M4.5 6.5 7 20.500c3 1 7 1 10 0l2.5-14M8 9l3.5 12M16 9l-3.5 12" /></>,
  /** clé : l'astuce qui ouvre */
  astuce: <><circle cx="7.5" cy="16.5" r="4" /><path d="M10.4 13.6 20.5 3.500M16.5 7.500l3 3M13.5 10.500l2 2" /></>,
  lien: <path d="m10 14 4-4M8.5 10.5 5.3 13.700a3.5 3.5 0 0 0 5 5l3.2-3.200M15.5 13.500l3.2-3.200a3.5 3.5 0 0 0-5-5L10.5 8.5" />,
  /** différent de */
  contraste: <path d="M4.5 9h15M4.5 15h15M16 3.5 8 20.5" strokeWidth={2.3} />,
  /** copie corrigée */
  test: <><path d="M5 3h10.500L19 6.500V21H5ZM15 3v4h4" /><path d="m8.5 14 2.5 2.7 4.5-5.2" strokeWidth={2.3} /></>,
} satisfies Record<string, ReactNode>;
export type IconName = keyof typeof PATHS;
export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={className} {...S}>{PATHS[name]}</svg>;
}
