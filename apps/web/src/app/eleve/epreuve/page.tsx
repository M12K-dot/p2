import Link from "next/link";
import { AddPaper } from "@/components/epreuve/add-paper";
import { PaperTools } from "@/components/epreuve/paper-tools";
import { Icon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { Gauge } from "@/components/ui/gauge";
import { getT } from "@/i18n/server";
import { requireUser } from "@/server/auth/session";
import { paperList } from "@/server/epreuve/service";

export async function generateMetadata() { return { title: (await getT()).t.epreuve.title }; }

/** Accueil de « Mon épreuve » : ajouter, puis retrouver ses épreuves. */
export default async function EpreuvesPage() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const [list, { t: all, locale }] = await Promise.all([paperList(s.user.id), getT()]);
  const t = all.epreuve, day = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "fr-CM", { day: "numeric", month: "long", timeZone: "Africa/Douala" });
  return (
    <div className="space-y-10">
      <header className="max-w-2xl"><h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1><p className="mt-1.5 text-encre-2 sm:text-lg">{t.intro}</p></header>
      {!list.open ? (
        <section aria-labelledby="premium" className="tableau max-w-3xl rounded-[var(--radius-card)] p-5 sm:p-7">
          <h2 id="premium" className="flex items-center gap-2.5 text-2xl font-bold text-craie-jaune"><Icon name="cadenas" size={24} />{t.locked.title}</h2>
          <p className="mt-2 text-lg">{t.locked.text}</p>
          <ul className="mt-4 space-y-2">{t.locked.points.map((p) => <li key={p} className="flex gap-3"><span className="mt-0.5 text-craie-jaune"><Icon name="juste" size={20} /></span>{p}</li>)}</ul>
          <p className="mt-4 font-semibold">{t.locked.ask}</p>
          {list.papers.length ? <p className="mt-1 text-craie-blanche/80">{t.locked.kept}</p> : null}
        </section>
      ) : list.subjects.length ? <AddPaper userId={s.user.id} subjects={list.subjects as ("MATH" | "PHYSICS" | "CHEMISTRY" | "PCT")[]} lang={list.lang} /> : <Card><p className="text-encre-2">{t.noSubject}</p></Card>}
      {list.open || list.papers.length ? (
        <section aria-labelledby="miennes">
          <h2 id="miennes" className="text-2xl font-bold">{t.mine}</h2>
          {list.papers.length ? (
            <ul className="mt-2 divide-y divide-trait border-y border-trait">
              {list.papers.map((p) => {
                const inside = <><span className="block text-lg leading-snug font-bold group-hover:underline">{p.title}</span><span className="block text-sm text-encre-2">{t.subjects[p.subject]} · {t.addedOn(day.format(p.createdAt))}</span></>;
                return (
                  <li key={p.id} className="py-3">
                    {list.open ? (
                      <Link href={`/eleve/epreuve/${p.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-2">
                        <span className="min-w-0 flex-1 basis-60 group-hover:text-ndop-700">{inside}</span>
                        <span className="flex items-center gap-2 text-sm text-encre-2"><Gauge value={p.ready} max={p.questions} tone="juste" className="w-24 shrink-0" />{t.ready(p.ready, p.questions)}</span>
                      </Link>
                    ) : <div className="space-y-1">{inside}<PaperTools paperId={p.id} title={p.title} canRename={false} /></div>}
                  </li>
                );
              })}
            </ul>
          ) : <p className="mt-2 text-encre-2">{t.none}</p>}
        </section>
      ) : null}
    </div>
  );
}
