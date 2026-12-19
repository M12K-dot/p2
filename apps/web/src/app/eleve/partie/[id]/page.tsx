import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { gameSession } from "@/server/games/service";
import { GamePlayer } from "@/components/game/game-player";

export const metadata = { title: "Partie" };

export default async function PartiePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const s = await requireUser({ roles: ["STUDENT"] });
  const view = await gameSession(s.user.id, id).catch((e) => {
    // une partie d'un autre élève est traitée comme introuvable : on ne confirme pas qu'elle existe
    if (e instanceof LearningError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  });
  if (view.status === "ABANDONED") redirect(`/eleve/chapitre/${view.game.chapterSlug}/jeux`);
  return <GamePlayer key={view.sessionId} initial={view} />;
}
