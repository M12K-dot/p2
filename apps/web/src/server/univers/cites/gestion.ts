import "server-only";
import { z } from "zod";
import { cites } from "@p2/pedagogy";
import type { Prisma } from "@p2/db";
import { system } from "../../db";
import { assertTeachesClass, type Actor } from "../../authz";
import { LearningError } from "../../learning/service";
import { CLE_REGLAGES, Reglages, exigerOuvert, mondeDeClasse, reglages, vueNue, type VueMonde } from "./monde";

/** Les Cités Libres, côté enseignant et côté administration. */
export type MondeClasse = { vue: Omit<VueMonde, "moi">; classe: { id: string; name: string }; eleves: { id: string; nom: string; cite: number | null; metier: number; parties: number; chef: boolean }[] };
/** Le monde d'une classe de l'enseignant. Il voit qui habite où et qui a joué ; jamais un bulletin. */
export async function mondeEnseignant(actor: Actor, classId: string, now = new Date()): Promise<MondeClasse> {
  if (!z.uuid().safeParse(classId).success) throw new LearningError(404, "Classe introuvable."); const db = system("monde d'une classe : enseignant de la classe vérifié");
  await exigerOuvert(db); await assertTeachesClass(db, actor, classId); const c = await db.class.findFirst({ where: { id: classId, archivedAt: null }, select: { id: true, name: true } }); if (!c) throw new LearningError(404, "Classe introuvable.");
  return db.$transaction(async (tx) => {
    const g = await reglages(tx), w = await mondeDeClasse(tx, classId, now, g.regles), vue = await vueNue(tx, w, "classe", c.name, now);
    const rows = await tx.classMembership.findMany({ where: { classId, status: "ACTIVE" }, select: { studentId: true, student: { select: { user: { select: { profile: { select: { displayName: true } } } }, freeMembers: { where: { worldId: w.id } }, _count: { select: { freeDeeds: { where: { worldId: w.id } } } } } } } });
    return { vue, classe: c, eleves: rows.map((x) => { const m = x.student.freeMembers[0]; return { id: x.studentId, nom: x.student.user.profile?.displayName ?? "Élève", cite: m?.city ?? null, metier: m?.job ?? 0, parties: x.student._count.freeDeeds, chef: m?.founder ?? false }; }).sort((a, b) => a.nom.localeCompare(b.nom, "fr")) };
  }, { timeout: 20_000, maxWait: 10_000 });
}
export const classesEnseignant = async (actor: Actor) => { const db = system("classes de l'enseignant connecté"); await exigerOuvert(db); return db.class.findMany({ where: { teacherId: actor.id, archivedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true } }); };

export type Champ = { key: string; value: number; min: number; max: number };
/** Les mondes ouverts et leurs réglages. Administrateur vérifié par la page. */
export async function adminMondes() {
  const db = system("mondes des Cités Libres : administrateur vérifié par la page"), g = await reglages(db), shape = (z.toJSONSchema(cites.MondeRules, { io: "input" }).properties ?? {}) as Record<string, { minimum?: number; maximum?: number }>;
  const rows = await db.freeWorld.findMany({ orderBy: [{ updatedAt: "desc" }], take: 60, select: { id: true, number: true, week: true, state: true, academicLevel: { select: { name: true } }, class: { select: { name: true } }, _count: { select: { members: true, deeds: true } } } });
  return { total: await db.freeWorld.count(), pause: g.pause, champs: Object.entries(shape).map(([key, s]): Champ => ({ key, value: (g.regles as Record<string, number>)[key]!, min: s.minimum ?? 0, max: s.maximum ?? 999 })), mondes: rows.map((w) => { const m = w.state as unknown as cites.Monde; return { id: w.id, nom: w.class?.name ?? w.academicLevel?.name ?? "", classe: !!w.class, numero: w.number, semaine: m.semaine - m.debut + 1, habitants: w._count.members, parties: w._count.deeds, guildes: m.guildes.filter((q) => q.fondee).length }; }) };
}
/** Nouveaux réglages : ils valent dès la prochaine visite. Rien de ce qui est déjà gagné ne change. */
export async function reglerMondes(actorId: string, raw: unknown): Promise<void> {
  const o = Reglages.safeParse(raw); if (!o.success) throw new LearningError(422, "Une valeur sort des limites permises. Rien n'a été enregistré."); const db = system("réglage des mondes : administrateur vérifié"), value = o.data as unknown as Prisma.InputJsonValue;
  await db.$transaction([db.appSetting.upsert({ where: { key: CLE_REGLAGES }, create: { key: CLE_REGLAGES, value }, update: { value } }), db.auditLog.create({ data: { actorUserId: actorId, action: "cites.reglages", entityType: "app_setting", entityId: null, metadata: { pause: o.data.pause } } })]);
}
