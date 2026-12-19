/**
 * Moteur adaptatif explicable. Les règles sont des données (table
 * adaptive_rule_sets) modifiables depuis l'administration ; chaque décision
 * renvoie ses raisons en français, affichables à l'élève, au parent et à
 * l'enseignant. Le temps de réponse n'intervient jamais : on récompense la
 * compréhension, pas la vitesse.
 */
import { z } from "zod";
import { ERRORS, type ErrorCode } from "./errors";
import type { Difficulty } from "./generators";

export const AdaptiveRules = z.object({
  version: z.literal(1),
  mastery: z.object({
    /** Poids de la dernière réponse dans la moyenne glissante (0–1). */
    alpha: z.number().min(0.05).max(0.9),
    /** Chaque indice utilisé retire cette part du score de la réponse. */
    hintPenalty: z.number().min(0).max(0.5),
    minAttempts: z.int().min(1).max(20),
    masteredAt: z.number().min(0.5).max(1),
    fragileAt: z.number().min(0).max(0.9),
  }),
  difficulty: z.object({
    /** Maîtrise à partir de laquelle on propose le niveau 2, puis 3. */
    level2At: z.number().min(0).max(1),
    level3At: z.number().min(0).max(1),
  }),
  review: z.object({
    masteredAfterDays: z.int().min(1).max(60),
    fragileAfterDays: z.int().min(0).max(30),
  }),
  unlock: z.object({
    /** Maîtrise minimale de chaque prérequis pour ouvrir une compétence. */
    prerequisiteMastery: z.number().min(0).max(1),
  }),
  remediation: z.object({
    /** Nombre d'occurrences d'une même erreur avant de proposer une révision ciblée. */
    repeatedErrorAt: z.int().min(1).max(10),
    /** Erreur → compétence à retravailler. */
    errorToSkill: z.record(z.string(), z.string()),
  }),
  diagnostic: z.object({
    /** Part du score au diagnostic reprise comme maîtrise de départ (une question ne prouve pas la maîtrise). */
    initialMasteryWeight: z.number().min(0).max(1),
    level2At: z.number().min(0).max(1),
    level3At: z.number().min(0).max(1),
  }),
}).refine((r) => r.mastery.fragileAt < r.mastery.masteredAt && r.difficulty.level2At <= r.difficulty.level3At && r.diagnostic.level2At <= r.diagnostic.level3At, {
  message: "Seuils incohérents : fragile < maîtrisé et niveau 2 ≤ niveau 3",
});
export type AdaptiveRules = z.infer<typeof AdaptiveRules>;

export const DEFAULT_RULES: AdaptiveRules = {
  version: 1,
  mastery: { alpha: 0.35, hintPenalty: 0.15, minAttempts: 3, masteredAt: 0.8, fragileAt: 0.5 },
  difficulty: { level2At: 0.45, level3At: 0.75 },
  review: { masteredAfterDays: 7, fragileAfterDays: 1 },
  unlock: { prerequisiteMastery: 0.6 },
  remediation: {
    repeatedErrorAt: 2,
    errorToSkill: {
      DELTA_SIGN: "EQ2_DISCRIMINANT", SQUARE_OF_NEGATIVE: "EQ2_DISCRIMINANT", FORGOT_SQUARE: "EQ2_DISCRIMINANT", DELTA_FACTOR: "EQ2_DISCRIMINANT",
      SIGN_COEFF: "EQ2_COEFFICIENTS", ORDER_COEFF: "EQ2_COEFFICIENTS", A_ZERO: "EQ2_RECONNAITRE",
      COUNT_RULE: "EQ2_NB_SOLUTIONS", MISSED_ROOTS: "EQ2_NB_SOLUTIONS", ROOTS_WITH_NEGATIVE_DELTA: "EQ2_NB_SOLUTIONS",
    },
  },
  diagnostic: { initialMasteryWeight: 0.6, level2At: 0.4, level3At: 0.75 },
};

export type MasteryStatus = "NOT_STARTED" | "LEARNING" | "FRAGILE" | "MASTERED";
export type SkillState = {
  mastery: number;
  status: MasteryStatus;
  attempts: number;
  correct: number;
  errorCounts: Record<string, number>;
  lastAttemptAt: Date | null;
  nextReviewAt: Date | null;
};
export const emptyState = (): SkillState => ({ mastery: 0, status: "NOT_STARTED", attempts: 0, correct: 0, errorCounts: {}, lastAttemptAt: null, nextReviewAt: null });

const pct = (x: number) => `${Math.round(x * 100)} %`;
const round4 = (x: number) => Math.round(x * 10000) / 10000;
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

function statusFor(m: number, attempts: number, previous: MasteryStatus, r: AdaptiveRules): MasteryStatus {
  if (attempts === 0) return "NOT_STARTED";
  if (attempts >= r.mastery.minAttempts && m >= r.mastery.masteredAt) return "MASTERED";
  if (previous === "MASTERED" || previous === "FRAGILE" || (attempts >= r.mastery.minAttempts && m >= r.mastery.fragileAt)) return "FRAGILE";
  return "LEARNING";
}

/** Met à jour la maîtrise d'une compétence après une réponse notée. */
export function applyAttempt(
  prev: SkillState,
  attempt: { score: number; hintsUsed: number; errorType: string | null; correct: boolean },
  r: AdaptiveRules,
  now: Date,
): { state: SkillState; reasons: string[] } {
  const reasons: string[] = [];
  const hints = Math.max(0, Math.min(10, Math.floor(attempt.hintsUsed)));
  const effective = Math.max(0, Math.min(1, attempt.score)) * (1 - r.mastery.hintPenalty) ** hints;
  if (hints > 0) reasons.push(`${hints} indice${hints > 1 ? "s" : ""} utilisé${hints > 1 ? "s" : ""} : la réponse compte pour ${pct(effective)}.`);
  const mastery = round4((1 - r.mastery.alpha) * prev.mastery + r.mastery.alpha * effective);
  const attempts = prev.attempts + 1;
  const errorCounts = { ...prev.errorCounts };
  if (attempt.errorType) errorCounts[attempt.errorType] = (errorCounts[attempt.errorType] ?? 0) + 1;
  const status = statusFor(mastery, attempts, prev.status, r);
  reasons.push(`Maîtrise : ${pct(prev.mastery)} → ${pct(mastery)}.`);
  if (status !== prev.status) {
    reasons.push(
      status === "MASTERED" ? `Compétence maîtrisée : au moins ${pct(r.mastery.masteredAt)} sur ${r.mastery.minAttempts} réponses ou plus.`
      : status === "FRAGILE" ? (prev.status === "MASTERED" ? "Une erreur récente rend cette compétence fragile : une révision est prévue." : `Compétence en bonne voie (au moins ${pct(r.mastery.fragileAt)}), à consolider.`)
      : "Compétence en cours d'apprentissage.",
    );
  }
  const nextReviewAt = status === "MASTERED" ? addDays(now, r.review.masteredAfterDays) : status === "FRAGILE" ? addDays(now, r.review.fragileAfterDays) : null;
  return {
    state: { mastery, status, attempts, correct: prev.correct + (attempt.correct ? 1 : 0), errorCounts, lastAttemptAt: now, nextReviewAt },
    reasons,
  };
}

export function difficultyFor(state: SkillState, r: AdaptiveRules): { difficulty: Difficulty; reason: string } {
  const m = state.mastery;
  if (m >= r.difficulty.level3At) return { difficulty: 3, reason: `Maîtrise ${pct(m)} ≥ ${pct(r.difficulty.level3At)} : exercices de niveau 3.` };
  if (m >= r.difficulty.level2At) return { difficulty: 2, reason: `Maîtrise ${pct(m)} ≥ ${pct(r.difficulty.level2At)} : exercices de niveau 2.` };
  return { difficulty: 1, reason: state.attempts === 0 ? "Première découverte : on commence au niveau 1." : `Maîtrise ${pct(m)} : on consolide au niveau 1.` };
}

export type SkillNode = { code: string; name: string; order: number; prerequisites: string[] };

export function unlockState(skill: SkillNode, states: Map<string, SkillState>, all: SkillNode[], r: AdaptiveRules): { unlocked: boolean; reason: string } {
  const missing = skill.prerequisites.filter((p) => {
    const s = states.get(p);
    return !s || (s.status !== "MASTERED" && s.mastery < r.unlock.prerequisiteMastery);
  });
  if (missing.length === 0) return { unlocked: true, reason: skill.prerequisites.length ? "Prérequis acquis." : "Aucun prérequis." };
  const names = missing.map((c) => all.find((s) => s.code === c)?.name ?? c);
  return { unlocked: false, reason: `À débloquer : atteins ${pct(r.unlock.prerequisiteMastery)} de maîtrise en ${names.join(", ")}.` };
}

export type Recommendation = {
  kind: "review" | "remediation" | "learn" | "practice" | "done";
  skill: string | null;
  difficulty: Difficulty;
  reasons: string[];
};

/** Prochaine activité conseillée, avec ses raisons. */
export function recommend(skills: SkillNode[], states: Map<string, SkillState>, r: AdaptiveRules, now: Date): Recommendation {
  const sorted = [...skills].sort((a, b) => a.order - b.order);
  const st = (c: string) => states.get(c) ?? emptyState();
  const name = (c: string) => skills.find((s) => s.code === c)?.name ?? c;

  // 1. Erreur qui se répète : on retravaille la compétence en cause.
  for (const s of sorted) {
    const state = st(s.code);
    if (state.status === "MASTERED" || state.status === "NOT_STARTED") continue;
    const [top, count] = Object.entries(state.errorCounts).sort((a, b) => b[1] - a[1])[0] ?? [];
    const target = top ? r.remediation.errorToSkill[top] : undefined;
    if (top && count! >= r.remediation.repeatedErrorAt && target && target !== s.code && skills.some((k) => k.code === target) && st(target).status !== "MASTERED") {
      const label = top in ERRORS ? ERRORS[top as ErrorCode].label.toLowerCase() : top;
      return { kind: "remediation", skill: target, difficulty: difficultyFor(st(target), r).difficulty, reasons: [`Erreur répétée ${count} fois en « ${s.name} » : ${label}.`, `On revoit d'abord « ${name(target)} ».`] };
    }
  }
  // 2. Révisions arrivées à échéance (fragiles d'abord).
  const due = sorted.filter((s) => { const x = st(s.code); return x.nextReviewAt !== null && x.nextReviewAt <= now; })
    .sort((a, b) => (st(a.code).status === "FRAGILE" ? 0 : 1) - (st(b.code).status === "FRAGILE" ? 0 : 1));
  if (due.length) {
    const s = due[0]!, x = st(s.code);
    return { kind: "review", skill: s.code, difficulty: difficultyFor(x, r).difficulty, reasons: [x.status === "FRAGILE" ? `« ${s.name} » est fragile : révision prévue.` : `Révision espacée de « ${s.name} » pour ne pas oublier.`] };
  }
  // 3. Première compétence ouverte et non maîtrisée.
  for (const s of sorted) {
    const x = st(s.code);
    if (x.status === "MASTERED") continue;
    const u = unlockState(s, states, skills, r);
    if (!u.unlocked) continue;
    const d = difficultyFor(x, r);
    return { kind: x.attempts === 0 ? "learn" : "practice", skill: s.code, difficulty: d.difficulty, reasons: [x.attempts === 0 ? `Prochaine étape du chapitre : « ${s.name} ».` : `« ${s.name} » n'est pas encore maîtrisée (${pct(x.mastery)}).`, d.reason] };
  }
  return { kind: "done", skill: null, difficulty: 3, reasons: ["Toutes les compétences ouvertes sont maîtrisées. Place aux défis et au Boss."] };
}

/** Résultat du diagnostic initial : niveau de départ et maîtrise initiale par compétence. */
export function diagnose(items: { skill: string; score: number }[], r: AdaptiveRules): {
  score: number; skillScores: Record<string, number>; startLevel: Difficulty; initialMastery: Record<string, number>; reasons: string[];
} {
  if (items.length === 0) throw new Error("diagnostic vide");
  const by = new Map<string, number[]>();
  for (const it of items) by.set(it.skill, [...(by.get(it.skill) ?? []), Math.max(0, Math.min(1, it.score))]);
  const skillScores = Object.fromEntries([...by].map(([k, v]) => [k, round4(v.reduce((a, b) => a + b, 0) / v.length)]));
  const score = round4(items.reduce((a, b) => a + Math.max(0, Math.min(1, b.score)), 0) / items.length);
  const startLevel: Difficulty = score >= r.diagnostic.level3At ? 3 : score >= r.diagnostic.level2At ? 2 : 1;
  const initialMastery = Object.fromEntries(Object.entries(skillScores).map(([k, v]) => [k, round4(v * r.diagnostic.initialMasteryWeight)]));
  const strong = Object.entries(skillScores).filter(([, v]) => v >= 0.99).length;
  const weak = Object.entries(skillScores).filter(([, v]) => v < 0.5).length;
  return {
    score, skillScores, startLevel, initialMastery,
    reasons: [
      `Score : ${pct(score)} sur ${items.length} questions.`,
      `Niveau de départ ${startLevel} (seuils : niveau 2 dès ${pct(r.diagnostic.level2At)}, niveau 3 dès ${pct(r.diagnostic.level3At)}).`,
      `${strong} compétence${strong > 1 ? "s" : ""} réussie${strong > 1 ? "s" : ""}, ${weak} à travailler en priorité.`,
      "Le diagnostic donne un point de départ ; la maîtrise se confirme ensuite en exercice.",
    ],
  };
}
