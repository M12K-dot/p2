import "server-only";
import { z } from "zod";
import { Rng, arenaSeed, copiable, generate, isBoard, isExtraChapter, isGeneratorKey, isLab, isMemoChapter, type Copie, type Difficulty, type Demand, type GeneratorKey, type AnswerShape, type Topic, type cartes } from "@p2/pedagogy";
import type { Tx } from "@p2/db";
import { forStudent } from "../learning/service";

/**
 * Le panier de questions d'une partie : matières, chapitres, difficulté. Les modes de jeu
 * demandent « un sujet, une façon de répondre, une difficulté » ; ce fichier trouve l'exercice,
 * toujours dans la classe et la série de l'élève qui répond.
 */
export const Basket = z.object({
  /** Codes de matières ; vide : toutes celles de la classe. */
  subjects: z.array(z.string().regex(/^[A-Z0-9_]{2,40}$/)).max(20).default([]),
  /** Chapitres précis, dans une ou plusieurs matières ; vide : tous. */
  chapters: z.array(z.uuid()).max(60).default([]),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
});
export type Basket = z.infer<typeof Basket>;
export type Question = { generator: GeneratorKey; difficulty: Difficulty; seed: number; exerciseId: string; exerciseVersion: number; skillId: string; chapterId: string; subject: string; /** Copie à juger : la réponse attendue est alors « juste » ou « fausse ». */ copy?: Copie; /** Défi de cartes, avec ses réponses : jamais envoyé tel quel. */ defi?: cartes.Defi; /** Heure où l'élève a demandé à revoir les cartes. */ revu?: number; /** Ce qui était juste, carte par carte. */ justes?: boolean[] };
type Row = Omit<Question, "seed" | "copy" | "defi" | "revu" | "justes">;
export type ChapterInfo = { id: string; title: string; subject: string };
export type Pool = { rows: Row[]; chapters: ChapterInfo[] };
export type Place = { academicLevelId: string; trackId: string | null };

const TTL = 5 * 60_000, pools = new Map<string, { at: number; pool: Promise<Pool> }>();
/** Tous les exercices publiés d'une classe et d'une série. Gardé quelques minutes : le même pour tous ses élèves. */
export function poolOf(tx: Tx, st: Place): Promise<Pool> {
  const key = `${st.academicLevelId}/${st.trackId ?? ""}`, old = pools.get(key);
  if (old && Date.now() - old.at < TTL) return old.pool;
  const pool = load(tx, st);
  pools.set(key, { at: Date.now(), pool });
  // un échec, ou une classe encore vide, ne reste pas en mémoire
  pool.then((p) => { if (!p.rows.length) pools.delete(key); }, () => pools.delete(key));
  return pool;
}
/** Oublie les paniers gardés (essais, publication de contenu). */
export const forgetPools = () => pools.clear();

async function load(tx: Tx, st: Place): Promise<Pool> {
  const chapters = (await tx.chapter.findMany({ where: { status: "PUBLISHED", ...forStudent(st) }, orderBy: { order: "asc" }, select: { id: true, slug: true, title: true, subject: { select: { code: true } } } })).filter((c) => !isMemoChapter(c.slug) && !isExtraChapter(c.slug));
  if (!chapters.length) return { rows: [], chapters: [] };
  const ids = chapters.map((c) => c.id), subject = new Map(chapters.map((c) => [c.id, c.subject.code]));
  // les manches d'une quête racontent une seule histoire : sorties d'elle, elles n'ont plus de sens
  const rows = await tx.$queryRaw<{ generator: string; difficulty: number; id: string; version: number; skill_id: string; chapter_id: string }[]>`
    SELECT DISTINCT ON (x.chapter_id, x.generator, x.difficulty) x.generator, x.difficulty, x.id, x.version, x.skill_id, x.chapter_id
    FROM exercises x
    WHERE x.chapter_id = ANY(${ids}::uuid[]) AND x.status = 'PUBLISHED' AND x.generator IS NOT NULL
      AND x.generator NOT IN (SELECT r->>'generator' FROM games g, jsonb_array_elements(g.rules->'rounds') r WHERE g.chapter_id = ANY(${ids}::uuid[]) AND g.rules ? 'thread')
    ORDER BY x.chapter_id, x.generator, x.difficulty, x.created_at, x.id`;
  const out = rows.flatMap((r): Row[] => (isGeneratorKey(r.generator) ? [{ generator: r.generator, difficulty: r.difficulty as Difficulty, exerciseId: r.id, exerciseVersion: r.version, skillId: r.skill_id, chapterId: r.chapter_id, subject: subject.get(r.chapter_id)! }] : []));
  const used = new Set(out.map((r) => r.chapterId));
  return { rows: out, chapters: chapters.filter((c) => used.has(c.id)).map((c) => ({ id: c.id, title: c.title, subject: c.subject.code })) };
}

const PLACE = new Set(["PLACE", "CELLS", "TOUCHE", "PTABLE", "COUNT", "SPOTS", "LOGIC"]), BUILD = new Set(["CIRCUIT", "LAB", "MOLECULE", "BALANCE", "MOVES", "SHAPE", "TREE"]);
const shapes = new Map<string, AnswerShape>();
/** La façon de répondre d'un exercice : on le regarde une fois, elle ne change pas d'une graine à l'autre. */
export function shapeOf(g: GeneratorKey, d: Difficulty): AnswerShape {
  const key = `${g}/${d}`, known = shapes.get(key);
  if (known) return known;
  const i = generate(g, 1, d), t = i.spec.type;
  const s: AnswerShape = i.layout === "copy" || t === "ORDER" ? "ordonner" : i.layout || PLACE.has(t) ? "ranger" : BUILD.has(t) ? "construire" : isLab(i.spec) || isBoard(i.spec) || t === "POINT" ? "regler" : "calculer";
  shapes.set(key, s);
  return s;
}

const within = (b: Basket) => (r: { subject: string; chapterId: string }) => (b.chapters.length ? b.chapters.includes(r.chapterId) : !b.subjects.length || b.subjects.includes(r.subject));

/** Les sujets que le panier offre : des chapitres, ou des matières entières quand plusieurs niveaux jouent ensemble. */
export function topicsOf(pool: Pool, b: Basket, o: { whole: boolean; withShapes: boolean }): Topic[] {
  const rows = pool.rows.filter(within(b)), of = (rs: Row[]): AnswerShape[] => (o.withShapes ? [...new Set(rs.map((r) => shapeOf(r.generator, r.difficulty)))].sort() : ["calculer"]);
  if (o.whole) return [...new Set(rows.map((r) => r.subject))].map((s) => ({ id: `s:${s}`, subject: s, label: "", shapes: of(rows.filter((r) => r.subject === s)) }));
  return pool.chapters.flatMap((c) => { const rs = rows.filter((r) => r.chapterId === c.id); return rs.length ? [{ id: `c:${c.id}`, subject: c.subject, label: c.title, shapes: of(rs) }] : []; });
}

/**
 * L'exercice d'une manche. On cherche d'abord exactement ce que la situation demande, puis on
 * relâche dans cet ordre : la forme, la difficulté, le chapitre (même matière), la matière.
 */
export function drawQuestion(pool: Pool, b: Basket, d: Demand, topics: readonly Topic[], seed: number, used: readonly Pick<Question, "generator" | "subject">[]): Question {
  const r = new Rng(seed), seen = new Set(used.map((q) => q.generator));
  const all = pool.rows.filter(within(b)), base = all.length ? all : pool.rows, topic = topics.find((t) => t.id === d.topic);
  if (!base.length) throw new Error("aucun exercice publié pour cette classe");
  // sans sujet imposé, les matières tournent : la moins vue d'abord
  const times = (s: string) => used.filter((q) => q.subject === s).length, subjects = [...new Set(base.map((x) => x.subject))], least = Math.min(...subjects.map(times)), turn = d.topic ? null : r.pick(subjects.filter((s) => times(s) === least).sort());
  const inTopic = (r: Row) => !d.topic ? r.subject === turn : (d.topic.startsWith("c:") ? r.chapterId === d.topic.slice(2) : r.subject === d.topic.slice(2));
  const near = (rs: Row[]) => { for (const k of [d.difficulty, d.difficulty - 1, d.difficulty + 1, d.difficulty - 2, d.difficulty + 2]) { const x = rs.filter((r) => r.difficulty === k); if (x.length) return x; } return rs; };
  const here = base.filter(inTopic), sameSubject = topic ? base.filter((r) => r.subject === topic.subject) : [];
  const able = (rs: Row[]) => rs.filter((r) => copiable(r.generator, r.difficulty)), room = here.length ? here : sameSubject.length ? sameSubject : base;
  const wide = d.copy === undefined ? room : [here, sameSubject, base].map(able).find((x) => x.length) ?? room, shaped = d.shape ? wide.filter((r) => shapeOf(r.generator, r.difficulty) === d.shape) : [];
  let rows = near(shaped.length ? shaped : wide);
  const fresh = rows.filter((r) => !seen.has(r.generator)); if (fresh.length) rows = fresh;
  // une compétence d'abord, puis un de ses exercices : un chapitre très fourni n'écrase pas les autres
  const skill = r.pick([...new Set(rows.map((x) => x.skillId))].sort());
  return { ...r.pick(rows.filter((x) => x.skillId === skill)), seed: arenaSeed(seed, "enonce") };
}
