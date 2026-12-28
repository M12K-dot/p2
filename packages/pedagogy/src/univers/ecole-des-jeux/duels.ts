/**
 * Cinq duels à deux, en deux temps chacun, où les deux côtés jouent en même temps.
 *
 * Le Défi du Conseil les confie à cinq membres ; la Reine du jeu s'en sert pour ses phases finales. En face
 * peut se tenir un adversaire du lycée ou un autre élève : les règles sont les mêmes des deux côtés.
 */
import type { Difficulty } from "../../rng";
import { Rng } from "../../rng";
import { RuleError, clamp, field, type Demand, type Fact, type Topic } from "../moteur";
import { dose, trait } from "./adversaires";
import { affirmations, enonce, liste, nombre, oui, plus, range, sujet, type Affirmation, type Enonce, type Sujet, type Tete } from "./commun";
import { adjuger } from "./encheres";
import { JEUX, POSTURES, domine, type Jeu } from "./regles";

/** Affirmations qu'un duel consomme. */
export const FAITS_PAR_JEU: Readonly<Record<Jeu, number>> = { voile: 2, compas: 0, balance: 0, loupe: 4, couronne: 0 };

type Cote = 0 | 1;
export type Duel = { jeu: Jeu; temps: 1 | 2; topic: Topic; base: Difficulty; points: [number, number]; cartes: Affirmation[]; coups: unknown[][]; offres: number[][]; /** Argument réussi au premier temps d'un partage. */ argument: [boolean, boolean]; /** Bonnes réponses de chaque côté. */ justes: [number, number]; caisse: [number, number]; su: number[][]; postures: number[][] };
export type DuelVue = {
  jeu: Jeu; temps: 1 | 2; sujet: Sujet; points: [number, number]; pot: number;
  carte: Enonce | null; vrai: boolean | null; saCarte: Enonce | null; saDit: boolean | null; saMise: number;
  budget: number; sonBudget: number; lots: number[]; pris: { cote: Cote | null; prix: number }[]; offre: { part: number } | null; table: Enonce[]; su: Record<number, boolean>; siennes: number[]; miennes: number[];
};
const POT = 24, VALEURS: readonly (readonly number[])[] = [[8, 12, 16], [10, 14, 20]];
export function ouvrirDuel(jeu: Jeu, topic: Topic, base: Difficulty, facts: readonly Fact[], r: Rng): Duel {
  const n = FAITS_PAR_JEU[jeu], lie = jeu === "loupe" ? r.int(0, 3) : -1;
  return { jeu, temps: 1, topic, base, points: [0, 0], cartes: n ? affirmations(facts, n, r, (i) => (jeu === "loupe" ? i === lie : r.next() < 0.5)) : [], coups: [], offres: [], argument: [false, false], justes: [0, 0], caisse: [30, 30], su: [[], []], postures: [[], []] };
}
export function lireCoup(d: Duel, c: Cote, raw: unknown): unknown {
  switch (d.jeu) {
    case "voile": return d.temps === 1 ? { dit: oui(raw, "dit"), mise: nombre(raw, "mise", 1, 3) } : { accuse: oui(raw, "accuse"), mise: nombre(raw, "mise", 1, 3) };
    case "compas": { const offres = liste(raw, "offres", 3, 0, 30); if (offres.reduce((a, b) => a + b, 0) > d.caisse[c]) throw new RuleError("budget"); return { offres }; }
    case "balance": return d.temps === 1 ? { part: nombre(raw, "part", 20, 80) } : { accepte: oui(raw, "accepte") };
    case "loupe": { const at = nombre(raw, "at", 0, 3); return d.temps === 1 ? { at } : { at, mise: nombre(raw, "mise", 1, 3) }; }
    case "couronne": return { posture: nombre(raw, "posture", 0, 2), mise: nombre(raw, "mise", 1, 3) };
  }
}
/** La question d'un coup. Dire, partager et miser se décident sans question ; juger, enquêter et combattre en demandent une. */
export function epreuveDuel(d: Duel): Demand | null {
  const sans = (d.jeu === "voile" && d.temps === 1) || (d.jeu === "compas" && d.temps === 1) || (d.jeu === "loupe" && d.temps === 2) || (d.jeu === "balance" && d.temps === 2);
  return sans ? null : { topic: d.topic.id, difficulty: d.jeu === "couronne" ? plus(d.base, d.temps - 1) : d.base };
}
type Coup = { choix: unknown; score: number; force: number };
/** Joue un temps. Rend les faits à raconter ; `fini` après le second. */
export function jouerDuel(d: Duel, coups: [Coup, Coup]): { faits: { k: string; cote: Cote; n?: number; x?: string }[]; fini: boolean } {
  const f: { k: string; cote: Cote; n?: number; x?: string }[] = [], C = [0, 1] as const, get = (c: Cote, k: string) => field(coups[c].choix, k), num = (c: Cote, k: string, z: number) => { const x = get(c, k); return typeof x === "number" ? x : z; }, ok = (c: Cote) => coups[c].choix !== null && coups[c].score >= 0.6, add = (c: Cote, n: number) => { d.points[c] = Math.max(0, d.points[c] + Math.round(n)); };
  if (epreuveDuel(d)) for (const c of C) if (ok(c)) d.justes[c]++;
  switch (d.jeu) {
    case "voile":
      if (d.temps === 2) for (const c of C) {
        const o = (1 - c) as Cote, prev = d.coups[0]![o] as { dit: boolean; mise: number } | null, dit = prev?.dit ?? d.cartes[o]!.vrai, lie = dit !== d.cartes[o]!.vrai, m = num(c, "mise", 0), pm = prev?.mise ?? 1;
        if (!m) { add(o, pm * 2); continue; }
        // un verdict sans bonne réponse ne porte pas : il perd son assurance, et l'annonce d'en face tient
        if (!ok(c)) { add(c, -3 * m); add(o, pm * 2); f.push({ k: "d-sans-voix", cote: c }); continue; }
        if ((get(c, "accuse") === true) === lie) { add(c, 6 + 4 * m * coups[c].force); f.push({ k: lie ? "d-perce" : "d-croit", cote: c }); if (!lie) add(o, 3 * pm); } else { add(c, -3 * m); add(o, 4 + 4 * pm); f.push({ k: lie ? "d-trompe" : "d-tort", cote: c }); }
      } else for (const c of C) f.push({ k: "d-annonce", cote: c, x: (get(c, "dit") ?? d.cartes[c]!.vrai) ? "vrai" : "faux" });
      break;
    case "compas": {
      const offres = C.map((c) => (get(c, "offres") as number[] | undefined) ?? [0, 0, 0]), rang = d.points[0] !== d.points[1] ? (d.points[0] < d.points[1] ? [0, 1] : [1, 0]) : d.caisse[0] >= d.caisse[1] ? [0, 1] : [1, 0], V = VALEURS[d.temps - 1]!;
      adjuger(offres, rang).forEach((x, l) => { const a = offres[0]![l]!, b = offres[1]![l]!; if (x.gagnant === null || (a === b && rang[0] === 0 && d.points[0] === d.points[1] && d.caisse[0] === d.caisse[1])) { if (a) for (const c of C) { d.caisse[c] -= Math.min(d.caisse[c], Math.ceil(a / 2)); if (d.temps === 1 || ok(c)) add(c, V[l]! / 2); f.push({ k: "d-partage-lot", cote: c, n: l }); } return; } const w = x.gagnant as Cote; d.caisse[w] -= x.prix; add(w, V[l]! * (d.temps === 1 ? 1 : ok(w) ? 0.5 + coups[w].force * 0.7 : 0)); f.push({ k: d.temps === 1 || ok(w) ? "d-lot" : "d-lot-perdu", cote: w, n: V[l]!, x: String(x.prix) }); });
      if (d.temps === 2) for (const c of C) if (ok(c)) add(c, 4);
      break;
    }
    case "balance":
      if (d.temps === 1) for (const c of C) { d.argument[c] = ok(c); if (ok(c)) { add(c, 4 * coups[c].force); f.push({ k: "d-argument", cote: c }); } f.push({ k: "d-offre", cote: c, n: num(c, "part", 50) }); }
      else for (const c of C) {
        // chacun répond à l'offre de l'autre ; refuser prive les deux de cette moitié du pot. Qui a raté son argument n'a pas sa part
        const o = (1 - c) as Cote, part = (d.coups[0]![o] as { part: number } | null)?.part ?? 50; if (get(c, "accepte") === true) { add(c, (POT * (100 - part)) / 100); if (d.argument[o]) add(o, (POT * part) / 100); f.push({ k: "d-accepte", cote: c }); } else f.push({ k: "d-refuse", cote: c });
      }
      break;
    case "loupe":
      for (const c of C) { const at = num(c, "at", -1); if (at < 0) continue; if (d.temps === 1) { if (ok(c)) { d.su[c]!.push(at); add(c, 3); f.push({ k: "d-certifie", cote: c, n: at }); } else f.push({ k: "d-rien", cote: c }); } else if (!d.cartes[at]!.vrai) { add(c, 8 + 4 * num(c, "mise", 1)); f.push({ k: "d-trouve", cote: c, n: at }); } else { add(c, -2 * num(c, "mise", 1)); f.push({ k: "d-rate", cote: c, n: at }); } }
      break;
    case "couronne": {
      const p = C.map((c) => num(c, "posture", -1)); C.forEach((c) => { if (p[c]! >= 0) d.postures[c]!.push(p[c]!); });
      const w = C.map((c) => (ok(c) && p[c]! >= 0 ? (8 + 3 * num(c, "mise", 1)) * coups[c].force * (p[1 - c]! >= 0 && domine(p[c]!, p[1 - c]!) ? 1.5 : p[1 - c]! >= 0 && domine(p[1 - c]!, p[c]!) ? 0.5 : 1) : 0));
      C.forEach((c) => { add(c, w[c]!); if (!ok(c) && p[c]! >= 0) add(c, -2 * num(c, "mise", 1)); f.push({ k: "d-posture", cote: c, n: Math.round(w[c]!), x: String(p[c]!) }); });
      break;
    }
  }
  d.coups.push([coups[0].choix, coups[1].choix]); if (d.jeu === "compas") d.offres.push(...C.map((c) => (get(c, "offres") as number[] | undefined) ?? [0, 0, 0]));
  if (d.temps === 1) { d.temps = 2; return { faits: f, fini: false }; }
  // sans une seule bonne réponse, un duel ne rapporte rien et ne se gagne pas
  for (const c of C) if (!d.justes[c]) d.points[c] = 0;
  return { faits: f, fini: true };
}
/** Qui a gagné ; `null` à égalité de points. */
export const vainqueur = (d: Duel): Cote | null => (d.points[0] === d.points[1] ? null : d.points[0] > d.points[1] ? 0 : 1);
export function vueDuel(d: Duel, c: Cote | null, passees: { siennes: number[]; miennes: number[] } = { siennes: [], miennes: [] }): DuelVue {
  const o = c === null ? 1 : ((1 - c) as Cote), voile = d.jeu === "voile", second = d.temps === 2, his = second ? (d.coups[0]![o] as { dit?: boolean; mise?: number; part?: number } | null) : null;
  return {
    jeu: d.jeu, temps: d.temps, sujet: sujet(d.topic), points: c === 1 ? [d.points[1], d.points[0]] : [...d.points], pot: POT, carte: voile && c !== null ? enonce(d.cartes[c]!) : null, vrai: voile && c !== null ? d.cartes[c]!.vrai : null, saCarte: voile ? enonce(d.cartes[o]!) : null, saDit: voile && second ? his?.dit ?? d.cartes[o]!.vrai : null, saMise: voile && second ? his?.mise ?? 0 : 0,
    budget: d.caisse[c ?? 0], sonBudget: d.caisse[o], lots: [...VALEURS[d.temps - 1]!], pris: [], offre: d.jeu === "balance" && second ? { part: 100 - (his?.part ?? 50) } : null, table: d.jeu === "loupe" ? d.cartes.map(enonce) : [], su: c === null ? {} : Object.fromEntries(d.su[c]!.map((k) => [k, d.cartes[k]!.vrai])),
    siennes: [...passees.siennes, ...d.postures[o]!], miennes: [...passees.miennes, ...d.postures[c ?? 0]!],
  };
}
/** Le coup d'un adversaire, depuis sa vue. Chaque tempérament a ses habitudes : elles se lisent d'un duel à l'autre. */
export function cerveauDuel(v: DuelVue, t: Tete, cle: string): Record<string, unknown> {
  const k = trait(t.esprit, t.r), croit = (i: number | string) => t.sait(`${cle}/${i}`), mise = dose(1, 3, k.audace);
  switch (v.jeu) {
    case "voile": { if (v.temps === 1) { const lie = t.r.next() < k.bluff; return { dit: lie ? !v.vrai : v.vrai!, mise: lie ? dose(1, 3, k.audace) : 2 }; } const c = croit("lui"); return c === null ? { accuse: k.mefiance > 0.5, mise: 1 } : { accuse: c !== v.saDit, mise: Math.max(2, mise) }; }
    case "compas": { const cash = v.temps === 1 ? Math.round(v.budget * (0.35 + k.audace * 0.35)) : v.budget, w = v.lots.map((x) => x ** (t.esprit.n === 1 ? 0.6 : 1.4) * (0.7 + t.r.next() * 0.6)), sum = w.reduce((a, b) => a + b, 0); return { offres: w.map((x) => Math.floor((cash * x) / sum)) }; }
    case "balance": return v.temps === 1 ? { part: clamp(Math.round((52 + (k.audace - 0.4) * 30 - (k.loyaute - 0.5) * 10) / 5) * 5, 20, 80) } : { accepte: v.offre!.part >= 22 + k.audace * 22 || v.points[0] < v.points[1] };
    case "loupe": { const list = range(4), sure = list.find((i) => v.su[i] === false); if (v.temps === 1) { const flou = list.filter((i) => croit(i) !== true); return { at: flou.length ? t.r.pick(flou) : t.r.int(0, 3) }; } if (sure !== undefined) return { at: sure, mise: 3 }; const guess = list.filter((i) => v.su[i] === undefined && croit(i) === false); if (guess.length) return { at: guess[0]!, mise: Math.max(1, mise) }; const flou = list.filter((i) => v.su[i] === undefined && croit(i) === null); return { at: t.r.pick(flou.length ? flou : list.filter((i) => v.su[i] === undefined)), mise: 1 }; }
    case "couronne": {
      // une habitude par tempérament ; les plus fins lisent aussi celles d'en face
      const habit = k.audace > 0.65 ? [0, 0, 1] : k.mefiance > 0.6 ? [2, 2, 0] : k.bluff > 0.45 ? [1, 0, 1] : [2, 1, 0], mine = habit[v.miennes.length % 3]!, last = v.siennes.at(-1);
      const read = t.esprit.n === 3 && last !== undefined && t.r.next() < 0.55 ? (last + 2) % 3 : mine; return { posture: t.r.next() < k.hasard * 0.7 ? t.r.int(0, 2) : read, mise };
    }
  }
}
/** Vérité d'une affirmation du duel, vue par `c`. */
export const veriteDuel = (d: Duel, c: Cote, i: string): boolean => (d.jeu === "voile" ? d.cartes[1 - c]!.vrai : d.cartes[Number(i)]?.vrai ?? true);
