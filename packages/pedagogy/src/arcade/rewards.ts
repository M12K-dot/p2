/**
 * Badges et missions liés aux jeux de classe, et noms anglais de toutes les
 * récompenses. Comme le reste du contenu : copiés en base par le seed, puis
 * modifiables par l'administration.
 */
import type { BadgeDef, MissionDef } from "../chapters/eq2-games";
import { ARCADE_PREFIX } from "./prefix";

export const ARCADE_BADGES: BadgeDef[] = [
  { code: "ETOILES_5", name: "Cinq étoiles", description: "Gagne 5 étoiles dans les jeux.", iconKey: "etoile", isTrophy: false, tier: 1, criteria: { type: "stars", count: 5 } },
  { code: "ETOILES_15", name: "Constellation", description: "Gagne 15 étoiles dans les jeux.", iconKey: "constellation", isTrophy: false, tier: 2, criteria: { type: "stars", count: 15 } },
  { code: "ETOILES_30", name: "Ciel étoilé", description: "Gagne 30 étoiles dans les jeux.", iconKey: "constellation", isTrophy: true, tier: 3, criteria: { type: "stars", count: 30 } },
  { code: "SANS_FAUTE_1", name: "Cœurs intacts", description: "Gagne une partie sans perdre de cœur.", iconKey: "coeur", isTrophy: false, tier: 1, criteria: { type: "flawless_wins", count: 1 } },
  { code: "SANS_FAUTE_10", name: "Dix parties parfaites", description: "Gagne 10 parties sans perdre de cœur.", iconKey: "coeur", isTrophy: false, tier: 2, criteria: { type: "flawless_wins", count: 10 } },
  { code: "JOUEUR_15", name: "Grand stratège", description: "Gagne 15 parties.", iconKey: "damier", isTrophy: false, tier: 2, criteria: { type: "games_won", count: 15 } },
  { code: "NIVEAU_10", name: "Niveau 10", description: "Atteins le niveau 10.", iconKey: "echelle", isTrophy: false, tier: 2, criteria: { type: "level", level: 10 } },
  { code: "TROPHEE_BOSS_CLASSE", name: "Champion de la classe", description: "Bats le boss de ta classe.", iconKey: "masque", isTrophy: true, tier: 3, criteria: { type: "boss_won", prefix: ARCADE_PREFIX } },
  { code: "TOURNOI_1", name: "Dernier debout", description: "Gagne un tournoi dans l'arène.", iconKey: "arene", isTrophy: false, tier: 1, criteria: { type: "tournaments_won", count: 1 } },
  { code: "TOURNOI_10", name: "Légende de l'arène", description: "Gagne 10 tournois.", iconKey: "arene", isTrophy: true, tier: 3, criteria: { type: "tournaments_won", count: 10 } },
  { code: "TROPHEE_SUPREME", name: "Champion suprême", description: "Gagne le grand tournoi de la semaine de ta classe.", iconKey: "arene", isTrophy: true, tier: 3, criteria: { type: "tournaments_won", count: 1, weekly: true } },
];

export const ARCADE_MISSIONS: MissionDef[] = [
  { code: "jour-1-etoile", kind: "DAILY", title: "Gagne une nouvelle étoile dans un jeu", criteria: { metric: "stars_earned", target: 1 }, rewardXp: 30 },
  { code: "jour-1-victoire", kind: "DAILY", title: "Gagne une partie", criteria: { metric: "games_won", target: 1 }, rewardXp: 30 },
  { code: "semaine-5-etoiles", kind: "WEEKLY", title: "Défi : 5 nouvelles étoiles cette semaine", criteria: { metric: "stars_earned", target: 5 }, rewardXp: 120 },
  { code: "semaine-1-parfaite", kind: "WEEKLY", title: "Défi : une victoire sans perdre de cœur", criteria: { metric: "flawless_wins", target: 1 }, rewardXp: 80 },
];

/** Anglais : [nom, description] d'un badge, ou [titre] d'une mission. */
export const REWARD_TEXT_EN: Record<string, readonly [name: string, description?: string]> = {
  POINT_DE_DEPART: ["Starting point", "You took the chapter's diagnostic test."],
  PREMIER_PAS: ["First step", "You completed your first lesson."],
  SANS_FILET_10: ["No safety net", "10 correct answers without a hint."],
  SANS_FILET_50: ["No safety net, level 2", "50 correct answers without a hint."],
  PERSEVERANCE: ["Perseverance", "5 times, you got it right just after a mistake on the same skill."],
  SERIE_3: ["Three days in a row", "You worked 3 days in a row."],
  SERIE_7: ["A whole week", "You worked 7 days in a row."],
  MAITRISE_3: ["Three skills mastered", "Three skills are green."],
  JOUEUR_3: ["Strategist", "3 games won."],
  NIVEAU_5: ["Level 5", "You reached level 5."],
  TROPHEE_CHAPITRE: ["Chapter complete", "All 7 lessons of the quadratic equations chapter completed."],
  TROPHEE_MAITRE: ["Master of equations", "All 7 skills of the quadratic equations chapter mastered."],
  TROPHEE_GARDIEN: ["Guardian defeated", "You beat the Guardian of the discriminant."],
  ETOILES_5: ["Five stars", "Win 5 stars in the games."],
  ETOILES_15: ["Constellation", "Win 15 stars in the games."],
  ETOILES_30: ["Starry sky", "Win 30 stars in the games."],
  SANS_FAUTE_1: ["All hearts left", "Win a game without losing a heart."],
  SANS_FAUTE_10: ["Ten perfect games", "Win 10 games without losing a heart."],
  JOUEUR_15: ["Great strategist", "Win 15 games."],
  NIVEAU_10: ["Level 10", "Reach level 10."],
  TROPHEE_BOSS_CLASSE: ["Class champion", "Beat the boss of your class."],
  TOURNOI_1: ["Last one standing", "Win a tournament in the arena."],
  TOURNOI_10: ["Arena legend", "Win 10 tournaments."],
  TROPHEE_SUPREME: ["Supreme champion", "Win your class's big weekly tournament."],
  "jour-5-justes": ["Get 5 exercises right"],
  "jour-3-sans-indice": ["Get 3 exercises right without a hint"],
  "jour-1-lecon": ["Complete a lesson"],
  "jour-1-partie": ["Play a game to the end"],
  "jour-2-competences": ["Practise 2 different skills"],
  "jour-1-etoile": ["Win a new star in a game"],
  "jour-1-victoire": ["Win a game"],
  "semaine-25-justes": ["Challenge: 25 correct answers this week"],
  "semaine-2-victoires": ["Challenge: win 2 games this week"],
  "semaine-15-sans-indice": ["Challenge: 15 correct answers without a hint"],
  "semaine-5-etoiles": ["Challenge: 5 new stars this week"],
  "semaine-1-parfaite": ["Challenge: win a game with all your hearts"],
};
