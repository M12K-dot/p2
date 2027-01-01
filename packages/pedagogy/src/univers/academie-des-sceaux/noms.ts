/** Listes et noms de code de L'Académie des Sceaux. Sans moteur : le navigateur peut les charger. */
export const SEALS = ["onde", "braise", "racine", "roc", "souffle"] as const;
export type Seal = (typeof SEALS)[number];
export const N = SEALS.length;
/** Le sceau `a` l'emporte-t-il sur la nature `b` ? */
export const beats = (a: number, b: number) => (a + 1) % N === b;
/** Le sceau qui l'emporte sur cette nature. */
export const answerTo = (nature: number) => (nature + N - 1) % N;
/** 2 : le bon sceau ; 0,5 : le sceau que ce fléau avale ; 1 : les autres. */
export const effect = (seal: number, nature: number) => (beats(seal, nature) ? 2 : beats(nature, seal) ? 0.5 : 1);
/** Chaque signe est porté par deux natures voisines : il en faut deux pour être sûr. */
export const SIGNS = ["buee", "cendre", "mousse", "poussiere", "frisson"] as const;

export const TRIALS = ["masse", "chaine", "justesse"] as const;
export type Trial = (typeof TRIALS)[number];
export const PLACES = ["marche", "gare", "pont", "hopital", "ecole", "carriere", "phare", "ravin"] as const;
export const TECHS = ["pari", "serment", "brule-vie", "echo", "sel", "dernier", "silence", "montee", "miroir"] as const;
export type Tech = (typeof TECHS)[number];
/** Force annoncée. Celle de l'écho, de la montée, du dernier souffle et du miroir dépend du moment. */
export const FORCE: Record<Tech, number> = { pari: 9, serment: 8, "brule-vie": 7, echo: 4, sel: 4, dernier: 4, silence: 7, montee: 3, miroir: 2 };
export const LAWS = ["unique", "sommet", "tribut", "renverse", "silence", "foule"] as const;
export type Law = (typeof LAWS)[number];
export const JOBS = ["belier", "ravaudeur", "ecran"] as const;
export type Job = (typeof JOBS)[number];

export const RELICS = ["lampe", "miroir", "collier", "tambour", "masque", "sablier", "coupe", "plume"] as const;
export type Relic = (typeof RELICS)[number];
/** Le don d'une relique, puis sa malédiction. `rente` : par manche ; `juste` : à chaque réussite ; `fin` : au dernier compte. */
export const RELIC: Record<Relic, { don: { tout?: number; rente?: number; juste?: number; fin?: number; pile?: true; premier?: true }; mal: { rente?: number; /** Points pris une manche sur deux. */ mord?: number; dur?: true; /** Manches avant de se briser. */ use?: number; fin?: number; poids?: number } }> = {
  lampe: { don: { rente: 3 }, mal: { dur: true } }, miroir: { don: { juste: 5 }, mal: { mord: 5 } }, collier: { don: { tout: 12 }, mal: { rente: 2 } }, tambour: { don: { pile: true }, mal: { poids: 2 } },
  masque: { don: { premier: true, rente: 2 }, mal: { mord: 3 } }, sablier: { don: { fin: 22 }, mal: { fin: 8 } }, coupe: { don: { rente: 5 }, mal: { use: 3 } }, plume: { don: { juste: 4 }, mal: { rente: 1 } },
};
/** Force d'une frappe d'Éclair Noir, avant d'être décuplée. */
export const BLOWS = [1, 2, 3] as const;
export const FORMS = ["ranger", "ordonner", "regler", "calculer", "construire"] as const;
export type Form = (typeof FORMS)[number];
export const DISTRICTS = ["port", "marche", "gare", "palais", "stade", "lycee", "moulin", "cimetiere", "colline"] as const;
/** Rues entre quartiers : un treillis troué, pour que chaque passage compte. */
export const STREETS: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 5], [3, 4], [4, 5], [3, 6], [4, 7], [5, 8], [6, 7], [7, 8], [1, 3], [5, 7]];
export const near = (a: number, b: number) => a === b || STREETS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
export const neighbours = (a: number) => STREETS.flatMap(([x, y]) => (x === a ? [y] : y === a ? [x] : []));

// ── Chasse aux Fléaux : une forêt de vingt clairières, cinq de large
export const LARGE = 5, HAUT = 4, CLAIRIERES = LARGE * HAUT;
export const distance = (a: number, b: number) => Math.max(Math.abs((a % LARGE) - (b % LARGE)), Math.abs(Math.floor(a / LARGE) - Math.floor(b / LARGE)));
/** Les clairières qu'un pas relie : haut, bas, gauche, droite. */
export const voisines = (c: number) => { const x = c % LARGE, y = Math.floor(c / LARGE); return [...(x > 0 ? [c - 1] : []), ...(x < LARGE - 1 ? [c + 1] : []), ...(y > 0 ? [c - LARGE] : []), ...(y < HAUT - 1 ? [c + LARGE] : [])]; };
export const CARACTERES = ["griffe", "plume", "bave", "corne"] as const;
export const BETES = ["hurleur", "limier", "cornu", "rapace", "tourmente", "enlise"] as const;
/** Chaque espèce porte deux caractères sur quatre : un seul laisse trois noms possibles. */
export const ESPECES: readonly (readonly [number, number])[] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
