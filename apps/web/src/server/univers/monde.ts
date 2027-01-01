import "server-only";
import { engineOf, lireCite, saisonDe, type Cite } from "@p2/pedagogy";
import { asUser, system } from "../db";

/** La ville du niveau de l'élève, pour la montrer avant de jouer. null : niveau inconnu, ou mode sans monde partagé. */
export async function villeDe(userId: string, universe: string, mode: string, now = new Date()): Promise<{ city: Cite; left: number; pace: number } | null> {
  const e = engineOf(universe, mode); if (!e?.shared) return null;
  const { season, left } = saisonDe(Math.floor((now.getTime() / 86_400_000 + 3) / 7)), of = { code: mode, universe: { code: universe } };
  const m = await system("rythme de la ville, réglé par l'administration").playMode.findFirst({ where: of, select: { version: true, versions: { select: { version: true, rules: true } } } });
  const pace = Number((e.rules.safeParse(m?.versions.find((x) => x.version === m.version)?.rules ?? {}).data as { pace?: number } | undefined)?.pace ?? 1);
  return asUser(userId, async (tx) => {
    const st = await tx.student.findUnique({ where: { userId }, select: { academicLevelId: true } }); if (!st?.academicLevelId) return null;
    const row = await tx.sharedWorld.findFirst({ where: { academicLevelId: st.academicLevelId, season, mode: of }, select: { state: true } });
    return { city: lireCite(row?.state), left, pace };
  });
}
