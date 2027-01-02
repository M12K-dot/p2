/**
 * Les adversaires du lycée : neuf tempéraments, trois niveaux, aucun service extérieur.
 *
 * Un adversaire décide avec ce que verrait un élève assis à sa place (`Vue`), son tempérament, et ce
 * qu'il « sait » de ses leçons. Ce savoir est tiré d'avance selon son adresse, comme pour une personne
 * qui a plus ou moins révisé. Il n'a jamais accès aux secrets des autres.
 */
import { arenaSeed } from "../../tournament";
import { Rng } from "../../rng";
import { clamp, type Setup } from "../moteur";

export const TEMPERAMENTS = ["bluffeur", "calculateur", "prudent", "agressif", "stratege", "negociateur", "opportuniste", "analyste", "imprevisible"] as const;
export type Temperament = (typeof TEMPERAMENTS)[number];
/** audace : mises et risques ; bluff : dire faux ; mefiance : douter ; loyaute : tenir parole ; hasard : sortir de ses habitudes. */
export type Trait = { audace: number; bluff: number; mefiance: number; loyaute: number; hasard: number };
export const TRAITS: Readonly<Record<Temperament, Trait>> = {
  bluffeur: { audace: 0.6, bluff: 0.75, mefiance: 0.4, loyaute: 0.45, hasard: 0.1 },
  calculateur: { audace: 0.45, bluff: 0.25, mefiance: 0.55, loyaute: 0.6, hasard: 0.02 },
  prudent: { audace: 0.15, bluff: 0.1, mefiance: 0.6, loyaute: 0.85, hasard: 0.05 },
  agressif: { audace: 0.95, bluff: 0.5, mefiance: 0.3, loyaute: 0.4, hasard: 0.1 },
  stratege: { audace: 0.55, bluff: 0.4, mefiance: 0.55, loyaute: 0.55, hasard: 0.04 },
  negociateur: { audace: 0.35, bluff: 0.3, mefiance: 0.35, loyaute: 0.95, hasard: 0.08 },
  opportuniste: { audace: 0.6, bluff: 0.5, mefiance: 0.5, loyaute: 0.1, hasard: 0.08 },
  analyste: { audace: 0.35, bluff: 0.15, mefiance: 0.8, loyaute: 0.65, hasard: 0.02 },
  imprevisible: { audace: 0.5, bluff: 0.5, mefiance: 0.5, loyaute: 0.5, hasard: 0.6 },
};
/** `t` : tempérament ; `a` : adresse aux épreuves ; `n` : niveau de jeu, de 1 (hésitant) à 3 (affûté). */
export type Esprit = { t: Temperament; a: number; n: 1 | 2 | 3 };
/** Un esprit par siège : si un élève s'absente, le sien prend la suite. */
export function esprits(o: Setup<unknown>, r: Rng, niveau: number): Esprit[] {
  const permis = TEMPERAMENTS.filter((t) => !o.temperaments?.length || o.temperaments.includes(t)), bag = r.shuffle(permis.length ? permis : TEMPERAMENTS), n = clamp(Math.round(niveau), 1, 3) as 1 | 2 | 3;
  return o.seats.map((x, i) => ({ t: bag[i % bag.length]!, a: x.bot ? x.skill : 0.65, n }));
}
/** Le tempérament, brouillé quand l'adversaire est peu expérimenté. */
export function trait(e: Esprit, r: Rng): Trait {
  const t = TRAITS[e.t], fuzz = [0.3, 0.12, 0.03][e.n - 1]! + t.hasard * 0.6, k = (x: number) => clamp(x + (r.next() - 0.5) * 2 * fuzz, 0, 1);
  return { audace: k(t.audace), bluff: k(t.bluff), mefiance: k(t.mefiance), loyaute: k(t.loyaute), hasard: t.hasard };
}
/** Ce qu'un siège croit d'une affirmation : juste le plus souvent s'il est adroit, `null` s'il n'en a aucune idée. */
export function savoir(seed: number, seat: number, key: string, truth: boolean, e: Esprit): boolean | null {
  const x = new Rng(arenaSeed(seed, "savoir", seat, key)).next(), knows = e.a * 0.8;
  return x < knows ? truth : x < knows + (1 - knows) * 0.3 ? !truth : null;
}
/** Le niveau d'épreuve qu'il ose : il compare sa chance de réussir au gain. */
export function ose(e: Esprit, t: Trait, gains: readonly number[], pertes: readonly number[]): 1 | 2 | 3 {
  let best = 1, top = -Infinity;
  gains.forEach((g, i) => { const p = clamp(e.a - 0.05 * i, 0.05, 0.97), v = p * g - (1 - p) * pertes[i]! * (1.5 - t.audace); if (v > top) { top = v; best = i + 1; } });
  return best as 1 | 2 | 3;
}
/** Une valeur entre `a` et `b`, par pas, selon l'audace. */
export const dose = (a: number, b: number, k: number, pas = 1) => clamp(Math.round((a + (b - a) * clamp(k, 0, 1)) / pas) * pas, a, b);
