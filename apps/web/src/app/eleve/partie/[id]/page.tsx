import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { placePath, readPlace } from "@/lib/game-places";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { gameSession } from "@/server/games/service";
import { getT } from "@/i18n/server";
import { GamePlayer } from "@/components/game/game-player";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.games.pageTitle };
}

export default async function PartiePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ de?: string | string[] }> }) {
  const [{ id }, { de }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const s = await requireUser({ roles: ["STUDENT"] });
  const view = await gameSession(s.user.id, id).catch((e) => {
    // une partie d'un autre élève est traitée comme introuvable : on ne confirme pas qu'elle existe
    if (e instanceof LearningError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  });
  const place = readPlace(de) ?? view.game.chapterSlug;
  if (view.status === "ABANDONED") redirect(placePath(place, { game: view.game.code }));
  return <GamePlayer key={view.sessionId} initial={view} place={place} />;
}
