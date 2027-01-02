import "server-only";
import { Rng, arenaSeed, atelier, fighterOf, isExtraChapter, isGeneratorKey, isMemoChapter, shortName, type Difficulty, type Engine, type Look, type Topic } from "@p2/pedagogy";
import type { Tx } from "@p2/db";
import { asUser, system } from "../db";
import type { Basket, Place } from "./basket";
import { forStudent } from "../learning/service";

/**
 * L'Atelier d'Or : ce que les créations demandent à la base.
 *
 * Les pièces à assembler sortent des exercices publiés de la classe. Les méthodes à remettre dans l'ordre sont
 * rangées dans un chapitre à part (« Méthode et calcul malin ») : elles reviennent ici à leur leçon par la compétence.
 * La vitrine, la saison et le titre ne sont écrits nulle part : on les relit dans les parties finies.
 */
type Pool = { rows: { generator: string; difficulty: number; chapterId: string }[]; chapters: { id: string; title: string; subject: string }[] };
const TTL = 5 * 60_000, methodes = new Map<string, { at: number; rows: Promise<Ligne[]> }>();
type Ligne = { generator: string; difficulty: number; skill_id: string; chapter_id: string };
/** Oublie ce qui est gardé en mémoire (essais, publication de contenu). */
export const forgetMines = () => methodes.clear();

/** Exercices des chapitres à part de la classe, avec leur compétence. */
function aPart(tx: Tx, st: Place): Promise<Ligne[]> {
  const key = `${st.academicLevelId}/${st.trackId ?? ""}`, old = methodes.get(key); if (old && Date.now() - old.at < TTL) return old.rows;
  const rows = (async () => {
    const ids = (await tx.chapter.findMany({ where: { status: "PUBLISHED", ...forStudent(st) }, select: { id: true, slug: true } })).filter((c) => isExtraChapter(c.slug) && !isMemoChapter(c.slug)).map((c) => c.id);
    return ids.length ? tx.$queryRaw<Ligne[]>`SELECT DISTINCT generator, difficulty, skill_id, chapter_id FROM exercises WHERE chapter_id = ANY(${ids}::uuid[]) AND status = 'PUBLISHED' AND generator IS NOT NULL ORDER BY generator, difficulty` : [];
  })();
  methodes.set(key, { at: Date.now(), rows }); rows.catch(() => methodes.delete(key)); return rows;
}
/** Les exercices qui peuvent devenir des pièces, chacun rendu à sa leçon. */
async function minesDe(tx: Tx, st: Place, pool: Pool): Promise<atelier.Mine[]> {
  const rows = pool.rows as (Pool["rows"][number] & { skillId: string })[], chapters = new Map(pool.chapters.map((c) => [c.id, c])), home = new Map<string, string>();
  for (const r of rows) if (!home.has(r.skillId)) home.set(r.skillId, r.chapterId);
  const names = new Map((await tx.skill.findMany({ where: { id: { in: [...home.keys()] } }, select: { id: true, name: true } })).map((s) => [s.id, s.name]));
  const one = (g: string, d: number, skill: string): atelier.Mine[] => { const c = chapters.get(home.get(skill) ?? ""); return c && isGeneratorKey(g) ? [{ g, d: d as Difficulty, topic: `c:${c.id}`, subject: c.subject, id: skill, label: names.get(skill) ?? c.title, chapitre: c.title }] : []; };
  return [...rows.flatMap((r) => one(r.generator, r.difficulty, r.skillId)), ...(await aPart(tx, st)).flatMap((r) => one(r.generator, r.difficulty, r.skill_id))];
}

/** Les rangs de préférence : ce qui a été choisi, puis les mêmes matières, puis toute la classe. */
const rangs = (mines: atelier.Mine[], b: Basket): atelier.Mine[][] => {
  const chosen = mines.filter((m) => (b.chapters.length ? b.chapters.includes(m.topic.slice(2)) : !b.subjects.length || b.subjects.includes(m.subject))), subjects = new Set(chosen.map((m) => m.subject));
  return chosen.length === mines.length ? [mines] : [chosen, mines.filter((m) => subjects.has(m.subject)), mines];
};
export type Assis = { place: Place; pool: Pool };
/** Ce que tous les élèves assis ont à leur programme ; à défaut, ce que le premier a. */
async function communes(tx: Tx, assis: readonly Assis[]): Promise<atelier.Mine[]> {
  const all = await Promise.all(assis.map((a) => minesDe(tx, a.place, a.pool))), [first = [], ...rest] = all, sets = rest.map((r) => new Set(r.map((m) => `${m.g}/${m.d}`))), shared = first.filter((m) => sets.every((s) => s.has(`${m.g}/${m.d}`)));
  return shared.length ? shared : first;
}

export type Matiere = { topics: Topic[]; stock: atelier.Stock; vitrine: atelier.Fait[] };
/** De quoi jouer ce mode, ou null s'il n'y a pas assez de leçons publiées. */
export async function matiereDe(tx: Tx, e: Engine, o: { assis: readonly Assis[]; basket: Basket; seats: number; short: boolean; rules: unknown; seed: number; modeId?: string; levelId?: string | null; eleves?: string[]; sansVitrine?: boolean }): Promise<Matiere | null> {
  if (!e.stock) return null;
  const mines = await communes(tx, o.assis), b = e.stock({ seats: o.seats, short: o.short, rules: o.rules }), r = rangs(mines, o.basket), stock = atelier.remplir(r, b, o.basket.difficulty, arenaSeed(o.seed, "matiere"));
  if (!atelier.assez(stock, b)) return null;
  const topics = [...new Map(stock.notions.map((n) => [n.topic, { id: n.topic, subject: n.subject, label: n.label, shapes: ["calculer"] } satisfies Topic as Topic])).values()];
  return { topics, stock, vitrine: e.vitrine && o.modeId && o.levelId && !o.sansVitrine ? await vitrineDe(tx, e, { modeId: o.modeId, levelId: o.levelId, eleves: o.eleves ?? [], mines: new Set(r[0]!.map((m) => `${m.g}/${m.d}`)), seed: o.seed }) : [] };
}

/** Les créations primées des dernières parties du niveau. Chacune est revérifiée : l'exercice dont elle vient a pu changer. */
async function vitrineDe(tx: Tx, e: Engine, o: { modeId: string; levelId: string; eleves: string[]; mines: Set<string>; seed: number }): Promise<atelier.Fait[]> {
  // jamais les siennes : on ne redevine pas sa propre énigme
  const rows = await tx.match.findMany({ where: { modeId: o.modeId, academicLevelId: o.levelId, status: "FINISHED", seats: { none: { studentId: { in: o.eleves } } } }, orderBy: { finishedAt: "desc" }, take: 8, select: { secret: { select: { state: true } } } });
  const found = rows.flatMap((m) => { try { const s = (m.secret?.state as { engine?: unknown } | undefined)?.engine; return s ? e.vitrine!(s) : []; } catch { return []; } });
  const good = [...new Map(found.filter((f) => o.mines.has(`${f.src.g}/${f.src.d}`) && atelier.verifie(f)).map((f) => [`${f.ask}|${f.left}`, f])).values()];
  return new Rng(arenaSeed(o.seed, "vitrine")).shuffle(good).slice(0, 3);
}

// ───────── saison et titre ─────────

export const SEMAINES = 4, MEILLEURES = 12;
const DAY = 86_400_000;
/** Semaine qui commence le lundi (temps universel), comme partout dans les univers. */
export const semaineDe = (now: Date) => Math.floor((now.getTime() / DAY + 3) / 7);
/** La saison en cours : quatre semaines, du lundi au dimanche. */
export function saisonDe(now: Date) { const w = semaineDe(now), no = Math.floor(w / SEMAINES); return { no: no + 1, semaine: (w % SEMAINES) + 1, semaines: SEMAINES, debut: new Date((no * SEMAINES * 7 - 3) * DAY), fin: new Date(((no + 1) * SEMAINES * 7 - 3) * DAY) }; }

type Rang = { student_id: string; points: number; parties: number };
/** Points de saison d'un niveau. Seules les douze meilleures parties comptent : jouer mieux, pas jouer sans fin. */
async function pointsDe(tx: Tx, modeId: string, levelId: string, now: Date): Promise<Rang[]> {
  const s = saisonDe(now);
  return tx.$queryRaw<Rang[]>`
    SELECT student_id, SUM(score)::int AS points, COUNT(*)::int AS parties FROM (
      SELECT s.student_id, s.score, ROW_NUMBER() OVER (PARTITION BY s.student_id ORDER BY s.score DESC, m.finished_at) AS k
      FROM match_seats s JOIN matches m ON m.id = s.match_id JOIN students st ON st.user_id = s.student_id
      WHERE m.mode_id = ${modeId}::uuid AND m.status = 'FINISHED' AND m.finished_at >= ${s.debut} AND m.finished_at < ${s.fin} AND st.academic_level_id = ${levelId}::uuid AND s.score > 0
    ) x WHERE k <= ${MEILLEURES} GROUP BY student_id ORDER BY points DESC, parties ASC, student_id`;
}
/** Qui tient le titre à ce niveau : l'élève qui a gagné, cette saison, la dernière finale jouée à plusieurs élèves. */
async function tenantDe(tx: Tx, modeId: string, levelId: string, now: Date): Promise<{ studentId: string; fighterSeed: number; depuis: Date } | null> {
  const s = saisonDe(now), rows = await tx.$queryRaw<{ student_id: string; fighter_seed: number; finished_at: Date }[]>`
    SELECT s.student_id, st.fighter_seed, m.finished_at FROM matches m JOIN match_seats s ON s.match_id = m.id JOIN students st ON st.user_id = s.student_id
    WHERE m.mode_id = ${modeId}::uuid AND m.academic_level_id = ${levelId}::uuid AND m.status = 'FINISHED' AND m.finished_at >= ${s.debut} AND m.finished_at < ${s.fin} AND s.rank = 1 AND s.won
      AND (SELECT COUNT(*) FROM match_seats x WHERE x.match_id = m.id AND x.student_id IS NOT NULL) >= 2
    ORDER BY m.finished_at DESC LIMIT 1`;
  return rows[0] ? { studentId: rows[0].student_id, fighterSeed: rows[0].fighter_seed, depuis: rows[0].finished_at } : null;
}
/** Ce que le moteur doit savoir de la saison avant le départ. `eleves` : élève de chaque siège, null pour un guerrier. */
export async function saisonPour(tx: Tx, e: Engine, o: { modeId: string; levelId: string | null; eleves: (string | null)[] }, now: Date) {
  if (!e.saison) return undefined;
  const { no, semaine, semaines } = saisonDe(now), base = { no, semaine, semaines, points: o.eleves.map(() => 0), titre: null as number | null }; if (!o.levelId) return base;
  if (e.saison === "points") { const pts = new Map((await pointsDe(tx, o.modeId, o.levelId, now)).map((x) => [x.student_id, x.points])); return { ...base, points: o.eleves.map((x) => (x ? pts.get(x) ?? 0 : 0)) }; }
  const t = await tenantDe(tx, o.modeId, o.levelId, now), at = t ? o.eleves.indexOf(t.studentId) : -1; return { ...base, titre: at >= 0 ? at : null };
}

export type Place10 = { rang: number; nom: string; look: Look; points: number; palier: number; moi: boolean };
export type Salle = { no: number; semaine: number; semaines: number; fin: string; eleves: number; tableau: Place10[]; moi: Place10 | null; points: number; palier: number; titre: { nom: string; look: Look; moi: boolean; depuis: string } | null };
/** Le mur d'honneur du niveau : les dix premiers, sa propre place, et le titre. Jamais la fin du classement, jamais un vrai nom. */
export async function murDHonneur(userId: string, lang: "fr" | "en" = "fr", now = new Date()): Promise<Salle> {
  const me = await asUser(userId, (tx) => tx.student.findUniqueOrThrow({ where: { userId }, select: { academicLevelId: true } })), s = saisonDe(now), db = system("mur d'honneur de son niveau, pour l'élève connecté : noms de combattants seulement");
  const modes = new Map((await db.playMode.findMany({ where: { universe: { code: atelier.ATELIER }, code: { in: ["le-championnat-des-createurs", "le-grand-duel-d-or"] } }, select: { id: true, code: true } })).map((m) => [m.code, m.id])), level = me.academicLevelId, ch = modes.get("le-championnat-des-createurs"), gd = modes.get("le-grand-duel-d-or");
  const rows = level && ch ? await pointsDe(db as unknown as Tx, ch, level, now) : [], titre = level && gd ? await tenantDe(db as unknown as Tx, gd, level, now) : null, rang = (i: number) => rows.findIndex((x) => x.points === rows[i]!.points) + 1, at = rows.findIndex((r) => r.student_id === userId), show = [...new Set([...rows.keys()].slice(0, 10).concat(at >= 0 ? [at] : []))];
  const seeds = new Map((await db.student.findMany({ where: { userId: { in: show.map((i) => rows[i]!.student_id) } }, select: { userId: true, fighterSeed: true } })).map((x) => [x.userId, x.fighterSeed]));
  const place = (i: number): Place10 => { const r = rows[i]!, f = fighterOf(seeds.get(r.student_id) ?? 1, lang); return { rang: rang(i), nom: shortName(f.name), look: f.look, points: r.points, palier: atelier.palier(r.points), moi: r.student_id === userId }; };
  const t = titre && fighterOf(titre.fighterSeed, lang);
  return { no: s.no, semaine: s.semaine, semaines: s.semaines, fin: s.fin.toISOString(), eleves: rows.length, tableau: [...rows.keys()].slice(0, 10).map(place), /* hors des dix premiers, on ne dit pas de rang : seulement les points */ moi: at >= 0 ? { ...place(at), rang: at < 10 ? rang(at) : 0 } : null, points: rows[at]?.points ?? 0, palier: atelier.palier(rows[at]?.points ?? 0), titre: titre && t ? { nom: shortName(t.name), look: t.look, moi: titre.studentId === userId, depuis: titre.depuis.toISOString() } : null };
}
