import Link from "next/link";
import { Icon } from "@/components/icons";
import { Card } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { Fold } from "@/components/ui/fold";
import { FlashDeck } from "@/components/memo/flash-deck";
import { MemoSkillCard } from "@/components/memo/memo-skill";
import { getT } from "@/i18n/server";
import { WayDone } from "@/components/memo/ways/parts";
import { staggered } from "@/lib/leitner";
import { WAYS, WAY_ICON } from "@/lib/memo-ways";
import { requireUser } from "@/server/auth/session";
import { memoBook } from "@/server/memo/service";

export async function generateMetadata() {
  const { t } = await getT();
  return { title: t.memo.title };
}

/** Carnet mémo : réviser ses cartes, retrouver une technique par compétence, apprendre à mémoriser. */
export default async function MemoPage() {
  const s = await requireUser({ roles: ["STUDENT"] });
  const [book, { t: all }] = await Promise.all([memoBook(s.user.id), getT()]);
  const t = all.memo;
  if (!book.chapters.length) return (
    <div className="space-y-4">
      <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
      <Card><p className="text-encre-2">{t.empty}</p></Card>
    </div>
  );
  const skills = book.chapters.flatMap((c) => c.skills), due = book.due;
  // les compétences à revoir passent devant dans la séance de cartes
  const deck = staggered([...due, ...skills.filter((k) => !k.due)]);

  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <h1 className="souligne text-3xl font-extrabold sm:text-4xl">{t.title}</h1>
        <p className="mt-1.5 text-encre-2 sm:text-lg">{t.intro(book.cards, skills.length)}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.500fr_1fr]">
        <Card className="sm:p-6" lang={book.lang}>
          <h2 className="mb-4 text-xl font-bold sm:text-2xl">{t.session}</h2>
          <FlashDeck userId={s.user.id} cards={deck} groups={book.chapters.map((c) => ({ id: c.slug, label: c.title, skills: c.skills.map((k) => k.id) }))} lessons={Object.fromEntries(skills.flatMap((k) => (k.lesson ? [[k.id, k.lesson]] : [])))} />
        </Card>
        <Card className="flex flex-col gap-3 sm:p-6">
          <h2 className="text-xl font-bold">{t.dueTitle}</h2>
          {due.length ? (
            <>
              <p className="text-encre-2">{t.dueText}</p>
              <ul className="space-y-2" lang={book.lang}>
                {due.slice(0, 6).map((k) => <li key={k.id}><a href={`#memo-${k.id}`} className="flex items-center justify-between gap-3 rounded-xl border-2 border-trait px-3 py-2 font-semibold hover:border-ndop-700"><span className="min-w-0">{k.name}</span><span className="shrink-0 text-sm text-encre-3 tabular-nums">{Math.round((k.mastery ?? 0) * 100)} %</span></a></li>)}
              </ul>
              {due.length > 6 ? <p className="text-sm text-encre-3">{t.dueMore(due.length - 6)}</p> : null}
            </>
          ) : <p className="text-encre-2">{t.dueNone}</p>}
          {book.hasGames ? <Link href="/eleve/jeux/cartes" className={buttonClass("soleil", "md", "mt-auto self-start")}><Icon name="jeux" size={20} />{t.playMemo}</Link> : null}
        </Card>
      </div>

      <section aria-labelledby="methodes">
        <h2 id="methodes" className="scroll-mt-24 text-2xl font-bold sm:text-3xl">{t.howTitle}</h2>
        <p className="mt-1 max-w-2xl text-encre-2">{t.howText}</p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {t.methods.map((m, i) => (
            <li key={m.name} className={`flex flex-col gap-3 rounded-[var(--radius-card)] border border-trait bg-white p-4 sm:p-5 ${i < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}>
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-md border-2 border-ndop-700 text-ndop-700"><Icon name={WAY_ICON[WAYS[i]!]} /></span>
                <div className="min-w-0 space-y-1"><h3 className="text-lg leading-tight font-bold">{m.name}</h3><WayDone userId={s.user.id} way={WAYS[i]!} /></div>
              </div>
              <p className="leading-snug text-encre-2">{m.how}</p>
              <p className="text-sm text-encre-3"><b className="text-laterite-700">{t.ways.noScreen}</b> {m.tonight}</p>
              <Link href={`/eleve/memo/${WAYS[i]!}`} className={buttonClass("primaire", "md", "mt-auto self-start")}>{t.ways.go[WAYS[i]!]}</Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="techniques" className="space-y-3">
        <div><h2 id="techniques" className="text-2xl font-bold sm:text-3xl">{t.bySkill}</h2><p className="mt-1 max-w-2xl text-encre-2">{t.bySkillText}</p></div>
        {book.chapters.map((c) => (
          // une leçon à la fois : le volet garde les techniques d'une leçon loin de celles de la suivante
          <Fold key={c.slug} lang={book.lang} title={<h3>{c.title}</h3>} aside={c.skills.length}>
            <Link href={`/eleve/chapitre/${c.slug}`} className="mb-1 inline-flex min-h-11 items-center font-semibold text-ndop-600 hover:underline">{t.workOn}</Link>
            <ul className="grid gap-3 md:grid-cols-2">{c.skills.map((k) => <li key={k.id} id={`memo-${k.id}`} className="scroll-mt-24"><MemoSkillCard skill={k} t={t} due={k.due} /></li>)}</ul>
          </Fold>
        ))}
      </section>
    </div>
  );
}
