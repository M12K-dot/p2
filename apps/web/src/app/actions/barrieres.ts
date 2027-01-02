"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { creerEntreAmis, entrer, entrerParCode } from "@/server/univers/barrieres/campagnes";
import { arreter, commencer, geste, repondre, type Reponse } from "@/server/univers/barrieres/jeu";
import { voir, type CampagneVue } from "@/server/univers/barrieres/vue";
import { getLocale } from "@/i18n/server";

/** Les actions d'un élève dans une campagne. Le serveur vérifie, arbitre, et rend la campagne telle qu'elle est devenue. */
type Fail = { ok: false; error: string; reload?: boolean };
type Seen = { ok: true; view: CampagneVue } | Fail;
type Lang = "fr" | "en";
const ID = z.uuid(), ICI = "/univers/academie-des-sceaux/barrieres";
const me = async () => (await requireUser({ roles: ["STUDENT"] })).user.id;
const fail = (e: unknown): Fail => {
  if (e instanceof LearningError) return { ok: false, error: e.message, reload: e.status === 409 };
  if (e instanceof z.ZodError) return { ok: false, error: "Requête invalide." };
  console.error(e);
  return { ok: false, error: "Une erreur inattendue s'est produite. Réessaie." };
};
const act = async (id: string, f: (user: string, id: string, now: Date, lang: Lang) => Promise<unknown>): Promise<Seen> => {
  const user = await me(), lang = await getLocale();
  try { const c = ID.parse(id); await f(user, c, new Date(), lang); return { ok: true, view: (await voir(user, c, { lang }))! }; } catch (e) { return fail(e); }
};

export async function ouvrirCampagneAction(input: { jours: number; basket: unknown }): Promise<{ ok: true; id: string } | Fail> {
  const user = await me(), lang = await getLocale();
  try { return { ok: true, id: await creerEntreAmis(user, { jours: input.jours, basket: input.basket ?? {} }, new Date(), lang) }; } catch (e) { return fail(e); }
}
/** Entrer depuis la liste, ou avec un code : de simples formulaires, qui marchent sans JavaScript. */
const versCampagne = async (f: (user: string, lang: Lang) => Promise<string>) => {
  const user = await me(), lang = await getLocale(); let id: string;
  try { id = await f(user, lang); } catch (e) { if (e instanceof LearningError) redirect(`${ICI}?erreur=${encodeURIComponent(e.message)}`); if (e instanceof z.ZodError) redirect(ICI); throw e; }
  redirect(`${ICI}/${id}`);
};
export async function entrerCampagneAction(formData: FormData) { await versCampagne(async (u, l) => { const id = ID.parse(formData.get("id")); await entrer(u, id, new Date(), l); return id; }); }
export async function codeCampagneAction(formData: FormData) { await versCampagne((u, l) => entrerParCode(u, String(formData.get("code") ?? "").slice(0, 20), new Date(), l)); }

export async function commencerAction(id: string, choix: unknown): Promise<Seen> { return act(id, (u, c, n, l) => commencer(u, c, choix, n, l)); }
export async function arreterAction(id: string, essai: string): Promise<Seen> { return act(id, (u, c, n, l) => arreter(u, c, ID.parse(essai), n, l)); }
export async function gesteAction(id: string, g: unknown): Promise<Seen> { return act(id, (u, c, n, l) => geste(u, c, g, n, l)); }
const Rep = z.object({ id: ID, essai: ID, rang: z.number().int().min(0).max(20), answer: z.unknown(), hintsUsed: z.number().int().min(0).max(20) });
export async function repondreAction(input: z.input<typeof Rep>): Promise<({ ok: true; view: CampagneVue | null } & Reponse) | Fail> {
  const user = await me(), lang = await getLocale();
  try { const i = Rep.parse(input), r = await repondre(user, i.id, i.essai, i.rang, i.answer, i.hintsUsed, new Date(), lang); return { ok: true, ...r, view: "unreadable" in r ? null : await voir(user, i.id, { lang }) }; } catch (e) { return fail(e); }
}
