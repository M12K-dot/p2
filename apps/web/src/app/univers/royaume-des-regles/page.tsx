import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { SoundSwitch } from "@/components/univers/royaume-des-regles/ambiance";
import { Art, DAME, Etoile, Pion, VIEW } from "@/components/univers/royaume-des-regles/art";
import { RecitDebut } from "@/components/univers/royaume-des-regles/recit-debut";
import { getR } from "@/i18n/royaume-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";
import { joinGameByCode, joinWaitingGame } from "./actions";

const TOURNOI = "le-grand-tournoi-des-jeux";
/** Les laques des cases, dans l'ordre du chemin. */
const LAQUES = [["#fff6e6", "#e3c49c"], ["#7fe3cf", "#3fb8a4"], ["#ffc9de", "#e0689a"], ["#fff6e6", "#e3c49c"], ["#d9c6fa", "#8262c9"]] as const;
/** Le royaume : un chemin de quinze cases. Le pion attend sur la première où l'on n'a pas encore joué. */
export default async function Royaume({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, r } = await getR(), t = r.hub, { erreur } = await searchParams;
  const h = await universeHub(s.user.id, "royaume-des-regles", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; });
  const stars = h.modes.reduce((n, m) => n + m.stars, 0), width = h.to ? Math.round(((h.points - h.from) / (h.to - h.from)) * 100) : 100, ici = Math.max(0, h.modes.findIndex((m) => !m.played));
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex items-center gap-2 pt-3"><Link href="/univers" className="r-lien">{t.back}</Link><span className="ml-auto"><SoundSwitch /></span></header>
      <div className="mt-3 grid gap-x-10 gap-y-6 lg:grid-cols-[1fr_22rem] lg:items-end">
        <div className="flex items-end gap-4"><Art svg={DAME} className="w-24 shrink-0 max-sm:hidden sm:w-36" /><div className="pb-2"><h1 className="text-[clamp(2.5rem,10.5vw,4.5rem)] text-balance"><span className="r-enseigne">{r.name}</span></h1><p className="mt-2 max-w-prose text-lg leading-snug font-medium">{r.tag}</p></div></div>
        <Link href="/univers/royaume-des-regles/coffre" className="r-bois r-case !h-auto !flex-row items-end gap-3 !px-4 !pt-3 !pb-0"><Pion look={h.me.look} className="w-20 shrink-0" />
          <span className="min-w-0 flex-1 pb-3"><span className="block text-sm">{t.hello(h.me.name)}</span><span className="r-titre block text-2xl">{r.ranks[h.rank]}</span><span className="mt-2 block h-3 bg-[var(--sable)]"><span className="block h-full bg-[var(--cerise)]" style={{ width: `${width}%` }} /></span><span className="mt-1.5 flex items-center gap-1.5 text-sm font-bold"><span className="underline decoration-2 underline-offset-4">{t.file}</span><Etoile on className="ml-auto w-6" />{stars}</span></span></Link>
      </div>
      {erreur ? <p role="alert" className="mt-6 max-w-xl bg-[var(--cerise)] px-4 py-3 font-bold text-white">{erreur.slice(0, 200)}</p> : null}

      {h.live.length || h.waiting.length ? <section className="r-bois mt-7 grid gap-x-10 gap-y-5 px-5 py-4 sm:grid-cols-2">
        {h.live.length ? <div><h2 className="text-xl">{t.live}</h2><ul className="divide-y-2 divide-[var(--sable)]">{h.live.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 font-bold">{m.name}</span><Link href={`/univers/partie/${m.id}`} className="r-bois r-touche rose petit">{t.resume}</Link></li>)}</ul></div> : null}
        {h.waiting.length ? <div><h2 className="text-xl">{t.waiting}</h2><ul className="divide-y-2 divide-[var(--sable)]">{h.waiting.map((m) => <li key={m.id} className="flex items-center gap-3 py-2"><span className="min-w-0 flex-1 leading-tight"><b>{m.name}</b><span className="block text-sm">{m.kind === "CLASS" ? t.classMatch(m.className ?? "") : t.levelMatch(m.players)}</span></span><form action={joinWaitingGame}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="kind" value={m.kind} /><button className="r-bois r-touche violet petit">{t.join}</button></form></li>)}</ul></div> : null}
      </section> : null}

      <section aria-label={t.wall} className="mt-9"><h2 className="text-2xl">{t.pick}</h2>
        <ol className="r-chemin mt-11">
          {h.modes.map((m, i) => { const or = m.code === TOURNOI, [face, cote] = or ? ["#ffe14a", "#d99b00"] : LAQUES[i % 5]!; return <li key={m.code}>
            <i aria-hidden className="r-pont" />
            <Link href={`/univers/royaume-des-regles/${m.code}`} className={cn("r-bois r-case", or && "max-lg:!grid max-lg:grid-cols-[42%_1fr] max-lg:gap-x-3")} style={{ "--face": face, "--cote": cote } as CSSProperties}>
              <Art svg={VIEW[m.code] ?? ""} className="r-vue" />
              <span className="block px-1"><span className="r-titre mt-2 block text-[1.05rem] sm:text-lg"><span className="sr-only">{or ? `${t.tour}, ` : ""}</span>{m.name}</span><span className="mt-0.5 block text-sm leading-snug">{r.modes[m.code]?.short}</span>
                <span className="mt-1.5 flex items-center gap-0.5"><span className="sr-only">{r.file.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Etoile key={k} on={m.stars >= k} className="w-5" />)}</span><span className="block text-xs">{t.played(m.played, m.won)}</span></span>
            </Link>
            {i === ici ? <Pion look={h.me.look} className="r-pose pointer-events-none absolute -top-9 right-1 w-12" /> : null}</li>; })}
        </ol>
      </section>

      <section className="mt-12 flex flex-wrap items-end justify-between gap-6">
        <form action={joinGameByCode} className="flex flex-wrap items-end gap-3"><label className="font-bold">{t.code}<span className="r-bois mt-1 block"><input name="code" required maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-label={t.codeLabel} className="r-titre block h-12 w-48 bg-transparent px-4 text-2xl tracking-wider uppercase" /></span></label><button className="r-bois r-touche">{t.joinCode}</button></form>
        <RecitDebut first={h.points === 0 && !h.live.length} look={h.me.look} />
      </section>
    </main>
  );
}
