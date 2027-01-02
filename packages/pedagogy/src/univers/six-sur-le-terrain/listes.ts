/** Les listes fermées de Six sur le Terrain. Leurs noms sont dans l'interface, dans le même ordre. Sans dépendance : le navigateur s'en sert aussi. */
import type { AnswerShape } from "../moteur";

/** Les six postes, et la façon de répondre de chacun ; null : n'importe laquelle, mais plus dure. */
export const POSTES = ["serveur", "libero", "passeur", "central", "receveur", "pointu"] as const;
export const FORMES: readonly (AnswerShape | null)[] = ["calculer", "ranger", "ordonner", "regler", "construire", null];
export const SERVEUR = 0, LIBERO = 1, PASSEUR = 2, CENTRAL = 3, RECEVEUR = 4, POINTU = 5;
/** La hauteur d'une passe : sa difficulté pour l'autre est son rang plus un, et ce qu'elle rapporte. */
export const HAUTEURS = ["haute", "tendue", "eclair"] as const, VAUT_PASSE = [2, 3, 5] as const;
/** Les cinq gestes d'une combinaison. */
export const GESTES = ["reception", "elan", "passe", "feinte", "frappe"] as const;
const SEUL = [1, 1, 0, 2, 3] as const;
/**
 * Ce que vaut une suite de gestes, pas à pas. L'ordre fait tout : la réception vaut plus en premier, la frappe
 * plus en dernier, la feinte plus au milieu ; l'élan ajoute un à tout ce qui suit, la passe double le geste d'après.
 */
export function etapes(l: readonly number[]): number[] {
  let elan = 0, double = false;
  return l.map((g, k) => { const n = (SEUL[g]! + (g === 0 && k === 0 ? 2 : 0) + (g === 3 && k === 1 ? 1 : 0) + (g === 4 && k === 2 ? 2 : 0) + elan) * (double ? 2 : 1); double = g === 2; if (g === 1) elan++; return n; });
}
export const valeur = (l: readonly number[]) => etapes(l).reduce((a, b) => a + b, 0);
/** Les trois services, et ce que chacun marque. Le flottant passe toujours, le coupé craint sa zone, le canon craint toute sa colonne. */
export const SERVICES = ["flottant", "coupe", "canon"] as const, VAUT_SERVICE = [1, 2, 4] as const;
export const ZONES = 6, COLONNES = 3;
/** Une garde posée en `g` arrête-t-elle ce service en `z` ? */
export const arrete = (service: number, z: number, g: number) => (service === 0 ? false : service === 1 ? z === g : z % COLONNES === g % COLONNES);
/** Souffle au plus d'un remplaçant, et ce que vaut sa balle selon ce qu'il lui reste. */
export const SOUFFLE = 3;
export const vautSouffle = (n: number) => Math.max(1, n);
/** Les quatre jeux d'attaque d'une rivalité. */
export const JEUX = ["ligne", "diagonale", "feinte", "lob"] as const;
/** Les trois étapes du championnat. */
export const ETAPES = ["ville", "region", "pays"] as const;
/** Places au filet dans la ronde : les trois de devant. La place 0 sert. */
export const AVANT = [1, 2, 3] as const;
export const auFilet = (p: number) => p >= 1 && p <= 3;

/** Les signes du guide, à la place des mots. Chacun se vérifie sur les seules réponses proposées. */
export const SIGNES = ["courte", "longue", "voyelle", "consonne", "chiffre", "sans-chiffre", "grand", "petit", "pair", "impair", "virgule", "entier", "un-mot", "plusieurs-mots"] as const;
export type Signe = (typeof SIGNES)[number];
const nombre = (x: string) => { const t = x.replace(/[\s\u00a0\u202f]/g, "").replace("−", "-").replace(",", "."); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
const milieu = (l: readonly number[]) => { const t = [...l].sort((a, b) => a - b), m = t.length / 2; return t.length % 2 ? t[Math.floor(m)]! : (t[m - 1]! + t[m]!) / 2; };
/** Les réponses que ce signe décrit. */
export function decrit(x: Signe, l: readonly string[]): boolean[] {
  const v = l.map((t) => t.trim()), n = v.map(nombre), tous = n.every((k) => k !== null), m = tous ? milieu(n as number[]) : 0, long = milieu(v.map((t) => t.length));
  switch (x) {
    case "courte": return v.map((t) => t.length < long); case "longue": return v.map((t) => t.length > long);
    case "voyelle": return v.map((t) => /^[aeiouyàâéèêëîïôûùœæ]/i.test(t)); case "consonne": return v.map((t) => /^[bcdfghj-np-tvwxzç]/i.test(t));
    case "chiffre": return v.map((t) => /\d/.test(t)); case "sans-chiffre": return v.map((t) => !/\d/.test(t));
    case "grand": return n.map((k) => tous && k! > m); case "petit": return n.map((k) => tous && k! < m);
    case "pair": return n.map((k) => tous && Number.isInteger(k) && k! % 2 === 0); case "impair": return n.map((k) => tous && Number.isInteger(k) && Math.abs(k! % 2) === 1);
    case "virgule": return n.map((k) => tous && !Number.isInteger(k)); case "entier": return n.map((k) => tous && Number.isInteger(k));
    case "un-mot": return v.map((t) => !/\s/.test(t)); case "plusieurs-mots": return v.map((t) => /\s/.test(t));
  }
}
/** Les signes qui séparent vraiment ces réponses : ni toutes, ni aucune. */
export const utiles = (l: readonly string[]): Signe[] => SIGNES.filter((x) => { const k = decrit(x, l).filter(Boolean).length; return k > 0 && k < l.length; });
/** Les réponses qui restent possibles après ces signes. */
export const restent = (l: readonly string[], signes: readonly Signe[]) => { const d = signes.map((x) => decrit(x, l)); return l.map((_, i) => d.every((v) => v[i])); };
