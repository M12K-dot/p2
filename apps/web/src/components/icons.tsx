import type { ReactNode } from "react";

/** Pictogrammes de P2, dessinés sur une grille de 24, trait de 2. Décoratifs : le libellé est toujours à côté. */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const PATHS = {
  aventure: <><path d="M5 20c0-4 6-3 6-7S5 9 5 6a2.500 2.500 0 0 1 2.500-2.500H11" strokeDasharray="0.1 3.600" /><path d="M15 21V4.500l5 2.800-5 2.800" /><circle cx="5" cy="20" r="1.300" fill="currentColor" /></>,
  jeux: <><rect x="2.500" y="7" width="19" height="10" rx="5" /><circle cx="7" cy="10.700" r="1.100" fill="currentColor" /><circle cx="7" cy="13.700" r="1.100" fill="currentColor" /><circle cx="12" cy="10.700" r="1.100" fill="currentColor" /><circle cx="12" cy="13.700" r="1.100" fill="currentColor" /><circle cx="17" cy="10.700" r="1.100" fill="currentColor" /><circle cx="17" cy="13.700" r="1.100" fill="currentColor" /></>,
  memo: <><rect x="8.500" y="6.500" width="12" height="14.500" rx="2.500" /><path d="M5.800 17.500 3.300 5.800A2 2 0 0 1 4.800 3.400L13 2.500" /><path d="m14.500 10.500 2.800 3.200-2.800 3.200-2.800-3.200Z" fill="currentColor" fillOpacity={0.250} /></>,
  recompenses: <><path d="M7 4h10v6a5 5 0 0 1-10 0Z" /><path d="M7 5.500H3.500c0 3.500 1.500 5 3.700 5.300M17 5.500h3.500c0 3.500-1.500 5-3.700 5.300M12 15v3.500M8 21h8M9.500 18.500h5" /></>,
  classement: <><path d="M3.500 21v-6.500H9V21M9 21V8h6v13M15 21v-9.500h5.500V21M2.500 21h19" /></>,
  classes: <><path d="M2.500 8.500 12 4l9.500 4.500L12 13Z" /><path d="M6.500 11v5c3 2.700 8 2.700 11 0v-5M21.500 8.500V15" /></>,
  famille: <><circle cx="8" cy="7.500" r="3" /><circle cx="17" cy="10" r="2.200" /><path d="M2.500 20c0-4 2.200-6.500 5.500-6.500s5.500 2.500 5.500 6.500M15 15.200c3.700-1.200 6.500.8 6.500 4.800" /></>,
  compte: <><circle cx="12" cy="8" r="4" /><path d="M4 21c.5-4.500 3.500-7 8-7s7.500 2.500 8 7" /></>,
  plus: <><circle cx="5" cy="12" r="1.600" fill="currentColor" /><circle cx="12" cy="12" r="1.600" fill="currentColor" /><circle cx="19" cy="12" r="1.600" fill="currentColor" /></>,
  langue: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5.500 5 12.500 0 18M12 3c-5 5.500-5 12.500 0 18" /></>,
  sortie: <><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9.500" /></>,
  flamme: <path d="M12 21.500c-4 0-6.500-2.700-6.500-6.300 0-4 3.300-5.700 4-10.200 2.500 1.300 3.500 3.500 3.500 5.500 1-.6 1.700-1.700 1.900-3 2.200 1.700 3.600 4.500 3.600 7.700 0 3.600-2.500 6.300-6.500 6.300Z" fill="currentColor" fillOpacity={0.220} />,
  etoile: <path d="m12 3 2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8Z" fill="currentColor" fillOpacity={0.220} />,
  juste: <path d="m4.500 12.500 5 5 10-11" strokeWidth={3} />,
  faux: <path d="m6 6 12 12M18 6 6 18" strokeWidth={3} />,
  ampoule: <><path d="M8.500 16.500C6.500 15 5.500 12.800 5.500 10.500a6.500 6.500 0 0 1 13 0c0 2.300-1 4.500-3 6Z" /><path d="M9 20h6M10.500 13v-2.500h3V13" /></>,
  fleche: <path d="M4 12h15M13 6l6 6-6 6" />,
  retour: <path d="M20 12H5M11 6l-6 6 6 6" />,
  retourner: <><path d="M4 9.500C5.500 6 8.500 4 12 4c4.500 0 8 3.500 8 8s-3.500 8-8 8c-3 0-5.700-1.700-7-4.200" /><path d="M4 4v5.500h5.500" /></>,
  // techniques de mémorisation
  phrase: <><path d="M3.500 5h17v11H12l-5 4.500V16H3.500Z" /><path d="M8 9.500h8M8 12.500h5" /></>,
  image: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 17 5-5.500 4 4 2.500-2.500L20 17.500" /><circle cx="15.500" cy="9.300" r="1.500" fill="currentColor" /></>,
  histoire: <><path d="M12 6.500C9.500 4.700 6.500 4.300 3 4.700v13.500c3.500-.4 6.500 0 9 1.800 2.500-1.800 5.500-2.200 9-1.800V4.700c-3.500-.4-6.500 0-9 1.800ZM12 6.500V20" /></>,
  geste: <path d="M8 12V5.500a1.500 1.500 0 0 1 3 0V11M11 10.500v-7a1.500 1.500 0 0 1 3 0V11M14 11V5.500a1.500 1.500 0 0 1 3 0V14c0 4.500-2 7.500-6 7.500-3 0-4.500-1.500-6-4.500l-1.700-3.300c-.7-1.500 1.200-2.600 2.200-1.300L8 15" />,
  rythme: <><ellipse cx="12" cy="6.500" rx="7.500" ry="3" /><path d="M4.500 6.500 6.500 20c3 1.500 8 1.500 11 0l2-13.500M7 9l4 11.500M17 9l-4 11.500" /></>,
  astuce: <path d="M13.500 2.500 5 13.500h6l-1 8 8.500-11.500h-6Z" fill="currentColor" fillOpacity={0.200} />,
  lien: <><path d="m10 14 4-4M8.500 10.500 5.300 13.700a3.500 3.500 0 0 0 5 5l3.200-3.200M15.500 13.500l3.200-3.200a3.500 3.500 0 0 0-5-5L10.500 8.500" /></>,
  contraste: <><circle cx="12" cy="12" r="8.500" /><path d="M12 3.500v17A8.500 8.500 0 0 0 12 3.500Z" fill="currentColor" /></>,
  test: <><path d="M12 21a9 9 0 1 1 9-9" /><path d="m8 11.500 3.500 3.500L21 5.500" /></>,
} satisfies Record<string, ReactNode>;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={className} {...S}>{PATHS[name]}</svg>;
}
