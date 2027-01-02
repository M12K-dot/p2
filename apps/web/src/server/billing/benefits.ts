/**
 * Avantages que P2 sait vraiment ouvrir ou fermer. Chaque clé est contrôlée
 * côté serveur à l'endroit indiqué par `enforcedIn` : une clé sans contrôle
 * n'a pas sa place ici, ni donc à l'écran.
 *
 * - `free` : ouvert à tous tant que l'administration n'en décide pas autrement.
 *   Un avantage gratuit ne devient payant que par un choix enregistré.
 * - `live: false` : fonction pas encore en ligne. Elle n'apparaît nulle part,
 *   mais Premium l'aura d'office. Passer à `true` à sa mise en ligne.
 *
 * Pour en contrôler un : `await requireBenefit(userId, "epreuve", lang)` de
 * learning/service.ts (lève une 402), ou `hasBenefit(db, userId, "epreuve")`
 * de entitlements.ts pour un simple test.
 */
export type BenefitDef = { label: string; labelEn: string; hint: string; free: boolean; live: boolean; enforcedIn: string };

export const BENEFITS = {
  jeux_niveau3: {
    label: "Niveau 3 des jeux", labelEn: "Level 3 games", hint: "Lancer une partie au niveau le plus difficile.",
    free: true, live: true, enforcedIn: "games/service.ts startGame",
  },
  boss: {
    label: "Combats de boss", labelEn: "Boss battles", hint: "Affronter un boss de chapitre ou de classe.",
    free: true, live: true, enforcedIn: "games/service.ts startGame",
  },
  memo_melange: {
    label: "Mélanges du carnet mémo", labelEn: "Memo mixes", hint: "Six exercices tirés de deux ou trois leçons.",
    free: true, live: true, enforcedIn: "memo/ways.ts startMix",
  },
  sciences: {
    label: "Exercices et jeux de physique et de chimie", labelEn: "Physics and chemistry exercises and games", hint: "S'exercer et jouer dans ces deux matières.",
    free: true, live: true, enforcedIn: "learning/service.ts startLessonExercise, games/service.ts startGame, memo/ways.ts startMix, univers/service.ts poolFor",
  },
  epreuve: {
    label: "S'entraîner à partir de sa propre épreuve", labelEn: "Training from your own exam paper", hint: "L'élève ajoute une épreuve et P2 le prépare dessus.",
    free: false, live: true, enforcedIn: "epreuve/service.ts allowed (dépôt, corrigé, exercices, épreuve blanche)",
  },
} as const satisfies Record<string, BenefitDef>;

export type BenefitKey = keyof typeof BENEFITS;
export const BENEFIT_KEYS = Object.keys(BENEFITS) as BenefitKey[];
/** Ceux qui agissent aujourd'hui, donc les seuls à montrer et à régler. */
export const LIVE_BENEFITS = BENEFIT_KEYS.filter((k) => BENEFITS[k].live);

/** Matières couvertes par l'avantage « sciences ». */
export const SCIENCE_SUBJECTS: ReadonlySet<string> = new Set(["PHYSICS", "CHEMISTRY", "PCT"]);

export const FREE_BENEFITS_KEY = "billing.freeBenefits";
export const MAX_DAILY = 1000;

const isMap = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Lit un réglage enregistré. Une clé jamais réglée garde sa valeur d'origine : rien ne se ferme par oubli. */
export function readBenefits(raw: unknown): Set<BenefitKey> {
  const m = isMap(raw) ? raw : {};
  return new Set(BENEFIT_KEYS.filter((k) => (typeof m[k] === "boolean" ? m[k] : BENEFITS[k].free)));
}

/** Activités par jour d'une formule ; null : sans limite (cas de toutes les formules jusqu'ici). */
export function readDaily(quotas: unknown): number | null {
  const n = isMap(quotas) ? quotas.activites : null;
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= MAX_DAILY ? n : null;
}

/** Ce qu'ouvre une formule. Premium a tout, y compris les avantages ajoutés plus tard. */
export type Offer = { benefits: Set<BenefitKey>; daily: number | null };
export function offerOf(plan: { isPremium: boolean; features: unknown; quotas: unknown }): Offer {
  return plan.isPremium ? { benefits: new Set(BENEFIT_KEYS), daily: null } : { benefits: readBenefits(plan.features), daily: readDaily(plan.quotas) };
}

export const maxDaily = (a: number | null, b: number | null) => (a === null || b === null ? null : Math.max(a, b));
export const mergeOffers = (a: Offer, b: Offer): Offer => ({ benefits: new Set([...a.benefits, ...b.benefits]), daily: maxDaily(a.daily, b.daily) });

/**
 * Ce qu'un client a payé, gardé avec son abonnement : retirer ensuite un
 * avantage de la formule ne le lui enlève pas avant la fin de sa période.
 */
export const freezeOffer = (o: Offer) => ({ benefits: [...o.benefits], daily: o.daily });
export function thawOffer(raw: unknown): Offer | null {
  if (!isMap(raw) || !Array.isArray(raw.benefits)) return null;
  const known = raw.benefits.filter((k): k is BenefitKey => typeof k === "string" && k in BENEFITS);
  return { benefits: new Set(known), daily: raw.daily === null ? null : readDaily({ activites: raw.daily }) ?? 0 };
}
