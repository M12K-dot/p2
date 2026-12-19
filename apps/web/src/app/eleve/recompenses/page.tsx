import { requireUser } from "@/server/auth/session";
import { rewardsProfile } from "@/server/gamification/service";
import { leaderboardOptInAction } from "@/app/actions/games";
import { Alert, Badge, Card, Stat } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { BadgeIcon } from "@/components/game/badge-icon";
import { cn } from "@/lib/cn";

export const metadata = { title: "Mes récompenses" };

const REASON: Record<string, string> = {
  EXERCISE: "Exercice", LESSON_COMPLETED: "Leçon validée", DIAGNOSTIC: "Diagnostic", GAME: "Jeu",
  BOSS_VICTORY: "Victoire contre le boss", MISSION: "Mission", STREAK: "Série de jours", ASSIGNMENT: "Devoir", ADJUSTMENT: "Ajustement",
};
const fmt = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });
const fmtDay = new Intl.DateTimeFormat("fr-CM", { dateStyle: "long", timeZone: "Africa/Douala" });

function Bar({ value, max, tone }: { value: number; max: number; tone: string }) {
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-craie-2">
      <div className={cn("h-full rounded-full", tone)} style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
    </div>
  );
}

export default async function RecompensesPage() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const p = await rewardsProfile(s.user.id);
  if (!p) return <Alert tone="erreur">Profil élève introuvable.</Alert>;
  const trophies = p.badges.filter((b) => b.isTrophy);
  const badges = p.badges.filter((b) => !b.isTrophy);
  const owned = p.badges.filter((b) => b.awardedAt).length;
  const daily = p.missions.filter((m) => m.kind === "DAILY");
  const weekly = p.missions.filter((m) => m.kind === "WEEKLY");

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-4xl font-extrabold">Mes récompenses</h1>
        <p className="max-w-2xl text-lg text-encre-2">L'XP récompense ce que tu comprends et ta régularité. Elle ne dépend jamais de ta vitesse.</p>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Résumé">
        <Card className="p-4 sm:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-encre-3">Niveau</p>
          <p className="mt-1 font-display text-3xl font-bold text-ndop-700 tabular-nums">{p.level}</p>
          <div className="mt-2" aria-label={`${p.into} XP sur ${p.needed} vers le niveau ${p.level + 1}`}><Bar value={p.into} max={p.needed} tone="bg-soleil-500" /></div>
          <p className="mt-1 text-sm text-encre-3 tabular-nums">{p.into} / {p.needed} XP vers le niveau {p.level + 1}</p>
        </Card>
        <Stat label="XP total" value={p.xpTotal} hint={`${p.weekXp} cette semaine`} tone="soleil" />
        <Stat label="Série" value={`${p.streak.current} j`} hint={p.streak.activeToday ? `Aujourd'hui compte déjà · record ${p.streak.longest} j` : `Travaille aujourd'hui pour la garder · record ${p.streak.longest} j`} tone="laterite" />
      </section>

      <section aria-labelledby="missions" className="grid gap-4 lg:grid-cols-2">
        <h2 id="missions" className="sr-only">Missions</h2>
        {[{ title: "Missions du jour", list: daily, note: "Renouvelées chaque jour à minuit (heure de Douala)." }, { title: "Défis de la semaine", list: weekly, note: "Renouvelés chaque lundi." }].map((grp) => (
          <Card key={grp.title}>
            <h3 className="text-lg font-bold">{grp.title}</h3>
            <p className="text-sm text-encre-3">{grp.note}</p>
            <ul className="mt-3 space-y-3">
              {grp.list.map((m) => (
                <li key={m.code}>
                  <div className="flex items-start justify-between gap-3">
                    <p className={cn("font-semibold", m.done && "text-kola-700")}>{m.title}</p>
                    {m.done ? <Badge tone="kola">Accomplie</Badge> : <span className="shrink-0 text-sm font-semibold text-soleil-700">+{m.rewardXp} XP</span>}
                  </div>
                  <div className="mt-1.5" aria-label={`${Math.min(m.progress, m.target)} sur ${m.target}`}><Bar value={m.progress} max={m.target} tone={m.done ? "bg-kola-500" : "bg-ndop-500"} /></div>
                  <p className="mt-0.5 text-xs text-encre-3 tabular-nums">{Math.min(m.progress, m.target)} / {m.target}</p>
                </li>
              ))}
              {grp.list.length === 0 ? <li className="text-sm text-encre-3">Aucune mission publiée pour l'instant.</li> : null}
            </ul>
          </Card>
        ))}
      </section>

      <section aria-labelledby="trophees" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="trophees" className="text-2xl font-bold">Trophées et badges</h2>
          <p className="text-sm font-semibold text-encre-3">{owned} obtenu{owned > 1 ? "s" : ""} sur {p.badges.length}</p>
        </div>
        {[trophies, badges].map((list, k) => (
          <ul key={k} className={cn("grid gap-3", k === 0 ? "sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3")}>
            {list.map((b) => (
              <li key={b.code} className={cn("flex items-center gap-3 rounded-[var(--radius-card)] border p-4", b.awardedAt ? "border-soleil-300 bg-white shadow-[var(--shadow-relief)]" : "border-trait bg-craie")}>
                <BadgeIcon iconKey={b.iconKey} trophy={b.isTrophy} earned={!!b.awardedAt} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-sm text-encre-2">{b.description}</p>
                  {b.awardedAt ? (
                    <p className="mt-1 text-xs font-semibold text-kola-700">Obtenu le {fmtDay.format(b.awardedAt)}</p>
                  ) : b.progress ? (
                    <div className="mt-1.5">
                      <Bar value={b.progress.done} max={b.progress.target} tone="bg-ndop-400" />
                      <p className="mt-0.5 text-xs text-encre-3 tabular-nums">{Math.min(b.progress.done, b.progress.target)} / {b.progress.target}</p>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg font-bold">Dernières XP</h2>
          {p.recent.length ? (
            <ul className="mt-2 divide-y divide-trait">
              {p.recent.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span><span className="font-semibold">{REASON[r.reason] ?? r.reason}</span> <span className="text-encre-3">· {fmt.format(r.at)}</span></span>
                  <span className="font-semibold tabular-nums text-soleil-700">+{r.amount}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-encre-2">Rien encore : ta première réponse juste te rapportera tes premières XP.</p>}
        </Card>
        <Card>
          <h2 className="text-lg font-bold">Comment on gagne de l'XP</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-encre-2">
            <li>Une réponse juste rapporte {p.rules.exercise.d1}, {p.rules.exercise.d2} ou {p.rules.exercise.d3} XP selon le niveau de l'exercice ; une réponse en partie juste, une part de ce total.</li>
            <li>Chaque indice retire {Math.round(p.rules.hintPenalty * 100)} % de l'XP de l'exercice, sans jamais l'annuler.</li>
            <li>Après {p.rules.softCap} réponses justes dans la journée sur la même compétence, l'XP baisse : passe à une autre compétence pour progresser plus vite.</li>
            <li>Le temps de réponse n'est jamais pris en compte.</li>
          </ul>
        </Card>
      </div>

      <Card>
        <h2 className="text-lg font-bold">Classements</h2>
        <p className="mt-1 text-encre-2">
          {p.leaderboardOptIn
            ? <>Tu apparais dans les classements sous ton pseudonyme <span className="font-mono font-semibold">{p.pseudonym}</span>. Ton vrai nom n'y figure jamais.</>
            : <>Tu n'apparais dans aucun classement. Si tu l'acceptes, seul ton pseudonyme <span className="font-mono font-semibold">{p.pseudonym}</span> sera montré.</>}
        </p>
        <form action={leaderboardOptInAction} className="mt-3">
          <input type="hidden" name="optIn" value={p.leaderboardOptIn ? "0" : "1"} />
          <input type="hidden" name="back" value="/eleve/recompenses" />
          <button className={buttonClass(p.leaderboardOptIn ? "contour" : "primaire", "sm")}>{p.leaderboardOptIn ? "Me retirer des classements" : "Apparaître dans les classements"}</button>
        </form>
      </Card>
    </div>
  );
}
