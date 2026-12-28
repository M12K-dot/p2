import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as RANKS } from "@p2/pedagogy/client";
import { Art, ChapterSeal, Detective, Medal, VIEW } from "@/components/univers/bureau-des-ombres/art";
import { getB } from "@/i18n/bureau-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

/** Le casier du détective : grade, flair, médailles et affaires classées. */
export default async function Casier() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, b } = await getB(), f = b.file;
  const h = await universeHub(s.user.id, "bureau-des-ombres", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const solved = h.modes.filter((m) => h.items.includes(m.code));
  const won = new Set(h.items.filter((x) => x.startsWith("cas-"))), seasons = [...new Set([...won].map((x) => Number(x.split("-")[1])))].sort((x, y) => x - y), q = b.suite;
  return (
    <main className="mx-auto max-w-4xl px-4 pb-14">
      <div className="pt-3"><Link href="/univers/bureau-des-ombres" className="lien">{b.name}</Link></div>
      <h1 className="mt-3 text-5xl sm:text-7xl"><span className="store">{f.title}</span></h1>
      <div className="papier mt-6 grid gap-x-8 px-5 pt-5 sm:grid-cols-[13rem_1fr] sm:px-8">
        <Detective look={h.me.look} className="w-40 self-end max-sm:order-last max-sm:mx-auto sm:w-full" />
        <div className="pb-6"><p className="text-xl font-bold">{h.me.name}</p><p className="plaque text-4xl">{b.ranks[h.rank]}</p><p className="mt-1">{f.points(h.points)}. {h.to ? f.next(h.to - h.points, b.ranks[h.rank + 1]!) : f.top}</p>
          <ol className="mt-4 space-y-1">{RANKS.map((from, i) => { const to = RANKS[i + 1] ?? from, part = i < h.rank ? 1 : i > h.rank ? 0 : to > from ? (h.points - from) / (to - from) : 1; return <li key={from} className={cn("grid grid-cols-[8rem_1fr] items-center gap-3 text-sm", i === h.rank ? "font-bold" : i > h.rank ? "text-encre-3" : "")}>{b.ranks[i]}<span className="block h-1.5 bg-[var(--brouillard)]"><span className="block h-full bg-[var(--rouge)]" style={{ width: `${part * 100}%` }} /></span></li>; })}</ol>
          <p className="mt-4 text-sm leading-snug">{f.how}</p></div>
      </div>
      <ul className="mt-8">{h.modes.map((m) => <li key={m.code} className="border-b border-[var(--ardoise)]"><Link href={`/univers/bureau-des-ombres/${m.code}`} className="flex items-center gap-4 py-2.5 hover:bg-[var(--nuit)]"><Art svg={VIEW[m.code] ?? ""} className="w-20 shrink-0" /><span className="min-w-0 flex-1"><span className="plaque block text-lg">{m.name}</span><span className="text-sm text-[var(--brouillard)]">{b.hub.played(m.played, m.won)}</span></span><span className="flex"><span className="sr-only">{f.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Medal key={k} on={m.stars >= k} className="w-7" />)}</span></Link></li>)}</ul>
      <h2 className="mt-10 text-3xl">{f.items}</h2>
      {solved.length ? <ul className="mur mt-5 grid grid-cols-3 gap-5 sm:grid-cols-5">{solved.map((m) => <li key={m.code}><i aria-hidden className="punaise" /><span className="photo"><Art svg={VIEW[m.code] ?? ""} className="vue" /><span className="mt-1.5 block text-sm leading-tight font-bold">{m.name}</span></span></li>)}</ul> : <p className="mt-2 max-w-prose">{f.noItems}</p>}
      <h2 className="mt-10 text-3xl">{q.file.seals}</h2>
      {seasons.length ? <ul className="mt-4 space-y-5">{seasons.map((k) => { const story = q.seasons[k % q.seasons.length]!; return <li key={k} className="bg-[var(--nuit)] px-4 py-3"><p className="plaque text-xl">{story.title}</p><ol className="mt-2 grid gap-3 sm:grid-cols-4">{story.chapters.map((c, i) => { const on = won.has(`cas-${k}-${i}`); return <li key={c.t} className="flex items-center gap-3"><ChapterSeal on={on} className="w-12 shrink-0" /><span className="leading-tight"><b className="block">{on ? c.t : "?"}</b><span className="text-sm text-[var(--brouillard)]">{q.file.seal(i + 1)}</span></span></li>; })}</ol></li>; })}</ul> : <p className="mt-2 max-w-prose">{q.file.noSeals}</p>}
    </main>
  );
}
