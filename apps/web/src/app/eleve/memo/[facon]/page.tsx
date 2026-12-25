import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { ExplainWay } from "@/components/memo/ways/explain";
import { MixWay } from "@/components/memo/ways/mix";
import { RoadWay } from "@/components/memo/ways/road";
import { SheetWay } from "@/components/memo/ways/sheet";
import { SpaceWay } from "@/components/memo/ways/space";
import { getT } from "@/i18n/server";
import { WAYS, WAY_ICON, isWay } from "@/lib/memo-ways";
import { requireUser } from "@/server/auth/session";
import { memoBook } from "@/server/memo/service";
import { lessonsOf, routeOf } from "@/server/memo/ways";

type Props = { params: Promise<{ facon: string }>; searchParams: Promise<{ lecon?: string | string[] }> };

export async function generateMetadata({ params }: Props) {
  const { facon } = await params, { t } = await getT();
  return { title: isWay(facon) ? t.memo.methods[WAYS.indexOf(facon)]!.name : t.memo.title };
}

/** Une des cinq façons de mieux retenir, avec les leçons de la classe de l'élève. */
export default async function FaconPage({ params, searchParams }: Props) {
  const { facon } = await params, { lecon } = await searchParams;
  if (!isWay(facon)) notFound();
  const s = await requireUser({ roles: ["STUDENT"] });
  const [book, { t: all }] = await Promise.all([memoBook(s.user.id), getT()]);
  const t = all.memo.ways, lessons = lessonsOf(book);
  // une leçon demandée qui n'est pas au programme de l'élève est simplement ignorée
  const wanted = lessons.find((l) => l.id === lecon)?.id ?? null, props = { userId: s.user.id, lessons, wanted, lang: book.lang };
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-3">
        <Link href="/eleve/memo#methodes" className="inline-block py-1 text-sm font-semibold text-ndop-600 hover:underline">{t.back}</Link>
        <div className="flex items-start gap-3 sm:gap-4">
          <span className="grid size-13 shrink-0 place-items-center rounded-md border-2 border-ndop-700 text-ndop-700"><Icon name={WAY_ICON[facon]} size={28} /></span>
          <h1 className="self-center text-2xl leading-tight font-extrabold sm:text-4xl">{all.memo.methods[WAYS.indexOf(facon)]!.name}</h1>
        </div>
        <p className="text-encre-2 sm:text-lg">{t[facon].intro}</p>
      </header>
      {!lessons.length ? <Card><p className="text-encre-2">{t.empty}</p></Card>
        : facon === "tester" ? <SheetWay {...props} />
        : facon === "espacer" ? <SpaceWay {...props} />
        : facon === "melanger" ? <MixWay {...props} />
        : facon === "expliquer" ? <ExplainWay {...props} />
        : <RoadWay {...props} routes={Object.fromEntries(lessons.flatMap((l) => { const r = routeOf(l.id, book.lang); return r ? [[l.id, r]] : []; }))} />}
    </div>
  );
}
