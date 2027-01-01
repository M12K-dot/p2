import Link from "next/link";
import { notFound } from "next/navigation";
import { FURTIF_RANKS as RANKS } from "@p2/pedagogy/client";
import type { Nom } from "@p2/game/src/cites-libres/icones";
import { Art, Etoile, Joueur, VUES, tampon } from "@/components/univers/cites-libres/art";
import { getC } from "@/i18n/cites-server";
import { cn } from "@/lib/cn";
import { requireUser } from "@/server/auth/session";
import { LearningError } from "@/server/learning/service";
import { universeHub } from "@/server/univers/catalog";

const SIGNES: Record<string, Nom> = { "la-guilde": "cle", "la-conquete-des-territoires": "mont", "la-diplomatie": "passage", "le-gouvernement": "loi", "l-economie-du-monde": "ecu", "les-guerres-de-guildes": "bouclier", "les-missions-collectives": "boussole", "la-construction-de-ville": "batir", "le-conseil-des-guildes": "voix", "le-marche-mondial": "nef", "la-grande-menace": "harpon", "les-classes-de-personnages": "etoile", "les-saisons-du-monde": "feuille", "la-revolution": "feu", "le-monde-vivant": "foret" };
/** Le passeport du joueur : son rang, son renom, et un tampon par mode gagné. */
export default async function Passeport() {
  const s = await requireUser({ roles: ["STUDENT"] }), { locale, p } = await getC(), f = p.file;
  const h = await universeHub(s.user.id, "cites-libres", new Date(), locale).catch((e) => { if (e instanceof LearningError) notFound(); throw e; }), won = h.modes.filter((m) => h.items.includes(m.code));
  return (
    <main className="mx-auto max-w-4xl px-4 pb-14">
      <div className="pt-3"><Link href="/univers/cites-libres" className="lien">{p.name}</Link></div>
      <h1 className="decoupe encre mt-3 text-5xl sm:text-7xl">{f.title}</h1>
      <div className="bloc clair mt-8 mr-2 grid gap-x-8 px-5 py-5 sm:grid-cols-[11rem_1fr] sm:px-8">
        <Joueur look={h.me.look} className="w-32 self-center max-sm:mx-auto sm:w-full" />
        <div><p className="text-xl font-bold">{h.me.name}</p><p className="titre text-4xl">{p.ranks[h.rank]}</p><p className="mt-1">{f.points(h.points)}. {h.to ? `${f.next(h.to - h.points, p.ranks[h.rank + 1]!)}.` : f.top}</p>
          <ol className="mt-4 space-y-1.5">{RANKS.map((from, i) => { const to = RANKS[i + 1] ?? from, part = i < h.rank ? 1 : i > h.rank ? 0 : to > from ? (h.points - from) / (to - from) : 1; return <li key={from} className={cn("grid grid-cols-[8.5rem_1fr] items-center gap-3 text-sm", i === h.rank ? "font-bold" : i > h.rank ? "text-encre-3" : "")}>{p.ranks[i]}<span className="jauge"><i style={{ width: `${part * 100}%` }} /></span></li>; })}</ol>
          <p className="mt-4 text-sm leading-snug">{f.how}</p></div>
      </div>
      <h2 className="mt-10 text-3xl">{f.items}</h2>
      {won.length ? <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-4">{won.map((m, i) => <li key={m.code} className="w-28 text-center"><Art svg={tampon(i, SIGNES[m.code] ?? "etoile")} className="mx-auto w-24" /><span className="mt-1 block text-sm leading-tight font-bold">{m.name}</span></li>)}</ul> : <p className="mt-2 max-w-prose">{f.noItems}</p>}
      <ul className="mt-9 space-y-4 pr-2">{h.modes.map((m) => <li key={m.code}><Link href={`/univers/cites-libres/${m.code}`} className="bloc clair flex items-center gap-4 pr-4"><Art svg={VUES[m.code] ?? ""} className="w-24 shrink-0" /><span className="min-w-0 flex-1 py-2"><span className="titre block text-lg">{m.name}</span><span className="text-sm">{p.hub.played(m.played, m.won)}</span></span><span className="flex"><span className="sr-only">{f.stars(m.stars)}</span>{[1, 2, 3].map((k) => <Etoile key={k} on={m.stars >= k} className="w-6" />)}</span></Link></li>)}</ul>
    </main>
  );
}
