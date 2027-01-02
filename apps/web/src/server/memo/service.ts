import "server-only";
import { MEMO_KINDS, askOf, baseOfKey, cardId, cardText, fondNote, isExtraChapter, isShort, MEMOS, SKILL_NAMES, isMemoChapter, memoOf, tipText, type BaseName, type MemoKind } from "@p2/pedagogy";
import type { FlashCard } from "@/lib/leitner";
import { asUser } from "../db";
import { LearningError, forStudent } from "../learning/service";

/**
 * Carnet mémo : techniques et cartes à savoir par cœur, pour les seules
 * compétences des chapitres publiés de la classe et de la série de l'élève.
 * Les cartes ne donnent aucune réponse d'exercice : ce sont des faits de cours.
 */
type Lang = "fr" | "en";
export type MemoTipText = { kind: MemoKind; label: string; text: string };
/** La leçon qui enseigne la compétence. Fermée : le lien mène au chapitre, où l'élève voit ce qu'il doit valider avant. */
export type MemoLesson = { href: string; title: string; open: boolean };
export type MemoSkill = { id: BaseName; name: string; tips: MemoTipText[]; cards: FlashCard[]; due: boolean; mastery: number | null; lesson: MemoLesson | null };
export type MemoChapter = { slug: string; title: string; subject: string; lessons: number; skills: MemoSkill[] };
export type MemoBook = { lang: Lang; chapters: MemoChapter[]; due: MemoSkill[]; cards: number; hasGames: boolean };

export function memoSkill(id: BaseName, lang: Lang, full = false): Pick<MemoSkill, "id" | "name" | "tips" | "cards"> {
  const m = memoOf(id, !full), name = SKILL_NAMES[id][lang === "en" ? 1 : 0], ask = askOf(id, lang);
  // avant, une carte était rangée par sa place dans memos.ts : on garde ce numéro pour reprendre les révisions
  const { cards, plus } = MEMOS[id], place = [...cards, ...(full ? plus?.cards ?? [] : [])];
  return {
    id, name,
    tips: m.tips.map((t) => ({ kind: t[0], label: MEMO_KINDS[t[0]][lang === "en" ? 1 : 0], text: tipText(t, lang) })),
    cards: m.cards.map((c, i) => {
      const [q, a] = cardText(c, lang), at = place.indexOf(c), note = fondNote(c, lang), short = isShort(c);
      return {
        id: cardId(id, c), skill: name, of: id, q, a, short, ask: short ? ask : note?.kind === "p" ? note.label : null, tip: tipText(m.tips[i % m.tips.length]!, lang),
        ...(note ? { kind: note.kind, label: note.label, why: note.why } : {}), ...(at < 0 ? {} : { old: `${id}.${at}` }),
      };
      // le sens d'abord, puis ce qu'il faut savoir, l'emploi, l'exemple, et l'erreur à repérer une fois la règle connue
    }).sort((x, y) => RANK[x.kind ?? "f"] - RANK[y.kind ?? "f"]),
  };
}

const RANK = { s: 0, f: 1, q: 2, e: 3, p: 4 } as const;

const langOfKey = (k: string): Lang => (k.includes(".en.") ? "en" : "fr");

export async function memoBook(userId: string, now = new Date()): Promise<MemoBook> {
  return asUser(userId, async (tx) => {
    const student = await tx.student.findUnique({ where: { userId }, select: { academicLevelId: true, trackId: true } });
    if (!student) throw new LearningError(403, "Réservé aux élèves.");
    const chapters = !student.academicLevelId ? [] : await tx.chapter.findMany({
      // la physique, la chimie, les sciences, les matières de lettres et les leçons du primaire n'ont pas de cartes mémo : inutile de lire leurs milliers d'exercices
      where: { status: "PUBLISHED", ...forStudent(student), subject: { code: { notIn: ["PHYSICS", "CHEMISTRY", "PCT", "SCIENCES", "LANGUE_FRANCAISE", "HISTORY", "GEOGRAPHY", "ECM", "ANGLAIS", "ICT", "EDUCATION_ARTISTIQUE", "EPS", "CULTURES_NATIONALES", "ENGLISH_LANGUAGE", "FRENCH", "CITIZENSHIP", "SVTEEHB", "COMPUTER_SCIENCE", "PHILOSOPHY", "LITTERATURE", "BIOLOGY", "ECONOMICS", "LITERATURE_ENGLISH", "ACCOUNTING", "COMMERCE", "GEOLOGY", "RELIGIOUS_STUDIES", "LOGIC", "FOOD_NUTRITION", "HUMAN_BIOLOGY"] } }, NOT: { slug: { startsWith: "jeux-cep-" } } }, orderBy: [{ order: "asc" }, { slug: "asc" }],
      select: {
        slug: true, title: true, subject: { select: { code: true } }, lessons: { where: { status: "PUBLISHED" }, orderBy: { order: "asc" }, select: { id: true, slug: true, title: true } },
        exercises: { where: { status: "PUBLISHED", generator: { not: null } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { generator: true, skillId: true, lessonId: true } },
      },
    });
    const done = new Set((await tx.lessonProgress.findMany({ where: { studentId: userId, status: "COMPLETED", lessonId: { in: chapters.flatMap((c) => c.lessons.map((l) => l.id)) } }, select: { lessonId: true } })).map((p) => p.lessonId));
    const progress = await tx.learningProgress.findMany({ where: { studentId: userId, attempts: { gt: 0 }, skillId: { in: [...new Set(chapters.flatMap((c) => c.exercises.map((e) => e.skillId)))] } }, select: { skillId: true, mastery: true, nextReviewAt: true } });
    const of = new Map(progress.map((p) => [p.skillId, p]));
    // Une compétence est travaillée dans plusieurs chapitres (leçon, mémo, boss) : on garde sa maîtrise la plus basse et sa révision la plus proche.
    const seen = new Map<BaseName, { due: boolean; mastery: number | null }>(), whole = new Set<BaseName>();
    let lang: Lang = "fr";
    for (const e of chapters.flatMap((c) => c.exercises)) {
      const base = baseOfKey(e.generator!);
      if (!base) continue;
      lang = langOfKey(e.generator!);
      // les cartes au-delà du niveau 2 seulement si le jeu de mémo complet est au programme de la classe
      if (e.generator!.startsWith(`memo-${base}.`)) whole.add(base);
      const p = of.get(e.skillId), cur = seen.get(base) ?? { due: false, mastery: null };
      if (p) {
        cur.due ||= !!p.nextReviewAt && p.nextReviewAt <= now;
        cur.mastery = Math.min(cur.mastery ?? 1, Number(p.mastery));
      }
      seen.set(base, cur);
    }
    const placed = new Set<BaseName>(), out: MemoChapter[] = [];
    for (const c of chapters) {
      if (isExtraChapter(c.slug) || !c.lessons.length) continue; // le boss et les jeux de mémo reprennent les mêmes compétences
      const skills: MemoSkill[] = [];
      for (const e of c.exercises) {
        const base = baseOfKey(e.generator!);
        if (!base || placed.has(base)) continue;
        placed.add(base);
        // le premier exercice de la compétence n'est pas toujours rattaché à une leçon (jeu du chapitre) : on cherche celui qui l'est
        const at = c.lessons.findIndex((l) => c.exercises.some((x) => x.lessonId === l.id && baseOfKey(x.generator!) === base)), l = c.lessons[at];
        const open = !!l && (at === 0 || done.has(l.id) || done.has(c.lessons[at - 1]!.id));
        skills.push({ ...memoSkill(base, lang, whole.has(base)), ...seen.get(base)!, lesson: l ? { href: `/eleve/chapitre/${c.slug}${open ? `/lecon/${l.slug}` : ""}`, title: l.title, open } : null });
      }
      if (skills.length) out.push({ slug: c.slug, title: c.title, subject: c.subject.code, lessons: c.lessons.length, skills });
    }
    const all = out.flatMap((c) => c.skills);
    return { lang, chapters: out, due: all.filter((s) => s.due), cards: all.reduce((n, s) => n + s.cards.length, 0), hasGames: chapters.some((c) => isMemoChapter(c.slug)) };
  });
}

/** Mémo d'une leçon déjà ouverte à l'élève : la compétence de ses exercices. À n'appeler qu'après `lessonPage`. */
export async function lessonMemo(userId: string, lessonId: string): Promise<{ lang: Lang; skills: ReturnType<typeof memoSkill>[] }> {
  const rows = await asUser(userId, (tx) => tx.exercise.findMany({ where: { lessonId, status: "PUBLISHED", generator: { not: null } }, distinct: ["generator"], select: { generator: true } }));
  const bases = [...new Set(rows.flatMap((r) => baseOfKey(r.generator!) ?? []))], lang = rows[0] ? langOfKey(rows[0].generator!) : "fr";
  return { lang, skills: bases.map((b) => memoSkill(b, lang)) };
}

/** Nombre de compétences à revoir aujourd'hui (tableau de bord). */
export const dueCount = async (userId: string, now = new Date()) => (await memoBook(userId, now)).due.length;
