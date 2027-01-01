"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sceaux } from "@p2/pedagogy";
import type { ActionState } from "@/components/forms/action-form";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError, type Actor } from "@/server/authz";
import { LearningError } from "@/server/learning/service";
import { arreterCampagne, creerGrande, creerPourClasses, dissoudreAlliance, enregistrer, exclure, relireLoi, reprendreVersion } from "@/server/univers/barrieres/gestion";

/** Mener une campagne (enseignant, administration) et en régler les nombres (administration). Le droit est revérifié dans chaque fonction appelée. */
const L = sceaux.loi, T = "/enseignant/parties/barrieres", A = "/admin/univers/barrieres";
const say = (e: unknown): string => {
  if (e instanceof LearningError || e instanceof ForbiddenError) return e.message;
  if (e instanceof z.ZodError) return `Vérifiez les choix du formulaire : ${e.issues[0]?.message ?? ""}`;
  console.error(e); return "Une erreur inattendue s'est produite. Réessayez.";
};
const actor = async (...roles: ("TEACHER" | "ADMIN")[]): Promise<Actor> => { const s = await requireUser({ roles }); return { id: s.user.id, roles: s.user.roles }; };
const commun = (f: FormData) => ({ name: String(f.get("name") ?? ""), jours: Number(f.get("jours")), colonies: Number(f.get("colonies")), debut: f.get("debut") ? `${String(f.get("debut"))}T00:00:00+01:00` : null, basket: { subjects: f.getAll("matiere").map(String), chapters: [], difficulty: Number(f.get("difficulte") ?? 1) } });

export async function ouvrirClasseAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await actor("TEACHER"); let id: string;
  try { id = await creerPourClasses(me, { ...commun(f), classIds: f.getAll("classe").map(String), code: f.get("code") === "oui" }); } catch (e) { return { error: say(e) }; }
  revalidatePath(T); redirect(`${T}/${id}`);
}
export async function ouvrirGrandeAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await actor("ADMIN"); let id: string;
  try { id = await creerGrande(me, { ...commun(f), format: f.get("format"), levelIds: f.getAll("niveau").map(String), schoolIds: f.getAll("ecole").map(String) }); } catch (e) { return { error: say(e) }; }
  revalidatePath(A); redirect(`${A}/${id}`);
}

const Mod = z.object({ id: z.uuid(), quoi: z.enum(["loi-oui", "loi-non", "dissoudre", "retirer", "reprendre", "arreter"]), cible: z.uuid().optional() });
const DIT = { "loi-oui": "La loi est en vigueur.", "loi-non": "La loi est refusée, et ses points sont rendus.", dissoudre: "L'alliance est dissoute.", retirer: "L'élève est retiré. Ses points restent gardés.", reprendre: "L'élève peut revenir jouer.", arreter: "La campagne est arrêtée. Rien n'est effacé." } as const;
export async function modererAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await actor("TEACHER", "ADMIN");
  try {
    const o = Mod.parse(Object.fromEntries(f)), c = o.cible ?? "";
    if (o.quoi === "loi-oui" || o.quoi === "loi-non") await relireLoi(me, o.id, c, o.quoi === "loi-oui"); else if (o.quoi === "dissoudre") await dissoudreAlliance(me, o.id, c); else if (o.quoi === "arreter") await arreterCampagne(me, o.id); else await exclure(me, o.id, c, o.quoi === "retirer");
    revalidatePath(`${T}/${o.id}`); revalidatePath(`${A}/${o.id}`); return { ok: DIT[o.quoi] };
  } catch (e) { return { error: say(e) }; }
}

/** Le formulaire des réglages, remis en forme. Chaque nombre porte son chemin ; le schéma vérifie tout ensuite. */
export async function reglerAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await actor("ADMIN"), raw: Record<string, unknown> = {}, put = (path: string, v: unknown) => { const k = path.split("."); let o = raw; for (const x of k.slice(0, -1)) o = (o[x] ??= {}) as Record<string, unknown>; o[k.at(-1)!] = v; };
  for (const [k, v] of f) if (k.startsWith("n.") && /^n(\.[a-zA-Z-]{1,24}){1,3}$/.test(k)) put(k.slice(2), Number(String(v).replace(",", ".")));
  for (const k of L.LOIS) { put(`lois.${k}.ouverte`, f.has(`b.lois.${k}.ouverte`)); put(`lois.${k}.relire`, f.has(`b.lois.${k}.relire`)); }
  put("campagne.tardive", f.has("b.campagne.tardive")); put("ouverts", f.getAll("ouverts").map(String)); put("evenements.choix", f.getAll("evenements").map(String)); put("missions.choix", f.getAll("missions").map(String));
  put("colonies", L.COLONIES.filter((c) => f.has(`c.${c}`)).map((code) => ({ code, place: Number(f.get(`c.${code}.place`)), difficulte: Number(f.get(`c.${code}.difficulte`)), seuil: Number(f.get(`c.${code}.seuil`)), matieres: f.getAll(`c.${code}.matieres`).map(String) })).sort((a, b) => a.place - b.place).map(({ place, ...c }) => (void place, c)));
  try { const v = await enregistrer(me, raw, String(f.get("note") ?? "")); revalidatePath(`${A}/reglages`); return { ok: `Version ${v} enregistrée. Elle sert aux prochaines campagnes ; celles en cours gardent la leur.` }; } catch (e) { return { error: say(e) }; }
}
export async function reprendreAction(_: ActionState, f: FormData): Promise<ActionState> {
  const me = await actor("ADMIN"); try { const n = z.coerce.number().int().min(1).parse(f.get("version")), v = await reprendreVersion(me, n); revalidatePath(`${A}/reglages`); return { ok: `Version ${n} remise en service, sous le numéro ${v}.` }; } catch (e) { return { error: say(e) }; }
}
