import "server-only";
import { LearningError } from "../learning/service";
import type { Review } from "../learning/review";
import type { Tx } from "@p2/db";
import { RuleError, cartes, localeOfGenerator, type Engine, type Verdict } from "@p2/pedagogy";
import { topicsOf, type Basket, type Place, type Question } from "./basket";

/** Les Cent Cartes, côté serveur : le paquet d'une partie, la correction d'un défi, et ce qu'on en montre. */
type Lang = "fr" | "en";
type Rows = Omit<Question, "seed" | "copy" | "defi" | "revu" | "justes">[];

/** Le paquet : d'abord les chapitres choisis, puis leurs matières, puis toute la classe s'il manque des cartes. */
export async function paquetPour(b: Basket, besoin: cartes.Besoin, seed: number, lire: (b: Basket) => Promise<Rows>): Promise<cartes.Paquet> {
  const cercles = [await lire(b)];
  if (b.chapters.length) { const subjects = b.subjects.length ? b.subjects : [...new Set(cercles[0]!.map((r) => r.subject))]; cercles.push(await lire({ ...b, chapters: [], subjects })); }
  if (b.chapters.length || b.subjects.length) cercles.push(await lire({ ...b, chapters: [], subjects: [] }));
  return cartes.faisPaquet(cercles, besoin, seed, b.difficulty);
}
/** La classe a-t-elle assez de cartes justes pour ce mode ? On le dit avant d'ouvrir, et avant de compter une partie du jour. */
export async function exigeCartes(e: Engine, pool: Parameters<typeof topicsOf>[0] & { rows: Rows }, basket: Basket, o: { short: boolean; variant: string }, lang: Lang = "fr"): Promise<void> {
  if (!e.cartes) return; const rules = e.rules.parse({}), n = Math.max(e.seats.min, e.seats.fill, 2), sujets = (b: Basket) => topicsOf(pool, b, { whole: false, withShapes: false });
  const paquet = await paquetPour(basket, e.cartes({ rules, short: o.short, seats: n }), 1, async (b) => { const ids = new Set(sujets(b).map((t) => t.id)); return pool.rows.filter((r) => ids.has(`c:${r.chapterId}`) || ids.has(`s:${r.subject}`)); });
  try { e.setup({ seed: 1, seats: Array.from({ length: n }, (_, i) => ({ bot: i > 0, skill: 0.6, team: e.teams ? i % 2 : 0 })), topics: sujets(basket), rules, difficulty: basket.difficulty, variant: o.variant || e.variants[0]!, short: o.short, week: 0, paquet, calme: false }); }
  catch (x) { if (x instanceof RuleError && x.code === "sans-sujet") throw new LearningError(409, lang === "en" ? "This class doesn't have enough cards for this mode yet. Pick another mode." : "Cette classe n'a pas encore assez de cartes pour ce mode. Prends un autre mode."); throw x; }
}
const ouvert = (q: Question, at: Date) => [q.defi!, at.getTime(), q.revu ?? null] as const;

/** Corrige un défi. Répondre pendant que les cartes sont encore montrées est refusé : ce serait les lire. */
export function juger(q: Question, at: Date, value: unknown, now: Date, lang: Lang): (Verdict & { justes: boolean[] }) | { status: "unreadable"; message: string } {
  const en = lang === "en" || localeOfGenerator(q.generator) === "en";
  if (q.defi!.regard && cartes.finRegard(...ouvert(q, at)) > now.getTime() + 250) throw new LearningError(409, lang === "en" ? "Look at the cards first." : "Regarde d'abord les cartes.");
  return cartes.juge(q.defi!, value, en) ?? { status: "unreadable", message: en ? "Touch the cards first." : "Touche d'abord les cartes." };
}
/** Ce que le moteur reçoit en plus d'une réussite : le temps de réponse, et les cartes justes. */
export function coupDeCartes(row: { question: unknown; createdAt: Date; answeredAt: Date | null }): { ms?: number; justes?: boolean[] } {
  const q = row.question as Question | null; if (!q?.defi || !row.answeredAt) return {};
  return { ms: cartes.tempsDe(...ouvert(q, row.createdAt), row.answeredAt.getTime()), ...(q.justes ? { justes: q.justes } : {}) };
}
/** La correction affichée : chaque lecture avec sa carte, puis un indice de la leçon. */
export const revueDe = (q: Question, lang: Lang): { solution: string[]; review: Review } => { const en = lang === "en" || localeOfGenerator(q.generator) === "en", t = q.defi!.retenir[0]; return { solution: q.defi!.correction, review: { options: null, memo: t ? { kind: "indice", label: en ? "For next time" : "Pour la prochaine fois", text: t } : null } }; };
/** L'exercice d'où vient la carte est-il au programme de cet élève ? */
export async function aLui(tx: Tx, userId: string, q: Question, pool: (tx: Tx, userId: string, p: Place) => Promise<{ rows: Rows }>): Promise<boolean> {
  const st = await tx.student.findUnique({ where: { userId }, select: { academicLevelId: true, trackId: true } });
  return !!st?.academicLevelId && (await pool(tx, userId, { academicLevelId: st.academicLevelId, trackId: st.trackId })).rows.some((r) => r.exerciseId === q.exerciseId);
}
export function vueDe(q: Question | null, at: Date, now: Date, engine: unknown): { defi?: cartes.DefiView; large?: true; calme?: true } {
  const e = engine as { paquet?: { large: boolean }; calme?: boolean } | null | undefined;
  return { ...(q?.defi ? { defi: cartes.montre(...ouvert(q, at), now.getTime()) } : {}), ...(e?.paquet?.large ? { large: true } : {}), ...(e?.paquet && e.calme ? { calme: true } : {}) };
}

/** Ce qu'on répond quand un choix n'est pas permis. Français, anglais. */
export const REFUS_CARTES: Record<string, [string, string]> = {
  "regard-fixe": ["Ici, tout le monde regarde le même temps.", "Here, everyone looks for the same time."],
  "plus-de-sable": ["Ton sablier n'a plus assez de sable pour ce regard.", "Your hourglass doesn't have enough sand for that look."],
  "etendard-tombe": ["Cet étendard est déjà tombé : vises-en un autre.", "That banner has already fallen: aim at another."],
  "natte-vide": ["Cette natte est vide : assieds-toi à une autre.", "That mat is empty: sit at another one."],
};
