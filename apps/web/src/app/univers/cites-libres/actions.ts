"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { changerEnseigne, choisirMetier, fonder, rejoindre, troquer, verser, voter, type Portee } from "@/server/univers/cites/monde";
import { joinByCode, joinClassMatch, joinLevelMatch } from "@/server/univers/service";

const HUB = "/univers/cites-libres";
type Lang = "fr" | "en";
const moi = async () => ({ user: (await requireUser({ roles: ["STUDENT"] })).user.id, lang: await getLocale() });

/** Entrer dans une partie depuis un simple formulaire : marche sans JavaScript. Le service vérifie le droit d'entrer. */
async function entrer(join: (user: string, lang: Lang) => Promise<string>): Promise<never> {
  const { user, lang } = await moi(); let id: string;
  try { id = await join(user, lang); } catch (e) { if (e instanceof LearningError) redirect(`${HUB}?erreur=${encodeURIComponent(e.message)}`); throw e; }
  redirect(`/univers/partie/${id}`);
}
export async function rejoindreParCode(f: FormData) { await entrer((u, l) => joinByCode(u, String(f.get("code") ?? "").slice(0, 20), new Date(), l)); }
export async function rejoindreAttente(f: FormData) {
  const id = z.uuid().safeParse(f.get("id")); if (!id.success) redirect(HUB);
  await entrer(async (u, l) => { await (f.get("kind") === "CLASS" ? joinClassMatch : joinLevelMatch)(u, id.data, new Date(), l); return id.data; });
}

/**
 * Agir dans le monde, toujours par un formulaire. Aucune action ne reçoit d'identifiant : le service retrouve
 * l'élève connecté, son monde et sa cité, et refuse le reste.
 */
async function agir(f: FormData, page: "monde" | "guilde", ancre: string, act: (user: string, portee: Portee, lang: Lang) => Promise<void>): Promise<never> {
  const { user, lang } = await moi(), portee: Portee = f.get("portee") === "classe" ? "classe" : "niveau", to = (q: Record<string, string>) => `${HUB}/${page}?${new URLSearchParams({ ...(portee === "classe" ? { portee } : {}), ...q })}${ancre ? `#${ancre}` : ""}`;
  try { await act(user, portee, lang); } catch (e) { if (e instanceof LearningError) redirect(to({ erreur: e.message })); if (e instanceof z.ZodError) redirect(to({ erreur: lang === "en" ? "That choice isn't possible." : "Ce choix n'est pas possible." })); throw e; }
  redirect(to({ fait: "1" }));
}
const n = (f: FormData, k: string) => { const x = f.get(k); return typeof x === "string" && /^\d{1,3}$/.test(x) ? Number(x) : -1; };
const enseigne = (f: FormData) => ({ nom: [n(f, "nomA"), n(f, "nomB")], forme: n(f, "forme"), motif: n(f, "motif"), teinte: n(f, "teinte"), spec: n(f, "spec"), devise: n(f, "devise"), appel: f.get("appel") === "" || f.get("appel") === null ? null : n(f, "appel") });
export async function rejoindreGuilde(f: FormData) { await agir(f, "guilde", "", (u, p, l) => rejoindre(u, p, n(f, "cite"), new Date(), l)); }
export async function fonderGuilde(f: FormData) { await agir(f, "guilde", "", (u, p, l) => fonder(u, p, n(f, "cite"), enseigne(f), new Date(), l)); }
export async function enseigneGuilde(f: FormData) { await agir(f, "guilde", "", (u, p, l) => changerEnseigne(u, p, enseigne(f), new Date(), l)); }
export async function metierGuilde(f: FormData) { await agir(f, "guilde", "metier", (u, p, l) => choisirMetier(u, p, n(f, "metier"), new Date(), l)); }
export async function voterMonde(f: FormData) { await agir(f, "monde", "decider", (u, p, l) => voter(u, p, f.get("sujet"), n(f, "choix"), new Date(), l)); }
export async function troquerMonde(f: FormData) { await agir(f, "monde", "halle", (u, p, l) => troquer(u, p, n(f, "donne"), n(f, "prend"), new Date(), l)); }
export async function verserMonde(f: FormData) { await agir(f, "monde", "halle", (u, p, l) => verser(u, p, n(f, "bien"), n(f, "combien"), n(f, "bat"), new Date(), l)); }
