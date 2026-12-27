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
export const LAWS = ["unique", "sommet", "tribut", "renverse", "silence", "faux-pas"] as const;
export type Law = (typeof LAWS)[number];
export const JOBS = ["belier", "ravaudeur", "ecran"] as const;
export type Job = (typeof JOBS)[number];
