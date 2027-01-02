"use server";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { startMix, type MixItem } from "@/server/memo/ways";
import { getT } from "@/i18n/server";

const Lessons = z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).max(3);

export async function startMixAction(lessons: string[]): Promise<{ ok: true; items: MixItem[] } | { ok: false; error: string }> {
  const s = await requireUser({ roles: ["STUDENT"] }), { t } = await getT();
  try {
    return { ok: true, items: await startMix(s.user.id, Lessons.parse(lessons)) };
  } catch (e) {
    if (e instanceof LearningError) return { ok: false, error: e.message };
    if (!(e instanceof z.ZodError)) console.error(e);
    return { ok: false, error: t.memo.ways.failed };
  }
}
