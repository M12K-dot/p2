"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError, type Actor } from "@/server/authz";
import { system } from "@/server/db";
import { ContentError, importPackage, newVersion, publish, reviewChapter, submitChapter } from "@/server/content/service";

export type ContentState = { error?: string; details?: string[]; ok?: string } | undefined;

const MAX_BYTES = 1_000_000;
const db = () => system("circuit éditorial : droits vérifiés par le service de contenu");
const actorOf = (s: Awaited<ReturnType<typeof requireUser>>): Actor => ({ id: s.user.id, roles: s.user.roles });

const fail = (e: unknown): ContentState => {
  if (e instanceof ContentError) return { error: e.message, details: e.details };
  if (e instanceof ForbiddenError) return { error: e.message };
  if (e instanceof z.ZodError) return { error: "Requête invalide." };
  console.error(e);
  return { error: "Une erreur inattendue s'est produite." };
};

function refresh() {
  revalidatePath("/admin/contenu");
  revalidatePath("/relecture");
}

export async function importAction(_: ContentState, form: FormData): Promise<ContentState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    const file = form.get("fichier");
    const pasted = String(form.get("json") ?? "");
    let text = pasted.trim();
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_BYTES) return { error: "Fichier trop volumineux (1 Mo au maximum)." };
      text = await file.text();
    }
    if (!text) return { error: "Choisissez un fichier .json ou collez son contenu." };
    if (text.length > MAX_BYTES) return { error: "Contenu trop volumineux (1 Mo au maximum)." };
    let raw: unknown;
    try { raw = JSON.parse(text); } catch { return { error: "Ce n'est pas du JSON valide." }; }
    const r = await importPackage(db(), actorOf(s), raw);
    refresh();
    return {
      ok: `${r!.created ? "Chapitre créé" : r!.newVersion ? `Nouvelle version ${r!.version} ouverte` : "Brouillon mis à jour"} en brouillon : ` +
        `${r!.counts.lessons} leçons, ${r!.counts.exercises} exercices${r!.counts.diagnosticItems ? `, diagnostic de ${r!.counts.diagnosticItems} questions` : ""}. ` +
        "Il reste à le soumettre en relecture.",
    };
  } catch (e) { return fail(e); }
}

const Id = z.object({ chapterId: z.uuid() });

export async function chapterStepAction(_: ContentState, form: FormData): Promise<ContentState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    const { chapterId } = Id.parse({ chapterId: form.get("chapterId") });
    const step = z.enum(["submit", "publish", "new-version"]).parse(form.get("step"));
    if (step === "submit") await submitChapter(db(), actorOf(s), chapterId);
    if (step === "publish") await publish(db(), actorOf(s), chapterId);
    if (step === "new-version") await newVersion(db(), actorOf(s), chapterId);
    refresh();
    return { ok: { submit: "Soumis en relecture.", publish: "Publié : visible des élèves.", "new-version": "Nouvelle version ouverte en brouillon : le chapitre n'est plus visible des élèves jusqu'à la prochaine relecture." }[step] };
  } catch (e) { return fail(e); }
}

export async function reviewAction(_: ContentState, form: FormData): Promise<ContentState> {
  const s = await requireUser({ roles: ["REVIEWER"], requireTotp: true });
  const decision = form.get("decision") === "APPROVED" ? "APPROVED" : "CHANGES_REQUESTED";
  try {
    await reviewChapter(db(), actorOf(s), {
      chapterId: String(form.get("chapterId") ?? ""),
      decision,
      comment: String(form.get("comment") ?? "") || undefined,
    });
    refresh();
  } catch (e) { return fail(e); }
  // Le chapitre quitte la file (renvoyé en brouillon ou approuvé) : retour à la liste.
  redirect(`/relecture?avis=${decision === "APPROVED" ? "approuve" : "modifications"}`);
}
