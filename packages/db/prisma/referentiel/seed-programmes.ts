/**
 * Charge les programmes repris de Prépa CM (contenu/programmes/prepa-cm) et
 * les rattache aux classes, séries et matières du référentiel.
 *
 * - Tout est validé avant la moindre écriture : fichier, rattachement,
 *   classe, série ouverte dans la classe, matière.
 * - Idempotent : un programme inchangé n'est pas réécrit ; un programme
 *   modifié est rechargé et repasse en relecture (garde en base).
 * - Un programme n'est jamais publié par le chargement.
 * - Carte des matières : ajoute (classe, série, matière) quand elle manque,
 *   au statut OWNER_VALIDATED ; ne modifie jamais une ligne existante ;
 *   n'ajoute rien à une liste officielle complète (conflit signalé).
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SyllabusFile, SyllabusSourceFile } from "@p2/pedagogy";
import type { PrismaClient } from "../../src/index";
import { CLOSED_LISTS, IN_SCOPE, NEW_SUBJECTS, PREPA_CM, type Scope } from "./programmes-prepa-cm";

export const PROGRAMMES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../contenu/programmes/prepa-cm");

export type ProgrammesReport = {
  programmes: number; written: number; chapters: number; items: number; sources: number; scopes: number;
  offeringsCreated: number; offeringsAlready: number;
  /** Lignes déjà présentes mais encore « à confirmer », désormais couvertes par un programme validé. */
  coveredUnverified: string[];
  /** Matières absentes d'une liste officielle complète : rien n'est ajouté à la carte. */
  conflicts: string[];
};

type Resolved = { subject: string; scopes: { level: string; track: string | null }[] };

export async function seedProgrammes(db: PrismaClient, dir = PROGRAMMES_DIR): Promise<ProgrammesReport> {
  // ── 1. Lecture et validation complète, sans écrire ──
  const files = readdirSync(join(dir, "syllabus")).filter((f) => f.endsWith(".json")).sort();
  const programmes = files.map((f) => {
    const r = SyllabusFile.safeParse(JSON.parse(readFileSync(join(dir, "syllabus", f), "utf8")));
    if (!r.success) throw new Error(`Programme ${f} invalide : ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(" ; ")}`);
    if (`${r.data.id}.json` !== f) throw new Error(`Programme ${f} : identifiant ${r.data.id} différent du nom de fichier`);
    return r.data;
  });
  const sources = (JSON.parse(readFileSync(join(dir, "sources", "sources.json"), "utf8")) as unknown[]).map((s, i) => {
    const r = SyllabusSourceFile.safeParse(s);
    if (!r.success) throw new Error(`Source n° ${i + 1} invalide : ${r.error.issues[0]?.message}`);
    return r.data;
  });
  const sourceCodes = new Set(sources.map((s) => s.id));
  const ids = new Set(programmes.map((p) => p.id));
  for (const id of Object.keys(IN_SCOPE)) if (!ids.has(id)) throw new Error(`Programme ${id} attendu mais absent de ${dir}`);
  for (const id of ids) if (!IN_SCOPE[id]) throw new Error(`Programme ${id} sans rattachement`);

  const curricula = await db.curriculum.findMany({
    where: { code: { in: [...new Set(Object.values(IN_SCOPE).map((m) => m.curriculum))] } },
    include: { levels: { include: { tracks: { include: { track: true } } } }, tracks: true },
  });
  const curByCode = new Map(curricula.map((c) => [c.code, c]));

  const resolveScope = (curCode: string, s: Scope): { level: string; track: string | null }[] => {
    const cur = curByCode.get(curCode);
    if (!cur) throw new Error(`Programme ${curCode} absent : chargez le référentiel d'abord`);
    const level = cur.levels.find((l) => l.code === s.level);
    if (!level) throw new Error(`${curCode} : classe ${s.level} inconnue`);
    const open = level.tracks.map((lt) => lt.track.code);
    if (!s.tracks) return [{ level: s.level, track: null }];
    const tracks = s.tracks === "ALL" ? open : s.tracks;
    if (tracks.length === 0) throw new Error(`${curCode} ${s.level} : aucune série ouverte`);
    for (const t of tracks) if (!open.includes(t)) throw new Error(`${curCode} : série ${t} non ouverte en ${s.level}`);
    return tracks.map((track) => ({ level: s.level, track }));
  };

  const subjectCodes = new Set([...(await db.subject.findMany({ select: { code: true } })).map((s) => s.code), ...NEW_SUBJECTS.map((s) => s.code)]);
  const plan = programmes.map((p) => {
    const m = IN_SCOPE[p.id]!;
    const cur = curByCode.get(m.curriculum);
    if (!cur) throw new Error(`Programme ${m.curriculum} absent : chargez le référentiel d'abord`);
    if (p.locale !== (m.locale ?? cur.language)) throw new Error(`${p.id} : langue ${p.locale} incompatible avec ${m.curriculum}`);
    if (m.chapters && m.chapters.length !== p.chapters.length) {
      throw new Error(`${p.id} : ${p.chapters.length} chapitres dans le fichier, ${m.chapters.length} dans le rattachement`);
    }
    for (const s of p.sourceIds) if (!sourceCodes.has(s)) throw new Error(`${p.id} : source ${s} introuvable`);
    const chapters: Resolved[] = p.chapters.map((_, i) => {
      const c = m.chapters?.[i];
      const subject = c?.subject ?? m.subject;
      if (!subjectCodes.has(subject)) throw new Error(`${p.id} : matière ${subject} inconnue`);
      return { subject, scopes: (c?.scopes ?? m.scopes).flatMap((s) => resolveScope(m.curriculum, s)) };
    });
    if (!subjectCodes.has(m.subject)) throw new Error(`${p.id} : matière ${m.subject} inconnue`);
    const contentHash = createHash("sha256").update(JSON.stringify({ file: p, mapping: m, chapters })).digest("hex");
    return { p, m, chapters, contentHash };
  });

  // ── 2. Écriture ──
  const report: ProgrammesReport = {
    programmes: plan.length, written: 0, chapters: 0, items: 0, sources: sources.length, scopes: 0,
    offeringsCreated: 0, offeringsAlready: 0, coveredUnverified: [], conflicts: [],
  };
  const origin = `${PREPA_CM.repo}@${PREPA_CM.commit}`;

  for (const s of NEW_SUBJECTS) await db.subject.upsert({ where: { code: s.code }, create: s, update: { nameEn: s.nameEn } });
  const subjectId = new Map((await db.subject.findMany({ select: { id: true, code: true } })).map((s) => [s.code, s.id]));

  const sourceId = new Map<string, string>();
  for (const s of sources) {
    const data = {
      title: s.title, author: s.author, url: s.url ?? null, subject: s.subject ?? null, level: s.level ?? null,
      chapter: s.chapter ?? null, kind: s.type, consultedAt: s.consultedAt ? new Date(`${s.consultedAt}T00:00:00Z`) : null,
      reliability: s.reliability ?? null, terms: s.terms ?? null, origin,
    };
    const row = await db.contentSource.upsert({ where: { code: s.id }, create: { code: s.id, ...data }, update: data });
    sourceId.set(s.id, row.id);
  }

  const ids2 = (curCode: string, level: string, track: string | null) => {
    const cur = curByCode.get(curCode)!;
    const l = cur.levels.find((x) => x.code === level)!;
    return { academicLevelId: l.id, trackId: track ? cur.tracks.find((t) => t.code === track)!.id : null };
  };

  for (const { p, m, chapters, contentHash } of plan) {
    const cur = curByCode.get(m.curriculum)!;
    const existing = await db.syllabus.findUnique({ where: { code: p.id }, select: { id: true, contentHash: true, _count: { select: { chapters: true } } } });
    const data = {
      curriculumId: cur.id, subjectId: subjectId.get(m.subject)!, locale: p.locale, levelLabel: p.level, examCodes: p.exams,
      official: p.official, sourceStatus: "OWNER_VALIDATED" as const, validationNote: PREPA_CM.validation,
      mappingNote: m.note ?? null, origin: `${origin}:content/syllabus/${p.id}.json`, contentHash,
    };
    const upToDate = existing && existing.contentHash === contentHash && existing._count.chapters === p.chapters.length;
    if (!upToDate) {
      await db.$transaction(async (tx) => {
        const row = existing
          ? await tx.syllabus.update({ where: { id: existing.id }, data })
          : await tx.syllabus.create({ data: { ...data, code: p.id, status: "IN_REVIEW" } });
        await tx.syllabusChapter.deleteMany({ where: { syllabusId: row.id } });
        await tx.syllabusSource.deleteMany({ where: { syllabusId: row.id } });
        await tx.syllabusSource.createMany({ data: [...new Set(p.sourceIds)].map((s) => ({ syllabusId: row.id, sourceId: sourceId.get(s)! })) });
        for (const [i, c] of p.chapters.entries()) {
          const r = chapters[i]!;
          await tx.syllabusChapter.create({
            data: {
              syllabusId: row.id, order: i + 1, title: c.title, subjectId: subjectId.get(r.subject)!,
              items: { create: c.items.map((it, j) => ({ order: j + 1, code: it.code, text: it.text, topicCodes: it.topicCodes })) },
              scopes: { create: r.scopes.map((s) => ids2(m.curriculum, s.level, s.track)) },
            },
          });
        }
      });
      report.written++;
    }
    report.chapters += p.chapters.length;
    report.items += p.chapters.reduce((n, c) => n + c.items.length, 0);
    report.scopes += chapters.reduce((n, c) => n + c.scopes.length, 0);
  }

  // ── 3. Carte des matières ──
  const seen = new Set<string>();
  for (const { p, m, chapters } of plan) {
    for (const c of chapters) {
      for (const s of c.scopes) {
        const key = `${m.curriculum}|${s.level}|${s.track ?? ""}|${c.subject}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const { academicLevelId, trackId } = ids2(m.curriculum, s.level, s.track);
        const sId = subjectId.get(c.subject)!;
        // Une ligne pour toute la classe couvre aussi chaque série.
        const found = await db.subjectOffering.findFirst({
          where: { academicLevelId, subjectId: sId, OR: [{ trackId }, { trackId: null }] },
          select: { sourceStatus: true },
        });
        const label = `${m.curriculum} ${s.level}${s.track ? ` ${s.track}` : ""} ${c.subject}`;
        if (found) {
          report.offeringsAlready++;
          if (found.sourceStatus === "UNVERIFIED") report.coveredUnverified.push(label);
          continue;
        }
        const closed = CLOSED_LISTS.find((l) => l.curriculum === m.curriculum && l.level === s.level && (l.track ?? null) === s.track);
        if (closed) {
          report.conflicts.push(`${label} (programme ${p.id}) : absent de la liste officielle, ${closed.source}`);
          continue;
        }
        await db.subjectOffering.create({
          data: {
            academicLevelId, trackId, subjectId: sId, sourceStatus: "OWNER_VALIDATED",
            sourceRef: `Programme « ${p.id} » de Prépa CM (${origin}) : ${PREPA_CM.validation}`,
          },
        });
        report.offeringsCreated++;
      }
    }
  }
  return report;
}
