"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { arenaView, chooseFighter, chooseLast, enterQuick, enterWeekly, startAssault, startNow, submitStrike, type ArenaView, type StrikeOutcome } from "@/server/arena/service";
import { getLocale } from "@/i18n/server";

type Fail = { ok: false; error: string; reload?: boolean };
type View = { ok: true; view: ArenaView } | Fail;
const ID = z.uuid(), HOME = "/eleve/tournoi";
const me = async () => (await requireUser({ roles: ["STUDENT"] })).user.id;

const fail = (e: unknown): Fail => {
  if (e instanceof LearningError) return { ok: false, error: e.message, reload: e.status === 403 || e.status === 409 };
  if (e instanceof z.ZodError) return { ok: false, error: "Requête invalide." };
  console.error(e);
  return { ok: false, error: "Une erreur inattendue s'est produite. Réessaie." };
};

/** Formulaires de l'accueil : entrer dans un combat, ou s'inscrire au grand tournoi. */
export async function enterArenaAction(formData: FormData) {
  const user = await me(), lang = await getLocale(), weekly = formData.get("kind") === "WEEKLY";
  let id: string;
  try { id = weekly ? await enterWeekly(user, new Date(), lang) : await enterQuick(user, new Date(), lang); }
  catch (e) {
    if (e instanceof LearningError) redirect(`${HOME}?erreur=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath(HOME);
  redirect(weekly ? HOME : `${HOME}/${id}`);
}

const act = async (id: string, change?: (user: string, id: string) => Promise<void>): Promise<View> => {
  const user = await me();
  try { const t = ID.parse(id); if (change) await change(user, t); return { ok: true, view: await arenaView(user, t, new Date(), await getLocale()) }; } catch (e) { return fail(e); }
};
export async function arenaViewAction(id: string): Promise<View> { return act(id); }
export async function startNowAction(id: string): Promise<View> { return act(id, startNow); }
export async function startAssaultAction(id: string): Promise<View> { return act(id, startAssault); }
export async function chooseLastAction(id: string, ultimate: boolean): Promise<View> { return act(id, (u, t) => chooseLast(u, t, ultimate === true)); }

const Strike = z.object({ id: ID, round: z.number().int().min(1).max(10), index: z.number().int().min(0).max(20), answer: z.unknown(), hintsUsed: z.number().int().min(0).max(20) });
export async function strikeAction(input: z.input<typeof Strike>): Promise<({ ok: true } & StrikeOutcome) | Fail> {
  const user = await me();
  try {
    const i = Strike.parse(input), r = await submitStrike(user, i.id, i.round, i.index, i.answer, i.hintsUsed, new Date(), await getLocale());
    if (!("unreadable" in r)) revalidatePath("/eleve/recompenses");
    return { ok: true, ...r };
  } catch (e) { return fail(e); }
}

export async function chooseFighterAction(formData: FormData) {
  const user = await me(), page = z.coerce.number().int().min(0).max(500).safeParse(formData.get("page")), seed = z.coerce.number().int().min(1).safeParse(formData.get("seed"));
  if (page.success && seed.success) {
    try { await chooseFighter(user, page.data, seed.data); } catch (e) { if (!(e instanceof LearningError)) throw e; }
  }
  revalidatePath("/eleve", "layout");
  redirect(HOME);
}
