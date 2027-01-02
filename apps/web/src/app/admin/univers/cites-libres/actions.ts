"use server";

import { revalidatePath } from "next/cache";
import type { ActionState } from "@/components/forms/action-form";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { reglerMondes } from "@/server/univers/cites/gestion";

/** Réglages du monde qui dure. Le service revérifie chaque borne et écrit au journal. */
export async function reglerMondesAction(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await requireUser({ roles: ["ADMIN"] }), regles: Record<string, number> = {};
  for (const [k, v] of f) if (k.startsWith("r.")) regles[k.slice(2)] = Number(String(v).replace(",", "."));
  try { await reglerMondes(s.user.id, { regles, pause: f.get("pause") === "on" }); } catch (e) { if (e instanceof LearningError) return { error: e.message }; throw e; }
  revalidatePath("/admin/univers/cites-libres"); return { ok: "Réglages enregistrés. Ils valent dès la prochaine visite d'un élève." };
}
