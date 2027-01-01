"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getLocale } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { joinByCode, joinClassMatch, joinLevelMatch } from "@/server/univers/service";

/** Rejoindre une partie depuis la vallée : une erreur y ramène. Marche sans JavaScript. */
const HUB = "/univers/age-de-l-etincelle";
const enter = async (join: (user: string, lang: "fr" | "en") => Promise<string>) => {
  const user = (await requireUser({ roles: ["STUDENT"] })).user.id, lang = await getLocale(); let id: string;
  try { id = await join(user, lang); } catch (e) { if (e instanceof LearningError) redirect(`${HUB}?erreur=${encodeURIComponent(e.message)}`); throw e; }
  redirect(`/univers/partie/${id}`);
};
export async function joinValleyCodeAction(formData: FormData) { return enter((u, l) => joinByCode(u, String(formData.get("code") ?? "").slice(0, 20), new Date(), l)); }
export async function joinValleyWaitingAction(formData: FormData) {
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect(HUB);
  return enter(async (u, l) => { await (formData.get("kind") === "CLASS" ? joinClassMatch : joinLevelMatch)(u, id.data, new Date(), l); return id.data; });
}
