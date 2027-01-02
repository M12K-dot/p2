import Link from "next/link";
import { enterArenaAction } from "@/app/actions/tournoi";
import { Portrait } from "@/components/arena/portrait";
import { Scene } from "@/components/arena/scene";
import { Icon } from "@/components/icons";
import { Submit } from "@/components/forms/submit";
import { Alert } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/cn";
import { whenOf } from "@/lib/when";
import { arenaHub, proposals } from "@/server/arena/service";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.tournoi.title };
}

export default async function TournoiPage({ searchParams }: { searchParams: Promise<{ erreur?: string | string[] }> }) {
  const [sp, s, { t: all, locale }] = await Promise.all([searchParams, requireUser({ roles: ["STUDENT"] }), getT()]);
  const t = all.tournoi;
  const hub = await arenaHub(s.user.id, new Date(), locale).catch((e) => { if (e instanceof LearningError) return e.message; throw e; });
  if (typeof hub === "string") return <Alert tone="attention" title={t.title}>{hub}</Alert>;
  const w = hub.weekly, crowd = proposals("arene-vitrine", 0, locale).slice(0, 4);
  const face = (f: { name: string; look: (typeof crowd)[number]["look"] }, id: string, me = false, aura: 0 | 1 | 2 | 3 = 0) => ({ id, name: f.name, short: f.name.split(" ")[0]!, look: f.look, me, power: 0, aura, rounds: [], out: null, rank: null });

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="max-w-2xl text-encre-2 sm:text-lg">{t.intro(hub.levelName)}</p>
      </header>
      {typeof sp.erreur === "string" ? <Alert tone="attention">{sp.erreur.slice(0, 200)}</Alert> : null}
      {!hub.ready ? <Alert tone="info">{t.notReady}</Alert> : (
        <section aria-labelledby="immediat" className="tableau overflow-hidden rounded-[var(--radius-card)] md:grid md:grid-cols-[1.1fr_1fr] md:items-center">
          <Scene fighters={[face(hub.me, "moi", true, 2), ...crowd.map((c, i) => face(c, String(i), false, i === 1 ? 3 : i === 2 ? 1 : 0))]} label={hub.me.name} />
          <div className="p-5 sm:p-6">
            <h2 id="immediat" className="text-2xl font-extrabold sm:text-3xl">{t.quick.title}</h2>
            <p className="mt-2 leading-snug">{t.quick.text}</p>
            {hub.quick ? <Link href={`/eleve/tournoi/${hub.quick.id}`} className={buttonClass("soleil", "lg", "mt-4 max-sm:w-full")}><Icon name="tournoi" size={22} />{t.quick.resume}</Link> : (
              <form action={enterArenaAction} className="mt-4"><input type="hidden" name="kind" value="QUICK" /><Submit variant="soleil" size="lg" className="max-sm:w-full"><Icon name="tournoi" size={22} />{t.quick.go}</Submit></form>
            )}
            <p className="mt-2 text-sm text-craie-blanche/80">{t.quick.quota}</p>
          </div>
        </section>
      )}

      <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        {hub.ready ? (
          <section aria-labelledby="hebdo">
            <h2 id="hebdo" className="text-2xl font-bold">{t.weekly.title}</h2>
            <p className="mt-1 text-encre-2">{t.weekly.text}</p>
            {w ? (
              <div className="mt-4 border-l-[3px] border-marge pl-4">
                <p className="font-display text-xl font-bold">{t.weekly.live(w.round, w.rounds)}</p>
                <p className="text-encre-2">{t.weekly.standing(w.standing, w.size)}{w.mine && w.out ? `. ${t.weekly.out}` : w.mine && w.played ? `. ${t.weekly.done}` : ""}</p>
                {w.mine && !w.out && !w.played ? <Link href={`/eleve/tournoi/${w.id}`} className={buttonClass("primaire", "md", "mt-3 max-sm:w-full")}>{t.weekly.fight}</Link> : <Link href={`/eleve/tournoi/${w.id}`} className={buttonClass("contour", "md", "mt-3 max-sm:w-full")}>{t.weekly.watch}</Link>}
              </div>
            ) : null}
            <div className="mt-5">
              {w && !hub.next.enrolled ? <p className="mb-1 text-encre-2">{t.weekly.missed}</p> : null}
              <p className="font-bold first-letter:uppercase">{t.weekly.starts(whenOf(hub.next.startsAt, locale))}</p>
              <p className="text-encre-2">{t.weekly.enrolled(hub.next.students)}</p>
              {hub.next.enrolled ? <p className="mt-3 flex items-center gap-2 font-bold text-kola-700"><Icon name="juste" size={22} />{t.weekly.joined}</p> : (
                <form action={enterArenaAction} className="mt-3"><input type="hidden" name="kind" value="WEEKLY" /><Submit className="max-sm:w-full">{t.weekly.join}</Submit></form>
              )}
            </div>
          </section>
        ) : null}
        <section aria-labelledby="moi">
          <h2 id="moi" className="text-2xl font-bold">{t.you}</h2>
          <div className="mt-3 flex items-center gap-4">
            <span className="tableau block w-28 shrink-0 overflow-hidden rounded-[var(--radius-card)] px-2 pt-3"><Portrait look={hub.me.look} /></span>
            <div className="min-w-0"><p className="font-display text-xl leading-tight font-bold">{hub.me.name}</p><Link href="/eleve/tournoi/combattant" className={buttonClass("contour", "sm", "mt-3")}>{t.change}</Link></div>
          </div>
        </section>
      </div>

      <div className="grid gap-10 md:grid-cols-2">
        <section aria-labelledby="champions">
          <h2 id="champions" className="text-2xl font-bold">{t.champions}</h2>
          {hub.champions.length ? (
            <ol className="mt-2 border-t border-trait">{hub.champions.map((c, i) => (
              <li key={i} className={cn("flex items-center gap-3 border-b border-carreau py-2", c.me && "bg-soleil-100 font-bold")}>
                <span className="w-7 shrink-0 text-center font-display text-xl font-bold text-laterite-600">{i + 1}</span><Portrait look={c.look} className="w-12 shrink-0" />
                <span className="min-w-0 flex-1 leading-tight"><span className="block truncate">{c.name}</span><span className="block text-sm font-normal text-encre-2">{t.wins(c.wins)}{c.weekly ? `, ${t.weeklyWins(c.weekly)}` : ""}</span></span>
              </li>
            ))}</ol>
          ) : <p className="mt-2 text-encre-2">{t.noChampion}</p>}
        </section>
        {hub.past.length ? (
          <section aria-labelledby="passes">
            <h2 id="passes" className="text-2xl font-bold">{t.past}</h2>
            <ul className="mt-2 border-t border-trait">{hub.past.map((p) => (
              <li key={p.id} className="border-b border-carreau"><Link href={`/eleve/tournoi/${p.id}`} className="flex items-baseline justify-between gap-3 py-2.5 hover:text-ndop-700 hover:underline"><span>{t.kinds[p.kind]}</span><span className="font-bold">{t.place(p.rank, p.size)}</span></Link></li>
            ))}</ul>
          </section>
        ) : null}
      </div>

      <section aria-labelledby="regles" className="border-t border-trait pt-6">
        <h2 id="regles" className="text-xl font-bold">{t.rules}</h2>
        <ul className="mt-2 max-w-3xl list-disc space-y-1.5 pl-5 text-encre-2 marker:text-marge">{t.rulesList.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
    </div>
  );
}
