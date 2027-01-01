/**
 * Les règles que les joueurs écrivent. Un modèle, des valeurs bornées, un coût, et un contrôle
 * qui refuse ce qui est contraire, impossible à appliquer ou trop tardif.
 */
import { AFFRONTEMENTS, LOIS, VICTOIRES, type Affrontement, type Loi, type Victoire } from "./noms";
import type { Rng } from "../../../rng";
import type { Reglages } from "./reglages";

export type Valeurs = { /** Colonies, par place dans la liste. */ a?: number; b?: number; /** Nombre : plafond de don, seuil d'entrée. */ n?: number; epreuve?: Affrontement; victoire?: Victoire };
/** Ce qu'une loi en vigueur a de commun, en partie rapide comme en campagne. */
export type LoiLue = { code: Loi; v: Valeurs };
export type LoiActive = { code: Loi; v: Valeurs; par: number; /** Dernière manche ou dernier jour ; null : jusqu'à la fin. */ fin: number | null };
export type Contexte = {
  reglages: Pick<Reglages, "lois" | "ouverts">; actives: readonly LoiLue[]; colonies: number; /** Rues qui existent déjà. */ relie(a: number, b: number): boolean;
  /** Points que l'auteur peut dépenser. */ dispo: number; /** Meilleur total de la partie. */ sommet: number; /** Manches ou jours restants. */ reste: number; /** Le plus petit reste où écrire a un sens. */ tard: number; /** Remise de l'auteur. */ remise?: number;
};
export type RefusLoi = "loi-fermee" | "points-insuffisants" | "loi-trop-tard" | "loi-valeurs" | "loi-deja" | "loi-contraire" | "loi-impossible";
export const cout = (c: Pick<Contexte, "reglages" | "remise">, code: Loi) => Math.max(0, c.reglages.lois[code].cout - (c.remise ?? 0));
export const actives = <T extends LoiLue>(l: readonly T[], code: Loi) => l.filter((x) => x.code === code);
export const DON_MAX = 50, SEUIL_MAX = 150;
const place = (x: unknown, n: number): x is number => typeof x === "number" && Number.isInteger(x) && x >= 0 && x < n;

/** Ne garde que les valeurs du modèle, bornées ; null si l'une manque ou sort des limites. */
export function lire(code: Loi, raw: unknown, colonies: number): Valeurs | null {
  const v = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>, num = (min: number, max: number) => typeof v.n === "number" && Number.isInteger(v.n) && v.n >= min && v.n <= max;
  switch (code) {
    case "transfert": return num(5, DON_MAX) ? { n: v.n as number } : null;
    case "passage": return place(v.a, colonies) && place(v.b, colonies) && v.a !== v.b ? { a: Math.min(v.a, v.b), b: Math.max(v.a, v.b) } : null;
    case "mission": case "treve": return place(v.a, colonies) ? { a: v.a } : null;
    case "seuil": return place(v.a, colonies) && num(0, SEUIL_MAX) ? { a: v.a, n: v.n as number } : null;
    case "epreuves": return AFFRONTEMENTS.includes(v.epreuve as Affrontement) ? { epreuve: v.epreuve as Affrontement } : null;
    case "victoire": return VICTOIRES.includes(v.victoire as Victoire) ? { victoire: v.victoire as Victoire } : null;
    default: return {};
  }
}
/** Une règle peut-elle entrer en service ? `relire` : un administrateur doit d'abord la voir. */
export function controler(code: unknown, raw: unknown, c: Contexte): { ok: true; code: Loi; v: Valeurs; cout: number; relire: boolean } | { ok: false; refus: RefusLoi } {
  const non = (refus: RefusLoi) => ({ ok: false, refus }) as const;
  if (typeof code !== "string" || !LOIS.includes(code as Loi)) return non("loi-valeurs");
  const k = code as Loi, r = c.reglages.lois[k], v = lire(k, raw, c.colonies), same = actives(c.actives, k);
  if (!r.ouverte) return non("loi-fermee"); if (!v) return non("loi-valeurs"); if (c.dispo < cout(c, k)) return non("points-insuffisants"); if (c.reste < c.tard) return non("loi-trop-tard");
  if (same.length >= r.max || same.some((x) => JSON.stringify(x.v) === JSON.stringify(v))) return non("loi-deja");
  if (k === "passage" && c.relie(v.a!, v.b!)) return non("loi-deja");
  if (k === "epreuves" && c.reglages.ouverts.includes(v.epreuve!)) return non("loi-deja");
  // deux seuils pour une même porte, ou une trêve là où une autre règle appelle au combat
  if (k === "seuil" && same.some((x) => x.v.a === v.a)) return non("loi-contraire");
  if (k === "treve" && actives(c.actives, "prime").length) return non("loi-contraire");
  if (k === "prime" && actives(c.actives, "treve").length) return non("loi-contraire");
  // une porte que personne ne pourrait passer, ou plus aucune colonie libre d'accès
  if (k === "seuil" && (v.n! > c.sommet || new Set([...same.filter((x) => x.v.n! > 0).map((x) => x.v.a), v.a]).size >= c.colonies)) return non("loi-impossible");
  return { ok: true, code: k, v, cout: cout(c, k), relire: r.relire };
}

/** Une règle qu'un guerrier de l'arène peut écrire : au hasard, parmi celles que le contrôle accepte. */
export function proposer(c: Contexte, ici: number, r: Rng): { code: Loi; v: Valeurs } | undefined {
  for (const code of r.shuffle(LOIS)) {
    const v: Valeurs = { a: code === "passage" || code === "mission" ? ici : r.int(0, c.colonies - 1), b: r.int(0, c.colonies - 1), n: code === "transfert" ? 20 : 20 * r.int(1, 4), epreuve: r.pick(AFFRONTEMENTS), victoire: r.pick(VICTOIRES) }, x = controler(code, v, c);
    if (x.ok) return { code: x.code, v: x.v };
  }
  return undefined;
}
