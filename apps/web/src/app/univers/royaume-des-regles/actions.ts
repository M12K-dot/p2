"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { joinByCode, joinClassMatch, joinLevelMatch } from "@/server/univers/service";

const HUB = "/univers/royaume-des-regles";
/** Entrer dans une partie depuis un simple formulaire : marche sans JavaScript. Le service vérifie le droit d'entrer. */
async function enter(join: (user: string, lang: "fr" | "en") => Promise<string>): Promise<never> {
  const user = (await requireUser({ roles: ["STUDENT"] })).user.id, lang = await getLocale();
  let id: string;
  try { id = await join(user, lang); } catch (e) { if (e instanceof LearningError) redirect(`${HUB}?erreur=${encodeURIComponent(e.message)}`); throw e; }
  redirect(`/univers/partie/${id}`);
}
export async function joinGameByCode(form: FormData) { await enter((u, l) => joinByCode(u, String(form.get("code") ?? "").slice(0, 20), new Date(), l)); }
export async function joinWaitingGame(form: FormData) {
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) redirect(HUB);
  await enter(async (u, l) => { await (form.get("kind") === "CLASS" ? joinClassMatch : joinLevelMatch)(u, id.data, new Date(), l); return id.data; });
}
