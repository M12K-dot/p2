/** Les listes et les règles visibles de l'Atelier : tout ce que le navigateur a le droit de connaître. Aucun moteur, aucune réponse. */
export const FORMES = ["expose", "schema", "probleme"] as const;
export type Forme = (typeof FORMES)[number];
export const CRITERES = ["justesse", "sujet", "ordre"] as const;
export const POSTES = ["coupe", "email", "four"] as const;
/** Teintes et formes des pièces, clients de La Commande impossible, places sur l'assemblage. */
export const TEINTES = 4, GALBES = 3, CLIENTS = 6, PLACES = 5;
export const DOSES = 3, CARATS = 24, POSES = 3, BOCAUX = 4, CARREAUX = 5;

/** Ce que veut le client. `leger` : taille totale au plus n. `plein` : au moins n pièces. `sobre` : au plus n teintes. `varie` : au moins n formes. `sans` : pas la teinte n. `avec` : la forme n. */
export type Voeu = { k: "leger" | "plein" | "sobre" | "varie" | "sans" | "avec"; n: number };
export const comble = (v: Voeu, xs: readonly { taille: number; teinte: number; galbe: number }[]): boolean => {
  const teintes = new Set(xs.map((x) => x.teinte)), galbes = new Set(xs.map((x) => x.galbe));
  return v.k === "leger" ? xs.reduce((n, x) => n + x.taille, 0) <= v.n : v.k === "plein" ? xs.length >= v.n : v.k === "sobre" ? teintes.size <= v.n : v.k === "varie" ? galbes.size >= v.n : v.k === "sans" ? !teintes.has(v.n) : galbes.has(v.n);
};

export type Carreau = { teinte: number; galbe: number };
export type Consigne = { k: "voisines" | "sans" | "galbe" | "bouts" | "duo" | "milieu"; n: number };
/** Carreaux conformes, un par un. Un carreau vide ne l'est jamais. */
export function conformes(c: Consigne, xs: readonly (Carreau | null)[]): boolean[] {
  const t = (i: number) => xs[i]?.teinte, count = (v: number) => xs.filter((x) => x?.teinte === v).length, duo = [0, 1, 2, 3].sort((a, b) => count(b) - count(a)).slice(0, 2), last = xs.length - 1, mid = Math.floor(last / 2);
  return xs.map((x, i) => x !== null && (c.k === "voisines" ? x.teinte !== t(i - 1) && x.teinte !== t(i + 1) : c.k === "sans" ? x.teinte !== c.n : c.k === "galbe" ? x.galbe === c.n : c.k === "bouts" ? (i === 0 || i === last ? x.teinte === c.n : x.teinte !== c.n) : c.k === "duo" ? duo.includes(x.teinte) : i === mid ? x.galbe === c.n : x.galbe !== c.n));
}

/** Points de saison qui ouvrent chaque palier. Les noms sont dans l'interface, dans le même ordre. */
export const PALIERS = [0, 9, 24, 45, 72] as const;
export const palier = (points: number) => PALIERS.reduce<number>((k, p, i) => (points >= p ? i : k), 0);
