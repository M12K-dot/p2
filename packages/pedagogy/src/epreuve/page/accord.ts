/**
 * La même page lue à plusieurs tailles : un signe mal formé change de lecture
 * quand l'image change un peu, un signe net non. Les lectures votent ligne par
 * ligne, et une ligne sur laquelle elles ne s'accordent pas est à vérifier.
 */
import { commun, haut, larg } from "./image";
import type { Ligne, Mot } from "./lecteur";

const cle = (s: string) => s.replace(/\s+/g, "").replace(/[’‘]/g, "'").replace(/[—–−]/g, "-");
const mis = <T extends { x0: number; y0: number; x1: number; y1: number }>(b: T, k: number): T => ({ ...b, x0: b.x0 * k, y0: b.y0 * k, x1: b.x1 * k, y1: b.y1 * k });

/** Les mots lus sur une image, replacés sur la même image `k` fois plus grande. */
export const motsA = (mots: readonly Mot[], k: number): Mot[] => mots.map((m) => ({ ...mis(m, k), s: m.s.map((x) => mis(x, k)) }));

/** `lectures[0]` donne les lignes et leur place ; `k` : taille de chaque lecture par rapport à la première. */
export function accorder(lectures: readonly { lignes: readonly Ligne[]; k: number }[]): Ligne[] {
  const [base, ...autres] = lectures; if (!base) return [];
  return base.lignes.map((l) => {
    const voix = [l, ...autres.flatMap(({ lignes, k }) => {
      const m = lignes.map((x) => ({ x, z: mis(x.zone, 1 / k) })).filter(({ z }) => commun(z.y0, z.y1, l.zone.y0, l.zone.y1) > 0.5 && commun(z.x0, z.x1, l.zone.x0, l.zone.x1) > 0.5).sort((a, b) => Math.abs(larg(a.z) - larg(l.zone)) + Math.abs(haut(a.z) - haut(l.zone)) - Math.abs(larg(b.z) - larg(l.zone)) - Math.abs(haut(b.z) - haut(l.zone)))[0];
      return m ? [m.x] : [];
    })];
    const urnes = new Map<string, Ligne[]>(); for (const v of voix) urnes.set(cle(v.texte), [...(urnes.get(cle(v.texte)) ?? []), v]);
    const [elue] = [...urnes.values()].sort((a, b) => b.length - a.length || Math.max(...b.map((x) => x.sur)) - Math.max(...a.map((x) => x.sur)));
    return { ...elue![0]!, zone: l.zone, doute: elue!.length < voix.length || voix.length < lectures.length || elue!.every((x) => x.doute) };
  });
}
