import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { gamesForChapter, type GameCard } from "@/server/games/service";
import { startGameFormAction } from "@/app/actions/games";
import { Alert, Badge } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export const metadata = { title: "Jeux du chapitre" };

/** Emblèmes de chaque décor (mêmes formes que sur le plateau). */
function Emblem({ scene }: { scene: string }) {
  const s = { fill: "none", stroke: "currentColor", strokeWidth: 3, strokeLinejoin: "round", strokeLinecap: "round" } as const;
  const shapes: Record<string, React.ReactNode> = {
    portes: <g {...s}><path d="M10 50V26a10 10 0 0 1 20 0v24M34 50V26a10 10 0 0 1 20 0v24" /><path d="M6 50h52" /></g>,
    loupe: <g {...s}><circle cx="27" cy="27" r="13" /><path d="m37 37 13 13" /><path d="M21 27h12" /></g>,
    paires: <g {...s}><rect x="8" y="18" width="18" height="26" rx="4" /><rect x="38" y="18" width="18" height="26" rx="4" /><path d="M26 31h12" /></g>,
    forge: <g {...s}><path d="M14 30h36l-6 14H20Z" /><path d="M24 30V20h16v10M32 14v6" /></g>,
    boss: <g {...s}><path d="M14 50 20 26l12-12 12 12 6 24Z" /><path d="m27 40 5-8 5 8Z" /><path d="M24 30h3M37 30h3" /></g>,
  };
  return <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden>{shapes[scene] ?? shapes.portes}</svg>;
}

function GameTile({ g, chapter }: { g: GameCard; chapter: string }) {
  return (
    <li className={cn("flex flex-col rounded-[var(--radius-card)] border p-5",
      g.boss ? "motif-ndop border-0 text-white sm:col-span-2" : "border-trait bg-white shadow-[var(--shadow-relief)]",
      !g.unlocked && !g.boss && "opacity-80")}>
      <div className="flex items-start gap-4">
        <span className={cn("grid size-16 shrink-0 place-items-center rounded-2xl", g.boss ? "bg-white/10 text-soleil-300" : g.unlocked ? "bg-ndop-50 text-ndop-700" : "bg-craie-2 text-encre-3")}>
          <Emblem scene={g.boss ? "boss" : g.scene} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold">{g.name}</h2>
            {g.boss ? <Badge tone="soleil">Boss de fin de chapitre</Badge> : null}
            {g.inProgress ? <Badge tone="kola">Partie en cours</Badge> : null}
          </div>
          <p className={cn("mt-1", g.boss ? "text-white/85" : "text-encre-2")}>{g.pitch}</p>
          {g.plays > 0 ? (
            <p className={cn("mt-2 text-sm tabular-nums", g.boss ? "text-white/70" : "text-encre-3")}>
              {g.wins} victoire{g.wins > 1 ? "s" : ""} sur {g.plays} partie{g.plays > 1 ? "s" : ""}{g.bestAccuracy !== null ? ` · meilleure précision ${Math.round(g.bestAccuracy * 100)} %` : ""}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {g.unlocked ? (
          <form action={startGameFormAction}>
            <input type="hidden" name="code" value={g.code} />
            <input type="hidden" name="chapter" value={chapter} />
            <button className={buttonClass(g.boss ? "soleil" : "primaire")}>{g.inProgress ? "Reprendre" : g.plays ? "Rejouer" : "Jouer"}</button>
          </form>
        ) : (
          <p className={cn("flex items-start gap-2 text-sm font-semibold", g.boss ? "text-soleil-300" : "text-encre-3")}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden className="mt-0.5 shrink-0"><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="currentColor" /><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
            <span>{g.lockReason}</span>
          </p>
        )}
      </div>
    </li>
  );
}

export default async function JeuxPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ erreur?: string }> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const s = await requireUser({ roles: ["STUDENT"] });
  const data = await gamesForChapter(s.user.id, slug).catch((e) => {
    if (e instanceof LearningError && e.status === 404) notFound();
    throw e;
  });

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link href={`/eleve/chapitre/${slug}`} className="text-sm font-semibold text-ndop-600 hover:underline">← {data.chapterTitle}</Link>
        <h1 className="text-4xl font-extrabold">Jeux du chapitre</h1>
        <p className="max-w-2xl text-lg text-encre-2">
          Chaque jeu s'ouvre quand tu as terminé les leçons qu'il utilise. Les réponses sont corrigées comme dans les leçons : seule la justesse compte, jamais la vitesse.
        </p>
      </header>
      {sp.erreur ? <Alert tone="attention">{sp.erreur.slice(0, 200)}</Alert> : null}
      {data.games.length ? (
        <ul className="grid gap-4 sm:grid-cols-2">{data.games.map((g) => <GameTile key={g.code} g={g} chapter={slug} />)}</ul>
      ) : <Alert tone="info">Aucun jeu n'est encore publié pour ce chapitre.</Alert>}
      <Alert tone="info">Les jeux ont besoin de JavaScript activé dans ton navigateur.</Alert>
    </div>
  );
}
