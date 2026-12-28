/** Les listes que l'écran et le serveur connaissent tous deux. Aucun secret, aucun moteur. */

/** Le Jeu inconnu : un plateau de quatre sur quatre, trois pièces, et ce que le royaume peut demander. */
export const COTE = 4;
export const PIECES = ["cloche", "plume", "cle"] as const;
const carre = (a: number) => [a, a + 1, a + COTE, a + COTE + 1], quatre = [0, 1, 2, 3];
export const FORMES: Readonly<Record<string, readonly (readonly number[])[]>> = {
  coins: [[0, 3, 12, 15]], coeur: [[5, 6, 9, 10]], ligne: quatre.map((r) => quatre.map((c) => r * COTE + c)), colonne: quatre.map((c) => quatre.map((r) => r * COTE + c)),
  diagonale: [quatre.map((i) => i * (COTE + 1)), quatre.map((i) => (i + 1) * (COTE - 1))], carre: [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => carre(r * COTE + c))),
};
export type But = { forme: string; /** Les quatre pièces doivent être les mêmes. */ meme: boolean };
export const BUTS: readonly But[] = Object.keys(FORMES).flatMap((forme) => [{ forme, meme: false }, { forme, meme: true }]);

/** La Règle cachée : quatre couleurs, trois figures, quatre nombres. */
export type Carte = { c: number; f: number; n: number };
/** Une loi : au plus une condition par trait ; null : ce trait ne compte pas. */
export type Loi = { c: number | null; f: number | null; n: number | null };
export const COULEURS = 4, FIGURES = 3;
export const NOMBRES = ["pair", "impair", "petit", "grand"] as const;
const nombreOk = (k: number, n: number) => [n % 2 === 0, n % 2 === 1, n <= 2, n >= 3][k]!;
export function passe(l: Loi, x: Carte, ou: boolean): boolean {
  const t = [l.c === null ? null : x.c === l.c, l.f === null ? null : x.f === l.f, l.n === null ? null : nombreOk(l.n, x.n)].filter((v): v is boolean => v !== null);
  return ou ? t.some(Boolean) : t.every(Boolean);
}
const ou0 = (n: number) => [null, ...Array.from({ length: n }, (_, i) => i)];
/** Toutes les lois qui ont exactement `k` conditions. */
export const lois = (k: number): Loi[] => ou0(COULEURS).flatMap((c) => ou0(FIGURES).flatMap((f) => ou0(NOMBRES.length).map((n) => ({ c, f, n })))).filter((l) => conditions(l) === k);
export const conditions = (l: Loi) => [l.c, l.f, l.n].filter((x) => x !== null).length;
export const memeLoi = (a: Loi, b: Loi) => a.c === b.c && a.f === b.f && a.n === b.n;

/** Le Contrat : ce qu'on peut faire écrire. Une clause vaut pour les deux signataires. */
export const CLAUSES = ["ardu", "sans-indice", "elan", "remontee", "dernier-mot", "accord", "premier-seul", "sobre"] as const;
export type Clause = (typeof CLAUSES)[number];

/** Le Pari intellectuel : ce que vaut un jeton, selon le nombre annoncé. */
export const VALEURS: Readonly<Record<number, readonly number[]>> = { 2: [1, 3, 7], 3: [1, 3, 6, 10] };

/** Le Créateur de jeu : les blocs. `budget` : points à partager entre qui joue et qui a construit. */
export const PIEGES = ["simple", "sans-indice", "chaine", "foule"] as const;
export type Piege = (typeof PIEGES)[number];
export const budget = (niveau: number, piege: Piege) => 2 + 2 * niveau + (piege === "sans-indice" ? 1 : 0);

/** La Partie à handicap : trois allures, quatre charges. */
export const PAS = [2, 3, 4] as const;
export const CHARGES = ["plomb", "brouillard", "sommet", "sans-indice"] as const;
export type Charge = (typeof CHARGES)[number];

/** Le Marché des règles. */
export const ETALS = ["ardu", "doux", "dernier", "matiere", "cagnotte", "elan", "seul", "ensemble"] as const;
export type Etal = (typeof ETALS)[number];

/** Le Défi du maître du jeu : cinq articles, trois positions chacun. La position 0 est la loi ordinaire. */
export const ARTICLES = ["valeur", "matiere", "secours", "indices", "accord"] as const;
export const POSITIONS = 3;

/** Le Jeu sans hasard : douze cases, six de chaque côté. */
export const CASES = 6;
export const cote = (trou: number) => (trou < CASES ? 0 : 1);
/** Où tombent les graines d'une case, dans l'ordre. On saute la case de départ. */
export function chemin(plat: readonly number[], de: number): number[] { const out: number[] = []; for (let k = 1; out.length < plat[de]!; k++) { const at = (de + k) % (2 * CASES); if (at !== de) out.push(at); } return out; }
/** Une semaille : le plateau d'après, et les cases prises (deux ou trois graines, en remontant depuis la dernière). */
export function semer(plat: readonly number[], de: number): { plat: number[]; prises: number[]; pris: number } {
  const out = [...plat], path = chemin(plat, de), foe = 1 - cote(de); out[de] = 0; for (const t of path) out[t]!++;
  const prises: number[] = []; for (let t = path.at(-1) ?? de; cote(t) === foe && (out[t] === 2 || out[t] === 3); t--) { prises.push(t); if (t % CASES === 0) break; }
  const pris = prises.reduce((a, t) => a + out[t]!, 0), reste = out.reduce((a, n, t) => a + (cote(t) === foe ? n : 0), 0);
  // on n'affame pas l'autre : une prise qui viderait tout son côté n'emporte rien
  if (pris === 0 || pris === reste) return { plat: out, prises: [], pris: 0 };
  for (const t of prises) out[t] = 0; return { plat: out, prises, pris };
}
/** Les cases jouables : on doit nourrir un côté vide si on le peut. */
export function jouables(plat: readonly number[], qui: number): number[] {
  const mine = Array.from({ length: CASES }, (_, k) => qui * CASES + k).filter((t) => plat[t]! > 0), vide = plat.every((n, t) => cote(t) === qui || n === 0);
  return vide ? mine.filter((t) => chemin(plat, t).some((x) => cote(x) !== qui)) : mine;
}
