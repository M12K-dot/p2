import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS } from "@p2/pedagogy/client";
import { cle, sceau } from "@p2/game/src/domaine/vignettes";
import { Anneau, Art, Marches, Phalenes, Pion } from "@/components/univers/domaine/art";
import { getD } from "@/i18n/domaine-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const HUB = "/univers/domaine";
/** Le trousseau : titre, points de nuit, clés gagnées, sceaux de saison et phalènes par mode. */
export default async function Trousseau() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, d: t } = await getD();
  const h = await universeHub(s.user.id, "domaine", new Date(), locale).catch((x) => { if (x instanceof LearningError) notFound(); throw x; }), next = h.to ? t.ranks[h.rank + 1]! : null;
  const seals = [0, 1, 2, 3].map((k) => `saison-${k}`), missing = h.modes.filter((m) => !h.items.includes(m.code)).length;
  return (
    <main>
      <div className="d-sombre bg-[#66457f] pb-14 text-[#fff6ea]"><div className="mx-auto max-w-3xl px-4 pt-3">
        <Link href={HUB} className="d-cle petit papier">{t.name}</Link>
        <div className="mt-7 flex items-end gap-5"><Pion look={h.me.look} lamp className="w-28 shrink-0 sm:w-36" /><div className="min-w-0 pb-2"><h1 className="text-[clamp(2.8rem,12vw,5rem)] !leading-[0.9]">{t.book.title}</h1><p className="d-titre mt-3 text-2xl text-[#ffc857] sm:text-3xl">{t.ranks[h.rank]}</p><p className="mt-1 font-bold">{t.book.points(h.points)}</p></div></div>
      </div></div>
      <div className="d-heure"><Marches fill="#fff6ea" /><div className="mx-auto max-w-3xl px-4 pt-7 pb-16">
        <ol className="flex items-end gap-1.5">{FURTIF_RANKS.map((from, i) => { const to = FURTIF_RANKS[i + 1] ?? from, part = h.points >= to || i < h.rank ? 1 : i === h.rank && to > from ? (h.points - from) / (to - from) : i === h.rank ? 1 : 0; return <li key={from} className="flex-1"><span className="block overflow-hidden rounded-t bg-[#f3dcc9]" style={{ height: `${0.9 + i * 0.35}rem` }}><span className="block h-full bg-[#ef5b4c]" style={{ width: `${part * 100}%` }} /></span><span className={cn("mt-1.5 block text-[0.7rem] leading-tight font-bold", i === h.rank ? "" : "max-sm:sr-only")}>{t.ranks[i]}</span></li>; })}</ol>
        <p className="mt-4 font-bold">{next && h.to ? t.book.next(h.to - h.points, next) : t.book.top}</p><p className="mt-1 max-w-prose text-sm">{t.book.how}</p>
        <h2 className="mt-11 text-center text-4xl">{t.book.items}</h2>
        <Anneau className="mx-auto mt-3 w-48" />
        <ul className="-mt-2 flex flex-wrap justify-center gap-x-5 gap-y-6">{[...h.modes.map((m) => ({ k: m.code, svg: cle(m.code) })), ...seals.map((k, i) => ({ k, svg: sceau(i) }))].filter((x) => h.items.includes(x.k)).map((x) => <li key={x.k} className="d-tombe w-24 text-center"><Art svg={x.svg} className="mx-auto w-20" /><span className="mt-1 block text-sm leading-tight font-bold">{t.book.item[x.k]}</span></li>)}</ul>
        <p className="mx-auto mt-5 max-w-sm text-center">{h.items.length ? (missing ? t.book.missing(missing) : "") : t.book.noItems}</p>
        <ul className="mt-11 space-y-1.5">
          {h.modes.map((m) => <li key={m.code}><Link href={`${HUB}/${m.code}`} className="flex items-center gap-3 rounded-lg bg-[#fffdf8] px-4 py-2.5 hover:bg-[#ffe5ae]"><span className="min-w-0 flex-1"><span className="d-titre block text-xl">{m.name}</span><span className="text-sm">{t.hub.played(m.played, m.won)}</span></span><Phalenes n={m.stars} label={t.book.stars(m.stars)} /></Link></li>)}
        </ul>
      </div></div>
    </main>
  );
}
