"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { ForbiddenError } from "@/server/authz";
import { system } from "@/server/db";
import { ContentError } from "@/server/content/service";
import { returnProgrammeToReview, reviewProgramme } from "@/server/content/programmes";
import type { ContentState } from "./content";

const db = () => system("relecture des programmes : droits vérifiés par le service");

const fail = (e: unknown): ContentState => {
  if (e instanceof ContentError) return { error: e.message, details: e.details };
  if (e instanceof ForbiddenError) return { error: e.message };
  if (e instanceof z.ZodError) return { error: "Requête invalide." };
  console.error(e);
  return { error: "Une erreur inattendue s'est produite." };
};

function refresh() {
  revalidatePath("/relecture");
  revalidatePath("/relecture/programmes");
  revalidatePath("/admin/programmes");
  revalidatePath("/eleve");
}

export async function syllabusReviewAction(_: ContentState, form: FormData): Promise<ContentState> {
  const s = await requireUser({ roles: ["REVIEWER"], requireTotp: true });
  const decision = form.get("decision") === "APPROVED" ? "APPROVED" : "CHANGES_REQUESTED";
  try {
    await reviewProgramme(db(), { id: s.user.id, roles: s.user.roles }, {
      syllabusId: String(form.get("syllabusId") ?? ""),
      decision,
      comment: String(form.get("comment") ?? "") || undefined,
    });
    refresh();
  } catch (e) { return fail(e); }
  redirect(`/relecture/programmes?avis=${decision === "APPROVED" ? "publie" : "modifications"}`);
}

export async function syllabusReturnAction(_: ContentState, form: FormData): Promise<ContentState> {
  const s = await requireUser({ roles: ["ADMIN"], requireTotp: true });
  try {
    await returnProgrammeToReview(db(), { id: s.user.id, roles: s.user.roles }, String(form.get("syllabusId") ?? ""));
    refresh();
    return { ok: "Programme remis en relecture : il n'est plus visible des élèves jusqu'à la prochaine approbation." };
  } catch (e) { return fail(e); }
}
