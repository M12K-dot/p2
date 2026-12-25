"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { abandonGame, startGame, submitRound, type GameView } from "@/server/games/service";
import type { RewardSummary } from "@/server/gamification/service";
import type { Review } from "@/server/learning/review";
import { setLeaderboardOptIn } from "@/server/gamification/service";
import { placePath, readPlace, sessionPath } from "@/lib/game-places";
import type { Difficulty, Verdict } from "@p2/pedagogy";

type Fail = { ok: false; error: string; reload?: boolean };
const CODE = z.string().regex(/^[a-z0-9-]{1,80}$/);
const ID = z.uuid();

const fail = (e: unknown): Fail => {
  if (e instanceof LearningError) return { ok: false, error: e.message, reload: e.status === 403 || e.status === 409 };
  if (e instanceof z.ZodError) return { ok: false, error: "Requête invalide." };
  console.error(e);
  return { ok: false, error: "Une erreur inattendue s'est produite. Réessaie." };
};

const LEVEL = z.coerce.number().int().min(1).max(3);

/** Formulaire « Jouer » : ouvre (ou reprend) la partie puis envoie sur sa page. `chapter` est le lieu d'où part l'élève : il y revient. */
export async function startGameFormAction(formData: FormData) {
  const s = await requireUser({ roles: ["STUDENT"] });
  const code = CODE.safeParse(formData.get("code"));
  const place = readPlace(formData.get("chapter"));
  const level = formData.has("level") ? LEVEL.safeParse(formData.get("level")) : null;
  const back = placePath(place, code.success ? { game: code.data } : {});
  if (level && !level.success) redirect(back);
  if (!code.success) redirect(back);
  let view: GameView;
  try {
    view = await startGame(s.user.id, code.data, level?.data as Difficulty | undefined);
  } catch (e) {
    if (e instanceof LearningError) redirect(placePath(place, { game: code.data, error: e.message }));
    throw e;
  }
  redirect(sessionPath(view.sessionId, view.game.chapterSlug, place));
}

const RoundInput = z.object({
  sessionId: ID,
  roundIndex: z.number().int().min(0).max(50),
  answer: z.unknown(),
  hintsUsed: z.number().int().min(0).max(20),
});

export type RoundActionResult =
  | { ok: true; unreadable: string }
  | { ok: true; verdict: Verdict; solution: string[]; review: Review; damage: number; lifeLost: boolean; view: GameView; rewards: RewardSummary }
  | Fail;

export async function submitRoundAction(input: z.input<typeof RoundInput>): Promise<RoundActionResult> {
  const s = await requireUser({ roles: ["STUDENT"] });
  try {
    const i = RoundInput.parse(input);
    const r = await submitRound(s.user.id, i.sessionId, i.roundIndex, i.answer, i.hintsUsed);
    if ("unreadable" in r) return { ok: true, unreadable: r.unreadable };
    if (r.view.status !== "IN_PROGRESS") {
      revalidatePath(`/eleve/chapitre/${r.view.game.chapterSlug}`, "layout");
      revalidatePath("/eleve/recompenses");
      revalidatePath("/eleve/jeux", "layout");
    }
    return { ok: true, ...r };
  } catch (e) { return fail(e); }
}

export async function abandonGameAction(formData: FormData) {
  const s = await requireUser({ roles: ["STUDENT"] });
  const id = ID.safeParse(formData.get("sessionId"));
  const place = readPlace(formData.get("chapter")), game = CODE.safeParse(formData.get("code"));
  if (id.success) {
    try { await abandonGame(s.user.id, id.data); }
    catch (e) { if (!(e instanceof LearningError)) throw e; }
  }
  redirect(placePath(place, game.success ? { game: game.data } : {}));
}

/** L'élève choisit lui-même d'apparaître (sous son pseudonyme) dans les classements. */
export async function leaderboardOptInAction(formData: FormData) {
  const s = await requireUser({ roles: ["STUDENT"] });
  const optIn = formData.get("optIn") === "1";
  await setLeaderboardOptIn(s.user.id, optIn);
  revalidatePath("/eleve", "layout");
  const back = formData.get("back");
  redirect(back === "/eleve/recompenses" ? "/eleve/recompenses" : "/eleve/classement");
}
