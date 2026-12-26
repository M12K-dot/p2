/**
 * Une page abîmée se lit mieux nettoyée tantôt fort, tantôt peu. On la lit donc de
 * plusieurs façons et on garde, ligne par ligne, la lecture la plus vraisemblable :
 * celle dont les signes se suivent comme dans de vrais sujets et qui ressemble le
 * plus aux autres. Rien n'est inventé, une ligne gardée a toujours été lue.
 */
import type { Ligne } from "./lecteur";

/** Nettoyages essayés après la lecture normale : dureté du seuil d'encre et taille de la page. */
export const NETTOYAGES: readonly { durete?: number; k: number }[] = [{ durete: 0.32, k: 1 }, { durete: 0.52, k: 1 }, { k: 1.2 }];
/** Suites de quatre signes au plus et le nombre de fois où elles ont été vues ; les suites vues une seule fois n'y sont pas. */
export type Suites = { n: number; vues: Record<string, number> };

const propre = (l: string) => l.replace(/[\u2019\u2018]/g, "'").replace(/[\u2014\u2013\u2212]/g, "-").replace(/\|/g, " ").replace(/\s+/g, " ").trim();

/** Vraisemblance moyenne d'un signe de la ligne (logarithme : plus c'est proche de zéro, mieux c'est). */
export function vraisemblance({ n, vues }: Suites): (ligne: string) => number {
  const T = new Map(Object.entries(vues)), somme = new Map<string, number>(), sortes = new Map<string, number>();
  for (const [s, v] of T) { const h = s.slice(0, -1); somme.set(h, (somme.get(h) ?? 0) + v); sortes.set(h, (sortes.get(h) ?? 0) + 1); }
  return (ligne) => {
    const s = "\u0002".repeat(n - 1) + propre(ligne) + "\u0003"; let t = 0;
    for (let i = n - 1; i < s.length; i++) {
      let p = 1 / 400;
      for (let j = 0; j < n; j++) { const h = s.slice(i - j, i), q = somme.get(h); if (!q) break; const u = sortes.get(h)!; p = ((T.get(h + s[i]!) ?? 0) + u * p) / (q + u); }
      t += Math.log(p);
    }
    return t / (s.length - n + 1);
  };
}

/** Nombre de signes à changer pour passer de `a` à `b`. */
export function ecart(a: string, b: string): number {
  let l = Uint16Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const m = new Uint16Array(b.length + 1); m[0] = i; for (let j = 1; j <= b.length; j++) m[j] = Math.min(l[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1), l[j]! + 1, m[j - 1]! + 1); l = m; }
  return l[b.length]!;
}
const ressemble = (a: string, b: string) => 1 - ecart(a, b) / Math.max(1, a.length, b.length);

/** Poids de l'accord entre lectures, et avance laissée à la lecture normale. */
const ACCORD = 3, AVANCE = 0.05;

/** `lectures[0]` est la lecture normale : elle donne les lignes et leur place, les autres proposent leur texte. */
export function choisir(lectures: readonly { lignes: readonly Ligne[]; k: number }[], score: (l: string) => number): Ligne[] {
  const [base, ...autres] = lectures; if (!base) return [];
  const H = Math.max(1, ...base.lignes.map((l) => l.zone.y1));
  return base.lignes.map((l) => {
    if (l.texte.trim().length <= 5) return l;
    const voix = [l, ...autres.flatMap(({ lignes, k }) => {
      const y = (l.zone.y0 + l.zone.y1) / 2;
      // la ligne à la même hauteur qui ressemble le plus ; une page redressée autrement peut glisser un peu
      const m = lignes.filter((x) => Math.abs((x.zone.y0 + x.zone.y1) / 2 / k - y) < Math.max(0.03 * H, 2 * (l.zone.y1 - l.zone.y0)) && Math.abs(x.texte.length - l.texte.length) < 0.25 * l.texte.length + 4).map((x) => ({ x, r: ressemble(l.texte, x.texte) })).sort((a, b) => b.r - a.r)[0];
      return m && m.r > 0.5 ? [m.x] : [];
    })];
    if (voix.length < 2) return l;
    const t = voix.map((v) => v.texte.replace(/\s/g, ""));
    const notes = voix.map((v, i) => score(v.texte) - (ACCORD * t.reduce((s, x) => s + ecart(t[i]!, x), 0)) / t.length / Math.max(1, t[i]!.length) + (i ? 0 : AVANCE));
    const v = voix[notes.indexOf(Math.max(...notes))]!;
    return v === l ? l : { ...l, texte: v.texte, doute: v.doute };
  });
}
