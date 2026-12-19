"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import {
  LearningError, startLessonExercise, submitDiagnostic, submitExercise,
  type Correction, type DiagnosticOutcome, type ExerciseView,
} from "@/server/learning/service";

type Fail = { ok: false; error: string; reload?: boolean; status?: number };
const SLUG = z.string().regex(/^[a-z0-9-]{1,80}$/);

const fail = (e: unknown): Fail => {
  if (e instanceof LearningError) return { ok: false, error: e.message, reload: e.status === 403 || e.status === 409, status: e.status };
  if (e instanceof z.ZodError) return { ok: false, error: "Requête invalide." };
  console.error(e);
  return { ok: false, error: "Une erreur inattendue s'est produite. Réessaie." };
};

export async function newExerciseAction(chapter: string, lesson: string): Promise<{ ok: true; exercise: ExerciseView } | Fail> {
  const s = await requireUser({ roles: ["STUDENT"] });
  try {
    return { ok: true, exercise: await startLessonExercise(s.user.id, SLUG.parse(chapter), SLUG.parse(lesson)) };
  } catch (e) { return fail(e); }
}

const SubmitInput = z.object({
  chapter: SLUG,
  token: z.string().max(2000),
  answer: z.unknown(),
  hintsUsed: z.number().int().min(0).max(20),
  durationMs: z.number().int().min(0).max(24 * 3600_000),
});

export async function submitExerciseAction(input: z.input<typeof SubmitInput>): Promise<{ ok: true; unreadable: string } | { ok: true; correction: Correction } | Fail> {
  const s = await requireUser({ roles: ["STUDENT"] });
  try {
    const i = SubmitInput.parse(input);
    const r = await submitExercise(s.user.id, i.token, i.answer, i.hintsUsed, i.durationMs, i.chapter);
    if ("unreadable" in r) return { ok: true, unreadable: r.unreadable };
    revalidatePath(`/eleve/chapitre/${i.chapter}`, "layout");
    return { ok: true, correction: r };
  } catch (e) { return fail(e); }
}

const DiagnosticInput = z.object({
  chapter: SLUG,
  startedAt: z.number().int().min(0),
  answers: z.array(z.object({ token: z.string().max(2000), answer: z.unknown() })).min(1).max(40),
});

export async function submitDiagnosticAction(input: z.input<typeof DiagnosticInput>): Promise<{ ok: true; outcome: DiagnosticOutcome } | Fail> {
  const s = await requireUser({ roles: ["STUDENT"] });
  try {
    const i = DiagnosticInput.parse(input);
    const outcome = await submitDiagnostic(s.user.id, i.chapter, i.answers, i.startedAt);
    if (!("unreadable" in outcome)) revalidatePath(`/eleve/chapitre/${i.chapter}`, "layout");
    return { ok: true, outcome };
  } catch (e) { return fail(e); }
}
