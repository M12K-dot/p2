/**
 * Les affaires du Bureau des Ombres : suspects, signalements, ville. Rien que des nombres ; les
 * phrases et les dessins sont dans l'interface, dans le même ordre. Aucun crime de sang : à
 * Port-Brume, on vole des masques, des cloches et des secrets.
 */
import type { Rng } from "../../rng";

/** Cinq détails d'un signalement, trois possibilités chacun. */
export const TRAITS = ["coiffe", "yeux", "col", "main", "manteau"] as const;
export const VALUES = 3;
/** Douze habitués des couloirs du Bureau ; `who` est leur place dans cette liste. */
export const ROSTER = 12;
export type Suspect = { who: number; t: number[] };
/** `est` : le coupable a ce détail. `pas` : il ne l'a pas. */
export type Clue = { k: "est" | "pas"; t: number; v: number };
export const fits = (c: Clue, s: Suspect) => (s.t[c.t] === c.v) === (c.k === "est");
/** Les suspects que ces indices n'écartent pas. */
export const left = (clues: readonly Clue[], suspects: readonly Suspect[]) => suspects.map((_, i) => i).filter((i) => clues.every((c) => fits(c, suspects[i]!)));
export const same = (a: Clue, b: Clue) => a.k === b.k && a.t === b.t && a.v === b.v;

/** `n` suspects tous différents ; chaque détail est partagé à parts égales, donc chaque piste compte. */
export function lineup(n: number, r: Rng): { suspects: Suspect[]; culprit: number } {
  const who = r.shuffle(Array.from({ length: ROSTER }, (_, i) => i)).slice(0, n);
  for (;;) {
    const cols = TRAITS.map(() => r.shuffle(Array.from({ length: n }, (_, i) => i % VALUES)));
    const suspects = who.map((w, i) => ({ who: w, t: cols.map((c) => c[i]!) }));
    if (new Set(suspects.map((s) => s.t.join())).size === n) return { suspects, culprit: r.int(0, n - 1) };
  }
}
/** Les deux indices d'une piste, du plus vague au plus net. */
export function trail(t: number, culprit: Suspect, r: Rng): [Clue, Clue] {
  const v = culprit.t[t]!, not = r.pick([0, 1, 2].filter((x) => x !== v));
  return [{ k: "pas", t, v: not }, { k: "est", t, v }];
}

/** Port-Brume : six lieux posés sur une carte, en minutes de marche. */
export const PLACES = ["gare", "port", "marche", "theatre", "phare", "bibliotheque"] as const;
export type Place = (typeof PLACES)[number];
export const MAP: readonly (readonly [number, number])[] = [[18, 26], [34, 78], [52, 48], [70, 20], [90, 66], [66, 84]];
/** Minutes entre deux lieux : à vol d'oiseau sur la carte, arrondi à cinq. */
export const walk = (a: number, b: number): number => { if (a === b) return 0; const [p, q] = [MAP[a]!, MAP[b]!]; return Math.max(10, Math.round(Math.hypot(p[0] - q[0], p[1] - q[1]) / 1.6 / 5) * 5); };
/** Ce qui a disparu, d'une affaire à l'autre. */
export const LOOT = 6;

/** Trois listes de six : lieux, heures, objets. */
export const DIMS = ["lieu", "heure", "objet"] as const;
export const HOURS = [18, 19, 20, 21, 22, 23] as const;
export const THINGS = ["cle", "montre", "lanterne", "lettre", "eventail", "violon"] as const;
/** Les questions : `d`, la liste visée ; `yes`, ce pour quoi le témoin dit oui. Chaque liste se départage entièrement. */
export const ASKS: readonly { code: string; d: number; yes: readonly number[] }[] = [
  { code: "eau", d: 0, yes: [1, 2, 4] }, { code: "billet", d: 0, yes: [0, 3, 4] }, { code: "bruyant", d: 0, yes: [0, 1, 2] }, { code: "manger", d: 0, yes: [0, 2, 3] },
  { code: "avant-21", d: 1, yes: [0, 1, 2] }, { code: "paire", d: 1, yes: [0, 2, 4] }, { code: "milieu", d: 1, yes: [1, 2, 3] },
  { code: "metal", d: 2, yes: [0, 1, 2] }, { code: "poche", d: 2, yes: [0, 1, 3] }, { code: "ouvre", d: 2, yes: [2, 3, 4] }, { code: "son", d: 2, yes: [1, 5] },
];
export type Heard = { q: number; yes: boolean };
/** Ce qui reste possible dans une liste, en acceptant `lies` réponses fausses. */
export const possible = (heard: readonly Heard[], d: number, lies = 0): number[] => [0, 1, 2, 3, 4, 5].filter((x) => heard.filter((h) => ASKS[h.q]!.d === d && ASKS[h.q]!.yes.includes(x) !== h.yes).length <= lies);

/** Lignes d'une déposition, dans L'Alibi parfait. */
export const LINES = 3;
/** Le Tribunal : pièces et affaires possibles ; leurs noms sont dans l'interface. */
export const EXHIBITS = 14, CASES = 5;
/** Étapes d'un rapport et genres d'erreur, dans Le Faux coupable. */
export const STEPS = 6, FALLACIES = 5;

/** Les dix lieux de La Course aux preuves : les six de Port-Brume, puis l'hôtel, le pont, le jardin et la douane. */
export const SPOTS: readonly (readonly [number, number])[] = [[16, 26], [35, 78], [52, 47], [70, 18], [90, 66], [66, 84], [42, 13], [25, 52], [84, 40], [10, 82]];
export const ROADS: readonly (readonly [number, number])[] = [[0, 6], [6, 3], [3, 8], [8, 4], [4, 5], [5, 1], [1, 9], [9, 7], [7, 0], [7, 2], [2, 6], [2, 8], [2, 5], [1, 7]];
/** Sortes de preuves dans La Course, clés du Code secret, côté du plan de L'Infiltré. */
export const PROOFS = 5, KEYS = 6, BLOCKS = 5;
/** Micros de La Conférence de presse, chapitres d'une saison du Cas impossible. */
export const MICS = 3, CHAPTERS = 4;

/** Part de guerriers à la table, ou 0 quand il n'y a aucun élève (essais entre guerriers). */
export const helpers = (bots: readonly boolean[]): number => (bots.every(Boolean) ? 0 : bots.filter(Boolean).length / bots.length);
/** Ce siège est un élève que des guerriers accompagnent : ils attendent sa réponse, alors la sienne pèse plus. */
export const leads = (bots: readonly boolean[], crew: readonly number[], i: number): boolean => !bots[i] && crew.some((k) => bots[k]);
/** Une agence sans élève, face à une agence qui en a : elle joue moins serré. */
export const relaxed = (bots: readonly boolean[], team: readonly number[], i: number): boolean => bots.every((b, k) => b || team[k] !== team[i]) && !bots.every(Boolean);

/**
 * Camps d'un mode à rôle caché. Un élève seul face aux guerriers, et c'est lui qui se cache : les autres
 * jouent normalement. Sinon toute la table avance ou s'arrête ensemble : si la personne cachée
 * continuait seule pendant que les autres se retiennent, tout le monde la verrait.
 */
export const secretCamp = (bots: readonly boolean[], hidden: number, i: number): number => (bots.filter((b) => !b).length === 1 && !bots[hidden] && i === hidden ? 1 : 0);
