/**
 * La même page lue à plusieurs tailles : un signe mal formé change de lecture
 * quand l'image change un peu, un signe net non. Les lectures d'une ligne sont
 * alignées signe à signe et votent ; un signe sans large accord, ou une formule
 * mal formée, met la ligne à vérifier.
 */
import { commun, haut, larg } from "./image";
import type { Ligne, Mot } from "./lecteur";
import { malFormee, redresser } from "./forme";

const mis = <T extends { x0: number; y0: number; x1: number; y1: number }>(b: T, k: number): T => ({ ...b, x0: b.x0 * k, y0: b.y0 * k, x1: b.x1 * k, y1: b.y1 * k });
/** Un signe et sa flèche ne font qu'un. */
const signesDe = (s: string) => s.replace(/[’‘]/g, "'").replace(/[—–−]/g, "-").match(/.\u20d7?/gsu) ?? [];

/** Les mots lus sur une image, replacés sur la même image `k` fois plus grande. */
export const motsA = (mots: readonly Mot[], k: number): Mot[] => mots.map((m) => ({ ...mis(m, k), s: m.s.map((x) => mis(x, k)) }));

/** Aligne `b` sur `a` : pour chaque signe de `a`, ce que `b` met à sa place, et ce que `b` ajoute avant lui. */
function aligner(a: readonly string[], b: readonly string[]): { d: number; en: string[]; avant: string[] } {
  const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) D[i]![j] = !i ? j : !j ? i : Math.min(D[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1), D[i - 1]![j]! + 1, D[i]![j - 1]! + 1);
  const en = Array<string>(n).fill(""), avant = Array<string>(n + 1).fill("");
  for (let i = n, j = m; i || j; ) {
    if (i && j && D[i]![j] === D[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)) { en[--i] = b[--j]!; }
    else if (j && D[i]![j] === D[i]![j - 1]! + 1) avant[i] = b[--j]! + avant[i]!;
    else i--;
  }
  return { d: D[n]![m]!, en, avant };
}

function voter(textes: readonly string[]): { texte: string; accord: number } {
  const l = textes.map(signesDe); if (l.length < 2) return { texte: textes[0] ?? "", accord: 1 };
  // colonne vertébrale : la lecture la plus proche de toutes les autres
  const tous = l.map((a) => l.map((b) => aligner(a, b))), k = tous.map((r) => r.reduce((s, x) => s + x.d, 0)).reduce((m, s, i, t) => (s < t[m]! ? i : m), 0), a = l[k]!, r = tous[k]!;
  let texte = "", accord = 1;
  const elire = (v: string[], defaut: string) => {
    const u = new Map<string, number>(); for (const x of v) u.set(x, (u.get(x) ?? 0) + 1);
    const [g, n] = [...u].sort((p, q) => q[1] - p[1] || Number(q[0] === defaut) - Number(p[0] === defaut))[0]!;
    if (v.some((x) => x.trim() !== g.trim())) accord = Math.min(accord, v.filter((x) => x.trim() === g.trim()).length / v.length); void n;
    texte += g;
  };
  for (let i = 0; i <= a.length; i++) { elire(r.map((x) => x.avant[i]!), ""); if (i < a.length) elire(r.map((x) => x.en[i]!), a[i]!); }
  return { texte: texte.replace(/ {5,}/g, "    ").trim(), accord };
}

/** `lectures[0]` donne les lignes et leur place ; `k` : taille de chaque lecture par rapport à la première ; `flou` : une formule n'est sûre que si toutes la voient pareille. */
export function accorder(lectures: readonly { lignes: readonly Ligne[]; k: number }[], flou = false): Ligne[] {
  const [base, ...autres] = lectures; if (!base) return [];
  return base.lignes.map((l) => {
    const voix = [l, ...autres.flatMap(({ lignes, k }) => {
      const m = lignes.map((x) => ({ x, z: mis(x.zone, 1 / k) })).filter(({ z }) => commun(z.y0, z.y1, l.zone.y0, l.zone.y1) > 0.5 && commun(z.x0, z.x1, l.zone.x0, l.zone.x1) > 0.5).sort((a, b) => Math.abs(larg(a.z) - larg(l.zone)) + Math.abs(haut(a.z) - haut(l.zone)) - Math.abs(larg(b.z) - larg(l.zone)) - Math.abs(haut(b.z) - haut(l.zone)))[0];
      return m ? [m.x] : [];
    })];
    const { texte: brut, accord } = voter(voix.map((v) => v.texte)), texte = redresser(brut);
    return { ...l, texte, doute: voix.length < 0.7 * lectures.length || accord < (flou && /[=≤≥<>^_√∫∈\u20d7]|\p{L}\(/u.test(texte) ? 1 : SEUIL) || l.perdu || (l.rangee ? texte.split(" | ") : [texte]).some(malFormee) };
  });
}
/** Part des lectures qui doivent voir le même signe. */
const SEUIL = 0.7;
