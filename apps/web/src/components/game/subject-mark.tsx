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
  // l'ampoule d'un montage : physique, chimie et technologie
  PCT: <><circle {...sun} cx="24" cy="18" r="10" /><path {...chalk} d="m20 18 2.500 3 3-5 2.500 4M20 28v5h8v-5M22 38h4M7 33h9M32 33h9" /></>,
};
/** Matière sans emblème : un cahier ouvert. */
const OTHER = <><path {...chalk} d="M24 13c-4-3-9-4-16-4v27c7 0 12 1 16 4 4-3 9-4 16-4V9c-7 0-12 1-16 4Z" /><path {...sun} d="M24 13v27" /></>;

export function SubjectMark({ code, className }: { code: string; className?: string }) {
  return (
    <span aria-hidden className={cn("tableau grid shrink-0 place-items-center rounded-md", className ?? "size-14")}>
      <svg viewBox="0 0 48 48" className="size-[72%]">{MARKS[code] ?? OTHER}</svg>
    </span>
  );
}
