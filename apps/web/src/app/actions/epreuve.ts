"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import * as E from "@/server/epreuve/service";
import { getT } from "@/i18n/server";

type Fail = { ok: false; error: string; status?: number };
const Id = z.uuid();
const ACCUEIL = "/eleve/epreuve";

async function run<T extends object>(work: (userId: string) => Promise<T>): Promise<({ ok: true } & T) | Fail> {
  const s = await requireUser({ roles: ["STUDENT"] }), { t } = await getT();
  try { return { ok: true, ...(await work(s.user.id)) }; }
  catch (e) {
    if (e instanceof LearningError) return { ok: false, error: e.message, status: e.status };
    if (!(e instanceof z.ZodError)) console.error(e);
    return { ok: false, error: t.epreuve.errors.generic };
  }
}
const seen = (paperId?: string) => revalidatePath(paperId ? `${ACCUEIL}/${paperId}` : ACCUEIL, paperId ? "layout" : "page");

export const addPaperAction = async (input: z.input<typeof E.NewPaper>) => run(async (u) => { const id = await E.createPaper(u, E.NewPaper.parse(input)); seen(); return { id }; });
export const renamePaperAction = async (paperId: string, title: string) => run(async (u) => { await E.renamePaper(u, Id.parse(paperId), z.string().trim().min(1).max(E.LIMITS.title).parse(title)); seen(paperId); seen(); return {}; });
export async function deletePaperAction(paperId: string): Promise<Fail | never> {
  const r = await run(async (u) => { await E.deletePaper(u, Id.parse(paperId)); seen(); return {}; });
  if (!r.ok) return r;
  redirect(ACCUEIL);
}
export const editQuestionAction = async (paperId: string, questionId: string, body: string, statement: string) =>
  run(async (u) => { await E.editQuestion(u, Id.parse(questionId), z.string().max(E.LIMITS.body).parse(body), z.string().max(E.LIMITS.statement).parse(statement)); seen(Id.parse(paperId)); return {}; });
export async function removeQuestionAction(questionId: string): Promise<Fail | never> {
  const r = await run(async (u) => { const paper = await E.removeQuestion(u, Id.parse(questionId)); seen(paper); return { paper }; });
  if (!r.ok) return r;
  redirect(`${ACCUEIL}/${r.paper}`);
}
export const chooseSkillAction = async (paperId: string, questionId: string, skill: string) => run(async (u) => { await E.chooseSkill(u, Id.parse(questionId), z.string().regex(/^[a-z0-9-]{1,60}$/).parse(skill)); seen(Id.parse(paperId)); return {}; });
export const reportAnswerAction = async (questionId: string, comment: string) => run(async (u) => { await E.reportAnswer(u, Id.parse(questionId), z.string().max(E.LIMITS.comment).parse(comment)); return {}; });
export const startPracticeAction = async (questionId: string) => run(async (u) => ({ practice: await E.startPractice(u, Id.parse(questionId)) }));
export async function startMockAction(paperId: string): Promise<Fail | never> {
  const r = await run(async (u) => { const mock = await E.startMock(u, Id.parse(paperId)); seen(paperId); return { mock }; });
  if (!r.ok) return r;
  redirect(`${ACCUEIL}/${paperId}/blanche/${r.mock}`);
}
export const finishMockAction = async (paperId: string, mockId: string, answers: Record<string, unknown>, durationMs: number) => run(async (u) => {
  const r = await E.finishMock(u, Id.parse(mockId), z.record(z.string().regex(/^\d{1,2}$/), z.unknown()).parse(answers), z.number().min(0).max(24 * 3600_000).parse(durationMs));
  if ("score" in r) seen(Id.parse(paperId));
  return { result: r };
});

export async function resolveReportAction(form: FormData): Promise<void> {
  const s = await requireUser({ roles: ["ADMIN"] });
  await E.resolveReport(s.user.id, Id.parse(form.get("id")));
  revalidatePath("/admin/epreuves");
}
