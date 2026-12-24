import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { gamesForChapter } from "@/server/games/service";
import { Alert } from "@/components/ui/card";
import { GameTile } from "@/components/game/game-tile";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.games.chapterTitle };
}

export default async function JeuxPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const s = await requireUser({ roles: ["STUDENT"] });
  const data = await gamesForChapter(s.user.id, slug).catch((e) => {
    if (e instanceof LearningError && e.status === 404) notFound();
    throw e;
  });
  if (data.classBoss) redirect("/eleve/jeux");
  const { t: { games: t } } = await getT();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link href={`/eleve/chapitre/${slug}`} className="text-sm font-semibold text-ndop-600 hover:underline">← {data.chapterTitle}</Link>
        <h1 className="text-4xl font-extrabold">{t.chapterTitle}</h1>
        <p className="max-w-2xl text-lg text-encre-2">{t.chapterIntro}</p>
      </header>
      {sp.erreur ? <Alert tone="attention">{sp.erreur.slice(0, 200)}</Alert> : null}
      {data.games.length ? <ul className="grid gap-4 md:grid-cols-2">{data.games.map((g) => <GameTile key={g.code} g={g} chapter={slug} t={t} />)}</ul> : <Alert tone="info">{t.none}</Alert>}
      <Alert tone="info">{t.needsJs}</Alert>
    </div>
  );
}
