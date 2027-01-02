import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { difficultyFor, generate, isArcadeKey, type Difficulty } from "@p2/pedagogy";
import { alternate, mixPick, type WayLesson } from "@/lib/memo-ways";
import { accessFor, benefitsOf, quotaMessage, QuotaExceeded } from "@/server/billing/entitlements";
import { SCIENCE_SUBJECTS } from "@/server/billing/benefits";
import { asUser, system } from "../db";
import { BenefitLockedError, LearningError, forStudent, instanceOf, loadRules, toState, viewOf, type ExerciseView } from "../learning/service";
import { signTicket } from "../learning/token";
import { memoBook, type MemoBook } from "./service";

/**
 * Les cinq façons de mieux retenir : tout part du carnet de l'élève (memoBook),
 * donc des seules leçons publiées de sa classe et de sa série. Rien ici ne dépend
 * de la matière : une leçon avec des cartes entre d'elle-même dans les activités.
 */
export const lessonsOf = (book: Pick<MemoBook, "chapters">): WayLesson[] =>
  book.chapters.flatMap((c) => c.skills.map((k) => ({ id: k.id, name: k.name, chapter: c.title, slug: c.slug, tips: k.tips, cards: k.cards, due: k.due, mastery: k.mastery, lesson: k.lesson })));

/** Une méthode à poser sur le chemin : un exemple pour apprendre l'ordre, un second, avec d'autres nombres, pour le retrouver. */
export type Route = { method: string | null; learn: { goal: string; lines: string[] }; replay: { goal: string; lines: string[] } };
export function routeOf(id: string, lang: "fr" | "en", seed = randomInt(1, 1_000_000)): Route | null {
  const key = `etapes-${id}.${lang}.v1`;
  if (!isArcadeKey(key)) return null;
  // niveau 1 : au programme de toutes les classes qui travaillent la compétence
  const make = (s: number) => { const g = generate(key, s, 1); return { goal: g.statement, lines: g.solution, hint: g.hints[0] ?? null }; };
  const a = make(seed);
  let b = make(seed + 1);
  for (let k = 2; k < 30 && (b.goal === a.goal || b.lines.length !== a.lines.length); k++) b = make(seed + k);
  return { method: a.hint, learn: { goal: a.goal, lines: a.lines }, replay: { goal: b.goal, lines: b.lines } };
}

export const MIX_SIZE = 6;
export type MixItem = { lesson: string; name: string; slug: string; exercise: ExerciseView };

/**
 * Six exercices de deux ou trois leçons, jamais deux fois la même de suite. Chacun
 * porte un jeton signé pour cet élève et se corrige comme un exercice de leçon :
 * maîtrise, XP et offre gratuite suivent les mêmes règles.
 */
export async function startMix(userId: string, wanted: readonly string[]): Promise<MixItem[]> {
  const book = await memoBook(userId), all = lessonsOf(book);
  const open = await benefitsOf(system("droits d'accès de l'élève connecté"), userId);
  if (!open.has("memo_melange")) throw new BenefitLockedError("memo_melange", book.lang);
  const closed = new Set(open.has("sciences") ? [] : book.chapters.filter((c) => SCIENCE_SUBJECTS.has(c.subject)).map((c) => c.slug));
  const picked = wanted.length ? [...new Set(wanted)].map((id) => all.find((l) => l.id === id)) : mixPick(all.filter((l) => !closed.has(l.slug)));
  // une leçon d'une autre classe, ou inventée, n'entre pas dans le mélange
  if (picked.some((l) => !l)) throw new LearningError(403, book.lang === "en" ? "This lesson is not in your class programme." : "Cette leçon n'est pas au programme de ta classe.");
  const lessons = picked as WayLesson[];
  if (lessons.some((l) => closed.has(l.slug))) throw new BenefitLockedError("sciences", book.lang);
  if (lessons.length < 2 || lessons.length > 3) throw new LearningError(422, book.lang === "en" ? "Choose two or three lessons." : "Choisis deux ou trois leçons.");

  const access = await accessFor(system("droits d'accès de l'élève connecté"), userId);
  if (!access.premium && access.remaining === 0) throw new LearningError(402, quotaMessage(new QuotaExceeded(access.limit, access.resetAt, access.subscribed), book.lang));
  const total = access.premium ? MIX_SIZE : Math.min(MIX_SIZE, access.remaining);

  const keys = lessons.map((l) => `${l.id}.${book.lang}.v1`), rules = await loadRules();
  const { rows, progress } = await asUser(userId, async (tx) => {
    const student = await tx.student.findUniqueOrThrow({ where: { userId }, select: { academicLevelId: true, trackId: true } });
    const rows = await tx.exercise.findMany({ where: { status: "PUBLISHED", generator: { in: keys }, chapter: { status: "PUBLISHED", ...forStudent(student) } }, orderBy: [{ difficulty: "asc" }, { id: "asc" }] });
    const progress = await tx.learningProgress.findMany({ where: { studentId: userId, skillId: { in: [...new Set(rows.map((r) => r.skillId))] } } });
    return { rows, progress };
  });
  return alternate(lessons.length, total).flatMap((k) => {
    const l = lessons[k]!, mine = rows.filter((r) => r.generator === keys[k]);
    if (!mine.length) return [];
    const wantedLevel = difficultyFor(toState(progress.find((p) => p.skillId === mine[0]!.skillId)), rules).difficulty;
    // la difficulté reste celle d'un exercice publié : une classe plafonnée au niveau 2 ne reçoit jamais de niveau 3
    const row = mine.reduce((best, r) => (Math.abs(r.difficulty - wantedLevel) < Math.abs(best.difficulty - wantedLevel) ? r : best));
    const seed = randomInt(1, 2 ** 31), d = row.difficulty as Difficulty;
    const token = signTicket({ u: userId, e: row.id, ev: row.version, s: seed, d, c: "PRACTICE", x: null, n: randomBytes(12).toString("base64url") });
    return [{ lesson: l.id, name: l.name, slug: l.slug, exercise: viewOf(token, instanceOf(row, seed, d)) }];
  });
}
