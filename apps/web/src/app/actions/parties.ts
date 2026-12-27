"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionState } from "@/components/forms/action-form";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { LearningError } from "@/server/learning/service";
import { saveRules, setModeStatus, setUniverseStatus, useVersion as backToVersion } from "@/server/univers/catalog";
import { startMatch } from "@/server/univers/service";
import { cancelMatch, createClassMatch } from "@/server/univers/teacher";

/** Parties de classe (enseignant) et réglage des modes (administration). */
const say = (e: unknown): string => {
  if (e instanceof LearningError || e instanceof ForbiddenError) return e.message;
  if (e instanceof z.ZodError) return "Vérifiez les choix du formulaire.";
  console.error(e);
  return "Une erreur inattendue s'est produite. Réessayez.";
};
const teacher = async () => { const s = await requireUser({ roles: ["TEACHER"] }); return { id: s.user.id, roles: s.user.roles }; };

export async function createPartyAction(input: unknown): Promise<{ error: string }> {
  const me = await teacher(); let id: string;
  try { id = await createClassMatch(me, input); } catch (e) { return { error: say(e) }; }
  revalidatePath("/enseignant/parties");
  redirect(`/enseignant/parties/${id}`);
}
export async function startPartyAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await teacher(), id = z.uuid().safeParse(f.get("id")); if (!id.success) return { error: "Partie introuvable." };
  try { await startMatch(me.id, id.data); } catch (e) { return { error: say(e) }; }
  revalidatePath(`/enseignant/parties/${id.data}`); return { ok: "La partie est lancée." };
}
export async function cancelPartyAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await teacher(), id = z.uuid().safeParse(f.get("id")); if (!id.success) return { error: "Partie introuvable." };
  try { await cancelMatch(me, id.data); } catch (e) { return { error: say(e) }; }
  revalidatePath(`/enseignant/parties/${id.data}`); return { ok: "La partie est arrêtée. Les réponses déjà données restent comptées." };
}

const admin = async () => (await requireUser({ roles: ["ADMIN"] })).user.id;
const Toggle = z.object({ id: z.uuid(), what: z.enum(["mode", "univers"]), open: z.enum(["oui", "non"]) });
export async function toggleAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await admin();
  try { const o = Toggle.parse(Object.fromEntries(f)); await (o.what === "mode" ? setModeStatus : setUniverseStatus)(me, o.id, o.open === "oui"); revalidatePath("/admin/univers", "layout"); return { ok: o.open === "oui" ? "Ouvert aux élèves." : "Fermé. Les parties déjà commencées vont au bout." }; } catch (e) { return { error: say(e) }; }
}
export async function saveRulesAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await admin(), id = z.uuid().safeParse(f.get("id")); if (!id.success) return { error: "Mode introuvable." };
  const num = (v: FormDataEntryValue) => Number(String(v).replace(",", ".")), rules: Record<string, number> = {}, pay: Record<string, number> = {};
  for (const [k, v] of f) { if (k.startsWith("r.")) rules[k.slice(2)] = num(v); if (k.startsWith("x.")) pay[k.slice(2)] = num(v); }
  try { const v = await saveRules(me, id.data, rules, pay, String(f.get("note") ?? "")); revalidatePath(`/admin/univers/${id.data}`); return { ok: `Version ${v} enregistrée. Elle sert aux prochaines parties.` }; } catch (e) { return { error: say(e) }; }
}
export async function versionAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await admin(), id = z.uuid().safeParse(f.get("id")), v = z.coerce.number().int().min(1).safeParse(f.get("version")); if (!id.success || !v.success) return { error: "Version introuvable." };
  try { await backToVersion(me, id.data, v.data); revalidatePath(`/admin/univers/${id.data}`); return { ok: `Retour à la version ${v.data}.` }; } catch (e) { return { error: say(e) }; }
}
