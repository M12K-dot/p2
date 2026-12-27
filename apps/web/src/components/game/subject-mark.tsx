import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Emblèmes des matières, dessinés sur une grille de 48 : craie blanche pour le tracé, craie jaune pour l'idée à retenir. */
const chalk = { fill: "none", stroke: "#fff", strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const sun = { ...chalk, stroke: "var(--color-soleil-400)" } as const;
const dot = { fill: "var(--color-soleil-400)" } as const;

const MARKS: Record<string, ReactNode> = {
  // une parabole et son sommet
  MATH: <><path {...chalk} d="M9 7v32h32" /><path {...sun} d="M14 12c4 25 16 25 21 0" /><circle {...dot} cx="24.500" cy="30.700" r="3" /></>,
  ADD_MATH: <><path {...chalk} d="M8 38 22 10l14 28" /><path {...sun} d="M36 8v12M30 14h12M14.500 26h15" /></>,
  // l'aire sous une courbe
  PURE_MATH: <><path fill="var(--color-soleil-400)" fillOpacity=".3" d="M16 38V24c5-9 11-9 18-3v17Z" /><path {...chalk} d="M7 38h35" /><path {...sun} d="M8 33c7-22 17-21 32-8" /><path {...chalk} d="M16 38V24M34 38V21" /></>,
  PURE_MATH_MECH: <><path {...chalk} d="M7 39h35L42 17Z" /><path {...sun} d="m17 21 11-7 5 8-11 7Z" /></>,
  PURE_MATH_STAT: <><path {...chalk} d="M7 40h35" /><path {...sun} d="M12 40V27M20 40V17M28 40V10M36 40V22" strokeWidth="5" strokeLinecap="butt" /></>,
  FURTHER_MATH: <><path {...chalk} d="M15 8H9v32h6M33 8h6v32h-6" /><g {...dot}><circle cx="19" cy="18" r="3" /><circle cx="29.500" cy="30" r="3" /></g><g fill="#fff"><circle cx="29.500" cy="18" r="2.200" /><circle cx="19" cy="30" r="2.200" /></g></>,
  // un pendule et sa course
  PHYSICS: <><path {...chalk} d="M12 8h24M24 8l11 22" /><path {...chalk} strokeDasharray=".1 5" d="M10 31c8 9 20 9 26 0" /><circle {...dot} cx="35.500" cy="31" r="5.500" /></>,
  CHEMISTRY: <><path fill="var(--color-soleil-400)" fillOpacity=".3" d="M15.500 28h17l5 10c.6 1.300-.3 2-1.500 2H12c-1.200 0-2.100-.7-1.500-2Z" /><path {...chalk} d="M18 7h12M20 7v13L10.500 37.500c-.8 1.500.2 3 1.700 3h23.600c1.500 0 2.500-1.500 1.700-3L28 20V7" /><path {...sun} d="M15.500 28h17" /><circle {...dot} cx="21" cy="34" r="2" /><circle {...dot} cx="28" cy="32.500" r="1.500" /></>,
  // une jeune plante et le soleil : les sciences du primaire
  SCIENCES: <><path {...chalk} d="M24 40V20M24 27c-9 0-13-5-13-12 8 0 13 4 13 12ZM24 23c0-7 4-11 11-11 0 7-4 11-11 11ZM10 40h28" /><circle {...dot} cx="39" cy="8.500" r="3.500" /></>,
  // une plume et sa ligne d'écriture
  LANGUE_FRANCAISE: <><path {...chalk} d="M38 8C24 9 15 18 13 32l-3 8M13 32c11 1 21-7 25-24M19 25l8-1" /><path {...sun} d="M18 40h22" /></>,
  // une frise du temps et ses dates
  HISTORY: <><path {...chalk} d="M6 28h36M37 23l5 5-5 5M12 23v10M21 23v10M30 23v10" /><path {...sun} d="M21 23V11h11l-3 4 3 4H21" /></>,
  // une rose des vents
  GEOGRAPHY: <><circle {...chalk} cx="24" cy="24" r="17" /><path fill="var(--color-soleil-400)" d="m24 11 4.500 13h-9Z" /><path {...chalk} d="M19.500 24h9L24 37Z" /></>,
  // la balance de la justice
  ECM: <><path {...chalk} d="M24 9v30M15 40h18M10 15h28" /><path {...sun} d="M4.500 27 10 15l5.500 12a5.500 5.500 0 0 1-11 0ZM32.500 27 38 15l5.500 12a5.500 5.500 0 0 1-11 0Z" /></>,
  // deux bulles qui se répondent
  ANGLAIS: <><path {...chalk} d="M7 9h24v16H17l-6 6v-6H7Z" /><path {...sun} d="M35 18h6v15h-4v6l-6-6H20v-3" /></>,
  // un écran et son curseur
  ICT: <><path {...chalk} d="M7 9h34v23H7ZM17 40h14M24 32v8" /><path fill="var(--color-soleil-400)" d="m19 14 11 7-5 1.500-2 5Z" /></>,
  // une palette de peintre
  EDUCATION_ARTISTIQUE: <><path {...chalk} d="M24 8C14 8 7 15 7 24s7 16 16 16c4 0 4-3 3-5-2-4 1-6 5-6h4c4 0 6-3 6-7 0-8-8-14-17-14Z" /><g {...dot}><circle cx="16" cy="21" r="2.600" /><circle cx="23" cy="15" r="2.600" /><circle cx="32" cy="18" r="2.600" /></g></>,
  // un sifflet d'arbitre
  EPS: <><path {...chalk} d="M42 15H18a11 11 0 1 0 11 12l1-4h12Z" /><circle {...sun} cx="18" cy="26" r="4.500" /><path {...sun} d="M20 10V5M27 10l2-4" /></>,
  // un tambour de cérémonie
  CULTURES_NATIONALES: <><path {...chalk} d="M10 14c0 10 5 12 5 26h18c0-14 5-16 5-26" /><ellipse {...sun} cx="24" cy="14" rx="14" ry="5" /><path {...chalk} d="m13 24 5 8 6-10 6 10 5-8" /></>,
  // l'ampoule d'un montage : physique, chimie et technologie
  PCT: <><circle {...sun} cx="24" cy="18" r="10" /><path {...chalk} d="m20 18 2.500 3 3-5 2.500 4M20 28v5h8v-5M22 38h4M7 33h9M32 33h9" /></>,
};
/** Class 6 reprend les emblèmes du CM2 : la langue de l'école, la deuxième langue, la citoyenneté. */
Object.assign(MARKS, { ENGLISH_LANGUAGE: MARKS.LANGUE_FRANCAISE, FRENCH: MARKS.ANGLAIS, CITIZENSHIP: MARKS.ECM, COMPUTER_SCIENCE: MARKS.ICT });
/** Secondaire : le vivant sous la loupe, la chouette du philosophe, un livre ouvert, un marché qui monte. */
const VIVANT = <><circle {...chalk} cx="21" cy="21" r="13" /><path {...chalk} d="m31 31 10 10" /><path {...sun} d="M21 28V17M21 22c-4 0-6-2-6-5 4 0 6 2 6 5ZM21 20c0-4 2-5 5-5 0 3-1 5-5 5Z" /></>;
const LIVRE = <><path {...chalk} d="M24 13c-4-3-9-4-16-4v27c7 0 12 1 16 4 4-3 9-4 16-4V9c-7 0-12 1-16 4Z" /><path {...sun} d="M13 17c2 0 4 .3 6 1M13 24c2 0 4 .3 6 1M29 18c2-.7 4-1 6-1M29 25c2-.7 4-1 6-1" /></>;
const MARCHE = <><path {...chalk} d="M8 8v32h33" /><path {...sun} d="m13 31 8-8 6 5 12-14M32 14h7v7" /></>;
Object.assign(MARKS, {
  SVTEEHB: VIVANT, BIOLOGY: VIVANT, HUMAN_BIOLOGY: VIVANT, LITTERATURE: LIVRE, LITERATURE_ENGLISH: LIVRE, ECONOMICS: MARCHE, COMMERCE: MARCHE, ACCOUNTING: MARCHE,
  PHILOSOPHY: <><path {...chalk} d="M12 11c4 3 20 3 24 0 2 6 2 12 0 18-2 7-7 11-12 11s-10-4-12-11c-2-6-2-12 0-18Z" /><g {...sun}><circle cx="18.500" cy="21" r="4.200" /><circle cx="29.500" cy="21" r="4.200" /></g><path {...chalk} d="m24 25-2 4h4Z" /></>,
});
/** Matière sans emblème : un cahier ouvert. */
const OTHER = <><path {...chalk} d="M24 13c-4-3-9-4-16-4v27c7 0 12 1 16 4 4-3 9-4 16-4V9c-7 0-12 1-16 4Z" /><path {...sun} d="M24 13v27" /></>;

export function SubjectMark({ code, className }: { code: string; className?: string }) {
  return (
    <span aria-hidden className={cn("tableau grid shrink-0 place-items-center rounded-md", className ?? "size-14")}>
      <svg viewBox="0 0 48 48" className="size-[72%]">{MARKS[code] ?? OTHER}</svg>
    </span>
  );
}
