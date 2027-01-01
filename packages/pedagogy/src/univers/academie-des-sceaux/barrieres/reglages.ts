/**
 * Tout ce que l'administration règle : enregistré en base, versionné, copié dans chaque campagne.
 * La partie rapide prend les mêmes nombres, ramenés à sa durée.
 */
import { z } from "zod";
import { AFFRONTEMENTS, COLONIES, EPREUVES, EVENEMENTS, LOIS, MISSIONS, type Epreuve, type Affrontement, type Loi } from "./noms";

const n = (min: number, max: number, d: number) => z.int().min(min).max(max).default(d);
export const LoiReglage = z.object({ ouverte: z.boolean().default(true), cout: n(50, 1000, 100), /** En service en même temps, au plus. */ max: n(1, 6, 1), /** Jours ; 0 : jusqu'à la fin. */ jours: n(0, 60, 0), /** Un administrateur doit relire. */ relire: z.boolean().default(false) });
export type LoiReglage = z.infer<typeof LoiReglage>;
/** Coût, nombre, durée et relecture de départ. */
const DEPART: Record<Loi, Partial<LoiReglage>> = {
  transfert: { cout: 100 }, passage: { cout: 100, max: 3 }, pacte: { cout: 100 }, registre: { cout: 100 }, mission: { cout: 120, max: 2, jours: 7 }, seuil: { cout: 120, max: 2, jours: 7 },
  epreuves: { cout: 150, max: 4 }, treve: { cout: 150, max: 1, jours: 3 }, prime: { cout: 150, jours: 5 }, victoire: { cout: 200, relire: true },
};
export const ColonieReglage = z.object({ code: z.enum(COLONIES), difficulte: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1), /** Points qu'il faut avoir pour entrer. */ seuil: n(0, 1000, 0), /** Matières qu'on y rencontre d'abord ; vide : toutes. */ matieres: z.array(z.string().regex(/^[A-Z0-9_]{2,40}$/)).max(20).default([]) });
export type ColonieReglage = z.infer<typeof ColonieReglage>;
const COLONIES_DEPART = [{ code: "marche", difficulte: 1 }, { code: "racines", difficulte: 1 }, { code: "port", difficulte: 2 }, { code: "gare", difficulte: 2 }, { code: "toits", difficulte: 2, seuil: 40 }, { code: "cratere", difficulte: 3, seuil: 80 }] as const;
const GAIN: Record<Affrontement | "mission", number> = { mission: 10, duel: 8, equipe: 10, embuscade: 10, territoire: 8, capture: 12, defense: 10, survie: 6, mosaique: 14, conditions: 9 };

/** Élan dépensé par épreuve, et nombre de questions de chacune. */
const COUT: Record<Epreuve, number> = { mission: 1, duel: 1, equipe: 1, embuscade: 1, territoire: 1, capture: 1, defense: 2, survie: 2, mosaique: 2, conditions: 1, aller: 1, chantier: 1, enquete: 2, sauvetage: 1, evasion: 0, roi: 1 };
const QUESTIONS: Record<Epreuve, number> = { mission: 2, duel: 3, equipe: 2, embuscade: 1, territoire: 2, capture: 2, defense: 3, survie: 10, mosaique: 4, conditions: 2, aller: 1, chantier: 2, enquete: 3, sauvetage: 2, evasion: 2, roi: 3 };
const parEpreuve = (min: number, max: number, d: Record<Epreuve, number>) => z.object(Object.fromEntries(EPREUVES.map((k) => [k, n(min, max, d[k])])) as Record<Epreuve, ReturnType<typeof n>>).prefault({});

export const Reglages = z.object({
  colonies: z.array(ColonieReglage).min(2).max(10).refine((c) => new Set(c.map((x) => x.code)).size === c.length, "colonies en double").refine((c) => c.some((x) => x.seuil === 0), "une colonie doit s'ouvrir à tous").default(() => COLONIES_DEPART.map((c) => ColonieReglage.parse(c))),
  campagne: z.object({ jours: n(3, 120, 28), /** Jours pour entrer au départ. */ entree: n(1, 60, 10), /** Entrer après le délai, avec un petit départ. */ tardive: z.boolean().default(true), joueurs: n(2, 5000, 400), /** Jours de la finale contre le Roi des Fléaux. */ finale: n(0, 14, 3), /** Des guerriers de l'arène complètent jusqu'à ce nombre. */ guerriers: n(0, 60, 12), /** Campagnes suivies en même temps par un élève. */ parEleve: n(1, 10, 3) }).prefault({}),
  couts: parEpreuve(0, 10, COUT), questions: parEpreuve(1, 12, QUESTIONS),
  /** Ce qu'un territoire ou un éclat rapporte par jour, à qui le tient et joue encore. */
  quotidien: z.object({ territoire: n(0, 50, 4), relique: n(0, 50, 4) }).prefault({}),
  elan: z.object({ max: n(3, 60, 15), jour: n(1, 30, 5), depart: n(1, 30, 6) }).prefault({}),
  valeur: z.object({ base: n(1, 50, 5), /** En plus par rang de l'Académie. */ rang: n(0, 20, 2), max: n(5, 200, 20) }).prefault({}),
  gains: z.object(Object.fromEntries(([...AFFRONTEMENTS, "mission"] as const).map((k) => [k, n(0, 200, GAIN[k])])) as Record<Affrontement | "mission", ReturnType<typeof n>>).prefault({}),
  lois: z.object(Object.fromEntries(LOIS.map((k) => [k, LoiReglage.prefault(DEPART[k])])) as unknown as Record<Loi, z.ZodPrefault<typeof LoiReglage>>).prefault({}),
  /** Affrontements ouverts dès le départ ; les autres s'ouvrent par une règle. */
  ouverts: z.array(z.enum(AFFRONTEMENTS)).default(["duel", "equipe", "territoire", "defense", "mosaique", "capture", "embuscade"]),
  evenements: z.object({ /** Jours entre deux événements ; 0 : aucun. */ rythme: n(0, 30, 3), choix: z.array(z.enum(EVENEMENTS)).default([...EVENEMENTS]) }).prefault({}),
  protection: z.object({ /** Jours sans jouer avant le repos. */ repos: n(1, 30, 4), /** Heures de capture au plus. */ capture: n(1, 72, 12), /** Duels subis par jour, au plus. */ subis: n(1, 20, 2), /** Duels contre la même personne par jour. */ memes: n(1, 10, 1), /** Heures pour répondre à un duel ; passé ce délai, on ne perd rien. */ reponse: n(2, 168, 48), /** Heures d'abri après une défense réussie. */ abri: n(1, 72, 12) }).prefault({}),
  alliances: z.object({ membres: n(2, 20, 5), /** Part des gains rendue à l'alliance, en %. */ partage: n(0, 50, 20), /** Points perdus par qui rompt. */ rupture: n(0, 100, 10), /** Jours d'une alliance ; 0 : jusqu'à ce qu'on la rompe. */ duree: n(0, 60, 0), /** Jours d'une trêve ou d'un partage entre deux joueurs. */ accord: n(1, 30, 5) }).prefault({}),
  missions: z.object({ /** Jours entre deux missions nouvelles. */ rythme: n(1, 14, 2), duree: n(1, 14, 3), choix: z.array(z.enum(MISSIONS)).default([...MISSIONS]), /** Points d'un chantier fini, pour chacun de ceux qui y ont travaillé. */ prime: n(0, 200, 15) }).prefault({}),
  recompenses: z.object({ /** XP : pour avoir joué, par jour joué, pour la victoire, pour la finale. */ base: n(0, 500, 40), jour: n(0, 50, 4), victoire: n(0, 500, 80), roi: n(0, 500, 30) }).prefault({}),
  objectif: n(0, 200, 25), /** Points qui donnent la victoire avant la fin ; 0 : jamais. */ victoire: n(0, 100000, 0), /** Vie du Roi des Fléaux, par participant. */ roi: n(10, 1000, 60),
});
export type Reglages = z.infer<typeof Reglages>;
