/**
 * Les jetons du lycée : une monnaie de jeu, tenue par le serveur. Rien ne l'achète, rien ne la rachète.
 * Chaque mouvement passe par `verser` et laisse une ligne au registre : on peut toujours refaire les comptes.
 */
import { sum } from "../moteur";

/** `null` : la caisse du lycée, qui avance et reprend. */
export type Mouvement = { r: number; de: number | null; a: number | null; n: number; x: string };
export type Caisse = { depart: number[]; soldes: number[]; registre: Mouvement[] };

export const ouvrir = (soldes: number[]): Caisse => ({ depart: [...soldes], soldes: [...soldes], registre: [] });
/** Verse au plus ce que le payeur possède. Rend ce qui a vraiment bougé. */
export function verser(c: Caisse, r: number, de: number | null, a: number | null, n: number, x: string): number {
  const want = Math.max(0, Math.round(n)), k = de === null ? want : Math.min(want, c.soldes[de]!);
  if (!k || de === a) return 0;
  if (de !== null) c.soldes[de]! -= k;
  if (a !== null) c.soldes[a]! += k;
  c.registre.push({ r, de, a, n: k, x });
  return k;
}
/** Vrai si les soldes se retrouvent en relisant le registre, sans jamais passer sous zéro. */
export function justes(c: Caisse): boolean {
  const now = [...c.depart];
  for (const m of c.registre) { if (m.de !== null) now[m.de]! -= m.n; if (m.a !== null) now[m.a]! += m.n; if (m.de !== null && now[m.de]! < 0) return false; }
  return now.every((x, i) => x === c.soldes[i]);
}
/** Les lignes d'un compte, les plus récentes d'abord. */
export const releve = (c: Caisse, i: number, n = 6) => c.registre.filter((m) => m.de === i || m.a === i).slice(-n).reverse().map((m) => ({ r: m.r, n: m.a === i ? m.n : -m.n, x: m.x }));
export const masse = (c: Caisse) => sum(c.soldes);
