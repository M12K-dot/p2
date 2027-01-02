"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { answer, choose, createMatch, joinByCode, joinClassMatch, joinLevelMatch, leaveMatch, matchView, revoir, signal, startMatch, stopWatching, switchTeam, watchByCode, watchMatch, type Answered, type MatchView } from "@/server/univers/service";
import { porterInsigne, prendreInsigne } from "@/server/univers/saisons";
import { getLocale } from "@/i18n/server";

type Fail = { ok: false; error: string; reload?: boolean };
type Seen = { ok: true; view: MatchView } | Fail;
/** Où revenir après un formulaire : l'accueil des univers, ou celui de l'univers d'où l'élève vient. */
const BACK = z.enum(["/univers", "/univers/classe-furtive", "/univers/trois-epreuves", "/univers/selection", "/univers/academie-des-sceaux", "/univers/grand-comptoir", "/univers/cent-cartes", "/univers/six-sur-le-terrain", "/univers/atelier-d-or", "/univers/ecole-des-jeux"]);
const ID = z.uuid(), TURN = z.number().int().min(1).max(500);
const me = async () => (await requireUser({ roles: ["STUDENT"] })).user.id;
const fail = (e: unknown): Fail => {
  if (e instanceof LearningError) return { ok: false, error: e.message, reload: e.status === 409 };
  if (e instanceof z.ZodError) return { ok: false, error: "Requête invalide." };
  console.error(e);
  return { ok: false, error: "Une erreur inattendue s'est produite. Réessaie." };
};
/** Une action, puis la partie telle qu'elle est devenue. */
const act = async (id: string, change: (user: string, id: string, lang: "fr" | "en") => Promise<unknown>): Promise<Seen> => {
  const user = await me(), lang = await getLocale();
  try { const m = ID.parse(id); await change(user, m, lang); return { ok: true, view: (await matchView(user, m, { lang }))! }; } catch (e) { return fail(e); }
};

const Create = z.object({ universe: z.string().max(40), mode: z.string().max(60), access: z.enum(["SOLO", "LEVEL", "CODE"]), basket: z.unknown(), config: z.unknown() });
export async function createMatchAction(input: z.input<typeof Create>): Promise<{ ok: true; id: string } | Fail> {
  const user = await me(), lang = await getLocale();
  try { const o = Create.parse(input); return { ok: true, id: await createMatch(user, { ...o, basket: o.basket ?? {}, config: o.config ?? {} }, new Date(), lang) }; } catch (e) { return fail(e); }
}
/** Rejoindre par code, depuis un simple formulaire : marche sans JavaScript. */
export async function joinCodeAction(formData: FormData) {
  const user = await me(), lang = await getLocale(), back = BACK.catch("/univers").parse(formData.get("retour"));
  let id: string;
  try { id = await joinByCode(user, String(formData.get("code") ?? "").slice(0, 20), new Date(), lang); }
  catch (e) { if (e instanceof LearningError) redirect(`${back}?erreur=${encodeURIComponent(e.message)}`); throw e; }
  redirect(`/univers/partie/${id}`);
}
export async function joinWaitingAction(formData: FormData) {
  const user = await me(), lang = await getLocale(), id = ID.safeParse(formData.get("id")), back = BACK.catch("/univers/classe-furtive").parse(formData.get("retour"));
  if (!id.success) redirect(back);
  try { await (formData.get("kind") === "CLASS" ? joinClassMatch : joinLevelMatch)(user, id.data, new Date(), lang); }
  catch (e) { if (e instanceof LearningError) redirect(`${back}?erreur=${encodeURIComponent(e.message)}`); throw e; }
  redirect(`/univers/partie/${id.data}`);
}
export async function startMatchAction(id: string): Promise<Seen> { return act(id, (u, m, l) => startMatch(u, m, new Date(), l)); }
export async function switchTeamAction(id: string): Promise<Seen> { return act(id, (u, m, l) => switchTeam(u, m, l)); }
export async function signalAction(id: string, turn: number, key: number): Promise<Seen> { return act(id, (u, m, l) => signal(u, m, TURN.parse(turn), key, l)); }
export async function chooseAction(id: string, turn: number, choice: unknown): Promise<Seen> { return act(id, (u, m, l) => choose(u, m, TURN.parse(turn), choice, new Date(), l)); }
export async function revoirAction(id: string, turn: number): Promise<Seen> { return act(id, (u, m, l) => revoir(u, m, TURN.parse(turn), new Date(), l)); }
export async function leaveMatchAction(id: string): Promise<{ ok: true } | Fail> {
  const user = await me(), lang = await getLocale();
  try { await leaveMatch(user, ID.parse(id), new Date(), lang); return { ok: true }; } catch (e) { return fail(e); }
}
const Reply = z.object({ id: ID, turn: TURN, answer: z.unknown(), hintsUsed: z.number().int().min(0).max(20) });
export async function answerAction(input: z.input<typeof Reply>): Promise<({ ok: true; view: MatchView | null } & Answered) | Fail> {
  const user = await me(), lang = await getLocale();
  try { const i = Reply.parse(input), r = await answer(user, i.id, i.turn, i.answer, i.hintsUsed, new Date(), lang); return { ok: true, ...r, view: "unreadable" in r ? null : await matchView(user, i.id, { lang }) }; } catch (e) { return fail(e); }
}

// ───────── spectateurs et vitrine ─────────

/** Regarder une partie ouverte aux spectateurs : par son code, ou depuis la liste de son niveau. */
export async function watchAction(formData: FormData) {
  const user = await me(), lang = await getLocale(), back = BACK.catch("/univers").parse(formData.get("retour")), code = formData.get("code");
  let id: string;
  try { if (typeof code === "string") id = await watchByCode(user, code.slice(0, 20), new Date(), lang); else { id = ID.parse(formData.get("id")); await watchMatch(user, id, lang); } }
  catch (e) { if (e instanceof LearningError) redirect(`${back}?erreur=${encodeURIComponent(e.message)}`); if (e instanceof z.ZodError) redirect(back); throw e; }
  redirect(`/univers/partie/${id}`);
}
export async function stopWatchingAction(id: string): Promise<{ ok: true } | Fail> {
  const user = await me();
  try { await stopWatching(user, ID.parse(id)); return { ok: true }; } catch (e) { return fail(e); }
}
const Vitrine = z.object({ univers: z.string().max(40), insigne: z.string().max(40).default(""), prix: z.coerce.number().int().min(0).max(5000).default(0), geste: z.enum(["prendre", "porter"]) });
/** Prendre un insigne au prix affiché, ou choisir celui qu'on porte. */
export async function vitrineAction(formData: FormData) {
  const user = await me(), lang = await getLocale(), o = Vitrine.safeParse(Object.fromEntries(formData));
  if (!o.success || o.data.univers !== "ecole-des-jeux") redirect("/univers");
  const { univers, insigne, prix, geste } = o.data, back = `/univers/${univers}/vitrine`;
  try { if (geste === "prendre") await prendreInsigne(user, univers, insigne, prix, lang); else await porterInsigne(user, univers, insigne || null); }
  catch (e) { if (e instanceof LearningError) redirect(`${back}?erreur=${encodeURIComponent(e.message)}`); throw e; }
  redirect(back);
}
