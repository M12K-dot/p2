import type { CSSProperties } from "react";
import type { Look } from "@p2/pedagogy/client";
import { ECHARPES, E, lanterne } from "@p2/game/src/trois-epreuves/encre";
import { candidatSvg, maitreSvg, pangolinSvg, teteSvg, type Pose } from "@p2/game/src/trois-epreuves/personnages";
import { cn } from "@/lib/cn";

/** Dessins de l'univers, en SVG dans la page. Toutes les chaînes viennent de notre code, jamais d'un joueur. */
export function Art({ svg, className, style }: { svg: string; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={cn("block [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", className)} style={style} dangerouslySetInnerHTML={{ __html: svg }} />;
}
/** Modes joués par équipes de trois : l'écharpe dit l'équipe. */
export const TRIOS = new Set(["examen-ecrit", "foret-de-la-mort", "parchemins-sacres", "equipes-de-trois", "champ-des-pieges", "mission-d-infiltration", "mission-de-livraison", "voile-d-illusion"]);
/** La même couleur d'écharpe que dans la scène. */
export function echarpeDe(v: { mode: string; teams: number }, s: { i: number; team: number; me: boolean }): string {
  if (TRIOS.has(v.mode)) return ECHARPES[Math.floor(s.i / 3) % ECHARPES.length]!;
  if (v.teams) return s.team ? ECHARPES[1] : ECHARPES[0];
  return s.me ? E.kaki : ECHARPES[1 + (s.i % (ECHARPES.length - 1))]!;
}
export const Candidat = ({ look, pose = "debout", echarpe, className }: { look: Look; pose?: Pose; echarpe?: string; className?: string }) => <Art svg={candidatSvg(look, pose, echarpe)} className={className} />;
export const Tete = ({ look, echarpe, className }: { look: Look; echarpe?: string; className?: string }) => <Art svg={teteSvg(look, echarpe)} className={className} />;
export const Maitre = ({ i, className }: { i: 0 | 1 | 2; className?: string }) => <Art svg={maitreSvg(i)} className={className} />;
export const Ecaille = ({ pose, className }: { pose?: "assis" | "marche" | "roule"; className?: string }) => <Art svg={pangolinSvg(pose)} className={className} />;
export const Lanterne = ({ on, className }: { on: boolean; className?: string }) => <Art svg={lanterne(on)} className={cn(on ? "" : "opacity-55", className)} />;
export const Lanternes = ({ n, label, className, size = "w-6" }: { n: number; label: string; className?: string; size?: string }) => <span className={cn("flex", className)}><span className="sr-only">{label}</span>{[1, 2, 3].map((k) => <Lanterne key={k} on={n >= k} className={size} />)}</span>;
export const image = (name: string) => `/univers/trois-epreuves/${name}.webp`;
/** Un sceau par étape : le même cachet, un signe différent. */
const SIGNES: Record<string, string> = {
  "examen-ecrit": "M22 20H42M22 28H42M22 36H34", "voile-d-illusion": "M18 32C26 20 38 20 46 32C38 44 26 44 18 32ZM32 27A5 5 0 1 0 32.1 27", "test-de-strategie": "M18 44 28 24 36 38 42 28 48 44ZM28 24V16L36 19 28 22", "equipes-de-trois": "M22 40A5 5 0 1 0 22.1 40M42 40A5 5 0 1 0 42.1 40M32 22A5 5 0 1 0 32.1 22M26 40 30 30M38 40 34 30",
  "foret-de-la-mort": "M32 14 22 30H28L19 42H45L36 30H42ZM32 42V49", "parchemins-sacres": "M18 24H46V40H18ZM18 20V44M46 20V44M32 28A4 4 0 1 0 32.1 28", "champ-des-pieges": "M18 42 24 30 34 28 44 33 46 44ZM30 29 32 36 28 43", "mission-d-infiltration": "M24 24H40L43 44H21ZM28 24C28 14 36 14 36 24M32 30V38", "mission-de-livraison": "M26 18H38M28 18C28 26 20 28 20 36C20 44 26 47 32 47S44 44 44 36C44 28 36 26 36 18M24 34H40",
  eliminatoires: "M20 44 44 20M44 44 20 20M18 38 26 46M46 38 38 46", "tournoi-final": "M22 18H42V28C42 36 37 39 32 39S22 36 22 28ZM22 22H16C16 30 20 32 22 32M42 22H48C48 30 44 32 42 32M32 39V46M24 46H40", "la-grande-promotion": "M16 28 32 20 48 28 32 36ZM22 32V41C28 46 36 46 42 41V32M48 28V40",
};
export function Sceau({ mode, className }: { mode: string; className?: string }) {
  return <svg viewBox="0 0 64 64" className={className} aria-hidden><path d="M32 4C44 3 58 11 60 28C62 44 52 59 34 61C17 62 4 51 4 34C3 17 15 5 32 4Z" fill="#cf5526" /><path d="M32 9.500C43 9 54 16 55.500 29C57 43 48 54.500 33.500 55.500C19 56.500 9 47 9 33.500C8.500 20 18.500 10 32 9.500Z" fill="none" stroke="#f7eed6" strokeWidth="1.6" /><path d={SIGNES[mode] ?? ""} fill="none" stroke="#f7eed6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
