/**
 * Jeux, Boss Battle, badges et missions du chapitre « Équations du second degré ».
 * Ces données sont copiées en base par le seed et restent modifiables par
 * l'administration : le code ne les relit pas après coup.
 */
import type { GameRules } from "../games";
import type { BadgeCriteria, MissionCriteria } from "../rewards";

export type GameDef = {
  code: string;
  name: string;
  /** Une phrase pour l'élève : ce qu'on fait et ce qu'on travaille. */
  pitch: string;
  /** Leçons à terminer avant de pouvoir jouer (slugs). */
  unlockAfter: string[];
  /** Thème visuel de la scène Phaser. */
  scene: "portes" | "loupe" | "paires" | "forge" | "boss";
  rules: GameRules;
  boss?: { name: string; rewardXp: number; rewardBadge: string; phases: { label: string; from: number }[] };
};

export const GAMES: GameDef[] = [
  {
    code: "paires-solutions",
    name: "Les paires de solutions",
    pitch: "Associe chaque équation au bon nombre de solutions, sans rien calculer en entier : le signe de Δ suffit.",
    unlockAfter: ["nombre-de-solutions"],
    scene: "paires",
    rules: {
      version: 1, mechanic: "MATCH_PAIRS", lives: 2, passScore: 0.6, winAccuracy: 0.7,
      rounds: [
        { generator: "paires.v1", label: "Plateau 1" },
        { generator: "paires.v1", label: "Plateau 2" },
        { generator: "paires.v1", label: "Plateau 3" },
      ],
    },
  },
  {
    code: "chasse-erreur",
    name: "Chasse à l'erreur",
    pitch: "Un élève a résolu l'équation et s'est trompé une fois. Trouve la ligne fausse.",
    unlockAfter: ["racines"],
    scene: "loupe",
    rules: {
      version: 1, mechanic: "FIX_THE_ERROR", lives: 2, passScore: 1, winAccuracy: 0.75,
      rounds: [
        { generator: "erreur.v1", difficulty: 1, label: "Copie 1" },
        { generator: "erreur.v1", difficulty: 2, label: "Copie 2" },
        { generator: "erreur.v1", difficulty: 2, label: "Copie 3" },
        { generator: "erreur.v1", difficulty: 3, label: "Copie 4" },
      ],
    },
  },
  {
    code: "forge-formule",
    name: "La forge à formules",
    pitch: "Remplis chaque pièce de la formule (−b, Δ, 2a) puis assemble les racines.",
    unlockAfter: ["racines"],
    scene: "forge",
    rules: {
      version: 1, mechanic: "COMPLETE_FORMULA", lives: 2, passScore: 0.5, winAccuracy: 0.7,
      rounds: [
        { generator: "formule.v1", difficulty: 1, label: "Moule 1" },
        { generator: "formule.v1", difficulty: 2, label: "Moule 2" },
        { generator: "formule.v1", difficulty: 3, label: "Moule 3" },
      ],
    },
  },
  {
    code: "cinq-portes",
    name: "Les cinq portes",
    pitch: "Chaque porte s'ouvre sur une étape de la résolution : coefficients, Δ, nombre de solutions, racines, problème.",
    unlockAfter: ["problemes"],
    scene: "portes",
    rules: {
      version: 1, mechanic: "DOOR_SEQUENCE", lives: 3, passScore: 0.5, winAccuracy: 0.6,
      rounds: [
        { generator: "coefficients.v1", label: "Porte 1 : les coefficients" },
        { generator: "discriminant.v1", label: "Porte 2 : le discriminant" },
        { generator: "nombre-solutions.v1", label: "Porte 3 : combien de solutions ?" },
        { generator: "racines.v1", label: "Porte 4 : les racines" },
        { generator: "probleme.v1", label: "Porte 5 : le problème" },
      ],
    },
  },
  {
    code: "gardien-discriminant",
    name: "Le Gardien du discriminant",
    pitch: "Le boss du chapitre. Chaque bonne réponse lui retire des points de vie ; une erreur te coûte un cœur.",
    unlockAfter: ["comprendre", "coefficients", "discriminant", "nombre-de-solutions", "racines", "problemes"],
    scene: "boss",
    rules: {
      version: 1, mechanic: "BOSS_BATTLE", lives: 3, passScore: 0.5, winAccuracy: 0,
      rounds: [
        { generator: "coefficients.v1", difficulty: 2, label: "Il te teste : les coefficients" },
        { generator: "discriminant.v1", label: "Il se protège : le discriminant" },
        { generator: "nombre-solutions.v1", label: "Il se dédouble : combien de solutions ?" },
        { generator: "racines.v1", label: "Il charge : les racines" },
        { generator: "probleme.v1", label: "Dernier assaut : le problème" },
      ],
      boss: {
        maxHp: 100,
        damage: [15, 20, 20, 25, 25],
        extraRounds: [
          { generator: "racines.v1", difficulty: 3, label: "Il résiste : racines irrationnelles" },
          { generator: "complexe.v1", label: "Il se transforme : équation à ramener" },
          { generator: "discriminant.v1", difficulty: 3, label: "Il se protège encore" },
        ],
        maxRounds: 8,
      },
    },
    boss: {
      name: "Le Gardien du discriminant",
      rewardXp: 150,
      rewardBadge: "TROPHEE_GARDIEN",
      phases: [{ label: "Bouclier", from: 100 }, { label: "Colère", from: 60 }, { label: "Dernier souffle", from: 25 }],
    },
  },
];

export type BadgeDef = { code: string; name: string; description: string; iconKey: string; isTrophy: boolean; tier: number; criteria: BadgeCriteria };

export const BADGES: BadgeDef[] = [
  { code: "POINT_DE_DEPART", name: "Point de départ", description: "Tu as fait le diagnostic du chapitre.", iconKey: "boussole", isTrophy: false, tier: 1, criteria: { type: "diagnostic_done" } },
  { code: "PREMIER_PAS", name: "Premier pas", description: "Tu as terminé ta première leçon.", iconKey: "pas", isTrophy: false, tier: 1, criteria: { type: "lessons_completed", count: 1 } },
  { code: "SANS_FILET_10", name: "Sans filet", description: "10 réponses justes sans indice.", iconKey: "funambule", isTrophy: false, tier: 1, criteria: { type: "no_hint_correct", count: 10 } },
  { code: "SANS_FILET_50", name: "Sans filet, niveau 2", description: "50 réponses justes sans indice.", iconKey: "funambule", isTrophy: false, tier: 2, criteria: { type: "no_hint_correct", count: 50 } },
  { code: "PERSEVERANCE", name: "Persévérance", description: "5 fois, tu as réussi juste après t'être trompé sur la même compétence.", iconKey: "baobab", isTrophy: false, tier: 1, criteria: { type: "comebacks", count: 5 } },
  { code: "SERIE_3", name: "Trois jours de suite", description: "Tu as travaillé 3 jours d'affilée.", iconKey: "flamme", isTrophy: false, tier: 1, criteria: { type: "streak", days: 3 } },
  { code: "SERIE_7", name: "Une semaine entière", description: "Tu as travaillé 7 jours d'affilée.", iconKey: "flamme", isTrophy: false, tier: 2, criteria: { type: "streak", days: 7 } },
  { code: "MAITRISE_3", name: "Trois compétences maîtrisées", description: "Trois compétences au vert.", iconKey: "etoile", isTrophy: false, tier: 1, criteria: { type: "skills_mastered", count: 3 } },
  { code: "JOUEUR_3", name: "Stratège", description: "3 parties gagnées.", iconKey: "damier", isTrophy: false, tier: 1, criteria: { type: "games_won", count: 3 } },
  { code: "NIVEAU_5", name: "Niveau 5", description: "Tu as atteint le niveau 5.", iconKey: "echelle", isTrophy: false, tier: 1, criteria: { type: "level", level: 5 } },
  { code: "TROPHEE_CHAPITRE", name: "Chapitre bouclé", description: "Les 7 leçons du chapitre terminées.", iconKey: "coupe", isTrophy: true, tier: 3, criteria: { type: "lessons_completed", count: 7, chapter: "equations-second-degre" } },
  { code: "TROPHEE_MAITRE", name: "Maître des équations", description: "Les 7 compétences du chapitre maîtrisées.", iconKey: "couronne", isTrophy: true, tier: 3, criteria: { type: "skills_mastered", count: 7, chapter: "equations-second-degre" } },
  { code: "TROPHEE_GARDIEN", name: "Vainqueur du Gardien", description: "Tu as battu le Gardien du discriminant.", iconKey: "bouclier", isTrophy: true, tier: 3, criteria: { type: "boss_won", game: "gardien-discriminant" } },
];

export type MissionDef = { code: string; kind: "DAILY" | "WEEKLY"; title: string; criteria: MissionCriteria; rewardXp: number };

/** Réserve de missions du jour (3 tirées chaque jour) et défis de la semaine (tous actifs). */
export const MISSIONS: MissionDef[] = [
  { code: "jour-5-justes", kind: "DAILY", title: "Réussis 5 exercices", criteria: { metric: "correct_answers", target: 5 }, rewardXp: 30 },
  { code: "jour-3-sans-indice", kind: "DAILY", title: "Réussis 3 exercices sans indice", criteria: { metric: "no_hint_correct", target: 3 }, rewardXp: 30 },
  { code: "jour-1-lecon", kind: "DAILY", title: "Termine une leçon", criteria: { metric: "lessons_completed", target: 1 }, rewardXp: 40 },
  { code: "jour-1-partie", kind: "DAILY", title: "Joue une partie jusqu'au bout", criteria: { metric: "games_played", target: 1 }, rewardXp: 20 },
  { code: "jour-2-competences", kind: "DAILY", title: "Travaille 2 compétences différentes", criteria: { metric: "skills_practiced", target: 2 }, rewardXp: 25 },
  { code: "semaine-25-justes", kind: "WEEKLY", title: "Défi : 25 réponses justes cette semaine", criteria: { metric: "correct_answers", target: 25 }, rewardXp: 100 },
  { code: "semaine-2-victoires", kind: "WEEKLY", title: "Défi : gagne 2 parties cette semaine", criteria: { metric: "games_won", target: 2 }, rewardXp: 80 },
  { code: "semaine-15-sans-indice", kind: "WEEKLY", title: "Défi : 15 réponses justes sans indice", criteria: { metric: "no_hint_correct", target: 15 }, rewardXp: 90 },
];
