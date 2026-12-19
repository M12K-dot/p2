import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { leaderboards, periodLabel, type Period } from "@/server/gamification/leaderboard";
import { loadRewardRules } from "@/server/gamification/service";
import { leaderboardOptInAction } from "@/app/actions/games";
import { Alert, Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export const metadata = { title: "Classement" };

const fmt = new Intl.DateTimeFormat("fr-CM", { timeStyle: "short", timeZone: "Africa/Douala" });

export default async function ClassementPage({ searchParams }: { searchParams: Promise<{ periode?: string }> }) {
  const sp = await searchParams;
  const period: Period = sp.periode === "total" ? "ALL_TIME" : "WEEKLY";
  const s = await requireUser({ roles: ["STUDENT"] });
  const now = new Date();
  const [{ boards, optIn }, rules] = await Promise.all([leaderboards(s.user.id, period, now), loadRewardRules()]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-extrabold">Classement</h1>
        <p className="max-w-2xl text-lg text-encre-2">
          On compte l'XP gagnée : elle vient des bonnes réponses et de la régularité, jamais de la vitesse. Seuls les élèves qui l'ont accepté y figurent, sous leur pseudonyme.
        </p>
      </header>

      <nav aria-label="Période" className="inline-flex rounded-2xl bg-craie-2 p-1">
        {([["WEEKLY", "Cette semaine", "/eleve/classement"], ["ALL_TIME", "Depuis le début", "/eleve/classement?periode=total"]] as const).map(([p, label, href]) => (
          <Link key={p} href={href} aria-current={period === p ? "page" : undefined}
            className={cn("rounded-xl px-4 py-2 text-sm font-semibold", period === p ? "bg-white shadow-[var(--shadow-relief)]" : "text-encre-2 hover:text-encre")}>
            {label}
          </Link>
        ))}
      </nav>

      {!optIn ? (
        <Alert tone="info" title="Tu n'apparais pas dans le classement">
          <form action={leaderboardOptInAction} className="mt-1 flex flex-wrap items-center gap-3">
            <span>Tu peux consulter le classement sans y figurer. Si tu acceptes, seul ton pseudonyme sera visible, et tu pourras te retirer quand tu veux.</span>
            <input type="hidden" name="optIn" value="1" />
            <button className={buttonClass("primaire", "sm")}>Apparaître sous mon pseudonyme</button>
          </form>
        </Alert>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        {boards.map((b) => (
          <Card key={b.id}>
            <h2 className="text-lg font-bold">{b.title}</h2>
            <p className="text-sm text-encre-3">{periodLabel(rules, period, now)}{b.computedAt ? ` · calculé à ${fmt.format(b.computedAt)}` : ""}</p>
            {b.entries.length ? (
              <ol className="mt-3 space-y-1">
                {b.entries.map((e, i) => (
                  <li key={i} className={cn("flex items-center gap-3 rounded-xl px-3 py-2", e.me ? "bg-soleil-100 font-semibold" : i % 2 ? "" : "bg-craie")}>
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full font-display text-sm font-bold tabular-nums",
                      e.rank === 1 ? "bg-soleil-400 text-encre" : e.rank <= 3 ? "bg-ndop-700 text-white" : "bg-craie-2 text-encre-2")}>{e.rank}</span>
                    <span className="min-w-0 flex-1 truncate font-mono">{e.displayName}{e.me ? " (toi)" : ""}</span>
                    <span className="tabular-nums">{e.score} XP</span>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-3 text-encre-2">Personne n'a encore gagné d'XP sur cette période.</p>}
            {optIn && b.me.rank === null ? (
              <p className="mt-3 text-sm text-encre-3">{b.me.score > 0 ? `Tu as ${b.me.score} XP : pas encore dans les ${rules.leaderboard.size} premiers.` : "Gagne tes premières XP de la période pour apparaître."}</p>
            ) : null}
          </Card>
        ))}
      </div>
      {boards.length === 0 ? <Alert tone="info">Aucun classement n'est disponible pour l'instant.</Alert> : null}

      {optIn ? (
        <form action={leaderboardOptInAction}>
          <input type="hidden" name="optIn" value="0" />
          <button className="text-sm font-semibold text-encre-3 underline hover:text-encre">Me retirer des classements</button>
        </form>
      ) : null}
    </div>
  );
}
