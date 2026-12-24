import "server-only";
import { dayKey, weekBounds, weekKey, type RewardRules } from "@p2/pedagogy";
import { asUser, system } from "../db";
import { loadRewardRules } from "./service";

/**
 * Classements.
 *  - On classe l'XP gagnée sur la période : elle récompense la justesse et la
 *    régularité, jamais la vitesse (voir rewards.ts).
 *  - Seuls les élèves qui l'ont choisi apparaissent, sous leur pseudonyme.
 *  - Le classement ouvert à tous ne compare que des élèves du même niveau scolaire :
 *    la portée GLOBAL porte alors l'identifiant du niveau (Seconde, Form 4…).
 *  - Un classement de classe n'existe que si l'enseignant ne l'a pas mis en privé.
 *  - Les lignes sont recalculées par le serveur, puis relues sous RLS : un élève
 *    ne voit que les classements de sa portée.
 */

export type Period = "WEEKLY" | "ALL_TIME";
export type Board = {
  id: string;
  scope: "GLOBAL" | "CLASS";
  title: string;
  period: Period;
  computedAt: Date | null;
  entries: { rank: number; displayName: string; score: number; me: boolean }[];
  me: { rank: number | null; score: number };
};

const periodKeyOf = (r: RewardRules, period: Period, now: Date) => (period === "WEEKLY" ? weekKey(r, now) : "all");

async function recompute(rules: RewardRules, scope: "GLOBAL" | "CLASS", scopeId: string | null, period: Period, now: Date) {
  const db = system("calcul des classements (pseudonymes d'élèves volontaires)");
  const periodKey = periodKeyOf(rules, period, now);
  await db.$transaction(async (tx) => {
    // verrou applicatif : la contrainte unique ne protège pas scope_id NULL
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`lb:${scope}:${scopeId ?? "-"}:${period}:${periodKey}`}))::text`;
    let lb = await tx.leaderboard.findFirst({ where: { scope, scopeId, period, periodKey } });
    const fresh = lb?.computedAt && now.getTime() - lb.computedAt.getTime() < rules.leaderboard.refreshSeconds * 1000;
    if (fresh) return;
    const visibility = scope === "GLOBAL" ? "PUBLIC_PSEUDONYM" : (await tx.class.findUniqueOrThrow({ where: { id: scopeId! }, select: { leaderboardVisibility: true } })).leaderboardVisibility;
    if (!lb) lb = await tx.leaderboard.create({ data: { scope, scopeId, period, periodKey, visibility } });
    const w = weekBounds(rules, now);
    const rows = await tx.$queryRaw<{ student_id: string; pseudonym: string; score: number }[]>`
      SELECT s.user_id AS student_id, s.pseudonym,
             CASE WHEN ${period} = 'ALL_TIME' THEN s.xp_total
                  ELSE COALESCE((SELECT sum(t.amount) FROM xp_transactions t WHERE t.student_id = s.user_id AND t.created_at >= ${w.start} AND t.created_at < ${w.end}), 0)
             END::int AS score
      FROM students s
      WHERE s.leaderboard_opt_in
        AND (${scope} <> 'GLOBAL' OR ${scopeId}::uuid IS NULL OR s.academic_level_id = ${scopeId}::uuid)
        AND (${scope} = 'GLOBAL' OR EXISTS (SELECT 1 FROM class_memberships cm WHERE cm.class_id = ${scopeId}::uuid AND cm.student_id = s.user_id AND cm.status = 'ACTIVE'))
      ORDER BY score DESC, s.pseudonym ASC
      LIMIT ${rules.leaderboard.size}`;
    await tx.leaderboardEntry.deleteMany({ where: { leaderboardId: lb.id } });
    const ranked = rows.filter((r) => r.score > 0);
    let rank = 0, prev = -1;
    for (const [i, r] of ranked.entries()) {
      if (r.score !== prev) { rank = i + 1; prev = r.score; } // ex aequo : même rang
      await tx.leaderboardEntry.create({ data: { leaderboardId: lb.id, studentId: r.student_id, displayName: r.pseudonym, score: r.score, rank } });
    }
    await tx.leaderboard.update({ where: { id: lb.id }, data: { computedAt: now, visibility } });
  });
}

export async function leaderboards(userId: string, period: Period, now = new Date(), lang: "fr" | "en" = "fr"): Promise<{ boards: Board[]; optIn: boolean }> {
  const rules = await loadRewardRules();
  const me = await asUser(userId, (tx) => tx.student.findUnique({
    where: { userId },
    select: { leaderboardOptIn: true, xpTotal: true, academicLevel: { select: { id: true, name: true } }, classes: { where: { status: "ACTIVE", class: { archivedAt: null } }, select: { class: { select: { id: true, name: true, leaderboardVisibility: true } } } } },
  }));
  if (!me) return { boards: [], optIn: false };
  const classes = me.classes.map((c) => c.class).filter((c) => c.leaderboardVisibility !== "PRIVATE");
  const level = me.academicLevel;
  await recompute(rules, "GLOBAL", level?.id ?? null, period, now);
  for (const c of classes) await recompute(rules, "CLASS", c.id, period, now);

  const periodKey = periodKeyOf(rules, period, now);
  const w = weekBounds(rules, now);
  const myScore = period === "ALL_TIME"
    ? me.xpTotal
    : (await asUser(userId, (tx) => tx.xpTransaction.aggregate({ where: { studentId: userId, createdAt: { gte: w.start, lt: w.end } }, _sum: { amount: true } })))._sum.amount ?? 0;

  // relecture sous RLS : seules les portées autorisées remontent
  const rows = await asUser(userId, (tx) => tx.leaderboard.findMany({
    where: { period, periodKey, OR: [{ scope: "GLOBAL", scopeId: level?.id ?? null }, { scope: "CLASS", scopeId: { in: classes.map((c) => c.id) } }] },
    include: { entries: { orderBy: [{ rank: "asc" }, { displayName: "asc" }] } },
  }));
  const boards: Board[] = rows
    .sort((a, b) => (a.scope === b.scope ? 0 : a.scope === "CLASS" ? -1 : 1))
    .map((lb) => {
      const mine = lb.entries.find((e) => e.studentId === userId);
      return {
        id: lb.id,
        scope: lb.scope as "GLOBAL" | "CLASS",
        title: lb.scope === "GLOBAL"
          ? (level ? (lang === "en" ? `All ${level.name} students` : `Tous les élèves de ${level.name}`) : lang === "en" ? "All students" : "Tous les élèves")
          : `${lang === "en" ? "Class" : "Classe"} ${classes.find((c) => c.id === lb.scopeId)?.name ?? ""}`.trim(),
        period,
        computedAt: lb.computedAt,
        entries: lb.entries.map((e) => ({ rank: e.rank, displayName: e.displayName, score: e.score, me: e.studentId === userId })),
        me: { rank: mine?.rank ?? null, score: myScore },
      };
    });
  return { boards, optIn: me.leaderboardOptIn };
}

/** Premier jour de la semaine locale, « 2026-12-21 ». */
export const periodStart = (rules: RewardRules, now: Date) => dayKey(rules, weekBounds(rules, now).start);
