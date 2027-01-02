import Link from "next/link";
import { chooseFighterAction } from "@/app/actions/tournoi";
import { Portrait } from "@/components/arena/portrait";
import { Icon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button";
import { getT } from "@/i18n/server";
import { proposals } from "@/server/arena/service";
import { requireUser } from "@/server/auth/session";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.tournoi.pick.title };
}

/** Six combattants par page, toujours les mêmes pour un élève : il peut revenir en arrière. */
export default async function Combattant({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const [sp, s, { t: all, locale }] = await Promise.all([searchParams, requireUser({ roles: ["STUDENT"] }), getT()]);
  const t = all.tournoi, page = Math.min(500, Math.max(0, Math.floor(Number(sp.page) || 0)));
  return (
    <div className="space-y-6">
      <header className="flex items-start gap-3">
        <Link href="/eleve/tournoi" aria-label={t.back} className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-ndop-700 bg-white text-ndop-700 hover:bg-ndop-50"><Icon name="retour" /></Link>
        <div><h1 className="souligne text-3xl font-extrabold">{t.pick.title}</h1><p className="mt-2 text-encre-2">{t.pick.text}</p></div>
      </header>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {proposals(s.user.id, page, locale).map((f, i) => (
          <li key={f.seed} className="flex flex-col rounded-[var(--radius-card)] border border-trait">
            <span className="tableau block overflow-hidden rounded-t-[var(--radius-card)] px-6 pt-5 sm:px-12"><Portrait look={f.look} aura={((i % 3) + 1) as 1 | 2 | 3} /></span>
            <form action={chooseFighterAction} className="flex flex-1 flex-col gap-3 p-3">
              <p className="flex-1 font-display text-lg leading-tight font-bold">{f.name}</p>
              <input type="hidden" name="page" value={page} /><input type="hidden" name="seed" value={f.seed} />
              <button className={buttonClass("contour", "sm")} aria-label={`${t.pick.choose} : ${f.name}`}>{t.pick.choose}</button>
            </form>
          </li>
        ))}
      </ul>
      <Link href={`/eleve/tournoi/combattant?page=${page + 1}`} className={buttonClass("primaire", "md", "max-sm:w-full")}>{t.pick.more}</Link>
    </div>
  );
}
