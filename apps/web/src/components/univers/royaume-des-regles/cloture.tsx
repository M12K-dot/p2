"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf, royaume } from "@p2/pedagogy/client";
import { MathText } from "@/components/learning/math-text";
import { useR } from "@/i18n/royaume-client";
import type { RoyaumeTexte } from "@/i18n/royaume";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Art, COURONNE, Etoile, FIN, MAISON, Pion, cover } from "./art";
import { butDit, loiDite, nomDuJeu } from "./recit";

const SINCE = "p2-royaume-depuis";
/** Ce que la partie cachait, ou ce qu'elle a laissé derrière elle. */
export function verite(v: MatchView, r: RoyaumeTexte): { texte: string; plus?: string[] } | null {
  const a = r.act, t = r.truth, me = v.me, qui = (i: number) => (i === me ? r.play.you : v.seats[i]!.short);
  switch (v.mode) {
    case "le-jeu-inconnu": { const w = v.world as royaume.InconnuView; return w.but && { texte: t.goal(butDit(r, w.but)) }; }
    case "la-regle-cachee": { const w = v.world as royaume.CacheeView; return w.loi && { texte: loiDite(r, w.loi, w.ou) }; }
    case "le-contrat": { const w = v.world as royaume.ContratView; return w.clauses.length ? { texte: a.contract, plus: w.clauses.map((c) => `${r.clauses[c.c]![0]}${c.rayee ? ` (${a.struck})` : ""}`) } : null; }
    case "le-pari-intellectuel": { const w = v.world as royaume.PariView; return me === null ? null : { texte: t.deals(w.joueurs[me]!.tenues, w.donnes) }; }
    case "le-jeu-inverse": { const w = v.world as royaume.InverseView; return w.passee && { texte: `${w.passee.question}${r.colon}${w.passee.reponse}` }; }
    case "le-jeu-des-alliances": { const w = v.world as royaume.AlliancesView; return w.maison && { texte: t.houses, plus: w.total.map((n, m) => `${r.maisons[m]} (${n})${r.colon}${w.maison!.flatMap((x, i) => (x === m ? [qui(i)] : [])).join(", ")}`) }; }
    case "la-double-verite": { const w = v.world as royaume.VeriteView; return w.passee && { texte: `${w.passee.dit}${r.colon}${w.passee.vrai}` }; }
    case "le-jeu-a-information-incomplete": { const w = v.world as royaume.IncompleteView; return w.passes.length ? { texte: a.pastAdvice, plus: w.passes.map((p) => { const d = r.dossiers[p.d]!; return `${d.q} ${p.dit === p.bon ? a.wasRight(d.noms[p.dit]!) : a.wasWrong(d.noms[p.dit]!, d.noms[p.bon]!)}.`; }) } : null; }
    case "le-defi-du-maitre-du-jeu": { const w = v.world as royaume.MaitreView; return { texte: t.law, plus: royaume.ARTICLES.map((k, i) => `${r.articles[k]![0]}${r.colon}${r.articles[k]![1][w.loi[i]!]}`) }; }
    case "la-realite-inversee": { const w = v.world as royaume.RealiteView, m = r.mondes[w.monde]!; return { texte: `${m.t}. ${t.world}${r.colon}`, plus: w.suites.filter((x) => x.vrai).map((x) => m.s[x.k]!) }; }
    case "le-jeu-sans-hasard": { const w = v.world as royaume.HasardView; return { texte: a.taken(w.pris[w.mine], w.pris[1 - w.mine]!) }; }
    case "le-grand-tournoi-des-jeux": { const w = v.world as royaume.TournoiView; return { texte: a.table, plus: w.places.map((p, k) => { const x = w.tirage[k]!; return `${nomDuJeu(r, x)}${r.colon}${v.seats.filter((s) => p[s.i] === 1).map((s) => qui(s.i)).join(", ")}`; }) }; }
    default: return null;
  }
}
/** La raison de la fin, en une phrase. */
export const raison = (r: RoyaumeTexte, x: string) => { const m = /^maison-(\d)$/.exec(x); return m ? r.maisonGagne(r.maisons[Number(m[1])]!) : r.reasons[x] ?? ""; };
/** La fin : la couronne tombe sur le pion, ou la pièce se couche comme un roi qui abandonne. */
export function Cloture({ v, volume }: { v: MatchView; /** La scène en volume reste visible derrière le titre. */ volume?: boolean }) {
  const r = useR(), e = r.end, a = useAmbiance(), end = v.end!, me = v.me === null ? null : v.seats[v.me]!, draw = end.reason === "egalite" || end.reason === "maison-egalite", won = me ? end.mine : end.won, [rest, setRest] = useState(false), what = verite(v, r);
  const old = rankOf(end.merit.points - end.merit.gained), now = rankOf(end.merit.points), up = !!me && now.rank > old.rank, pct = (x: number) => (now.to ? Math.max(0, Math.min(100, ((x - now.from) / (now.to - now.from)) * 100)) : 100), star = me ?? v.seats[(end.results.find((x) => x.won) ?? end.results[0])?.seat ?? 0]!, maison = v.mode === "le-jeu-des-alliances" ? (v.world as royaume.AlliancesView).maison : null;
  useEffect(() => {
    a.play(won ? "victoire" : "defaite");
    try { const n = Date.now(), from = Number(sessionStorage.getItem(SINCE)) || n; sessionStorage.setItem(SINCE, String(from)); setRest(n - from > 40 * 60_000); } catch { /* rien */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const title = won ? e.win : draw ? e.draw : e.lose, dit = me && !end.mine && end.won && !v.teams && end.reason !== "contrat-rempli" ? `${raison(r, end.reason)} ${e.elsewhere}` : raison(r, end.reason), etoiles = [1, 2, 3].map((k) => <span key={k} className="r-pose" style={{ animationDelay: `${250 + k * 200}ms` }}><Etoile on={end.stars >= k} cerne className={k === 2 ? "w-20" : "w-16"} /></span>);
  return (
    <section aria-live="polite" className={volume ? "" : "pb-12"}>
      {volume ? (
        <div className="flex min-h-[78dvh] flex-col items-center px-4 pt-[max(1.2rem,env(safe-area-inset-top))] pb-6 text-center">
          <h1 className="text-[clamp(2.6rem,11vw,5.2rem)]"><span className="r-enseigne" style={{ "--cote": won ? "var(--cerise)" : "var(--violet)" } as React.CSSProperties}>{title}</span></h1>
          <div className="r-bois mt-auto px-6 py-3"><p className="text-lg leading-snug font-bold">{dit}</p>{me ? <p className="mt-2 flex items-end justify-center gap-1"><span className="sr-only">{r.file.stars(end.stars)}</span>{etoiles}</p> : null}</div>
        </div>
      ) : <div className="relative isolate overflow-hidden">
        <Art svg={cover(won ? FIN.gagne : FIN.perdu)} className="r-ouvre absolute inset-0 -z-10 [&>svg]:h-full" />
        <div className="mx-auto grid max-w-5xl gap-x-8 px-4 pt-8 sm:grid-cols-[1.35fr_1fr] sm:items-end sm:pt-12">
          <div className="pb-4 sm:pb-14">
            <h1 className="text-[clamp(2.6rem,11vw,5.2rem)]"><span className="r-enseigne" style={{ "--cote": won ? "var(--cerise)" : "var(--violet)" } as React.CSSProperties}>{title}</span></h1>
            <p className="mt-3 text-xl leading-snug font-bold">{dit}</p>
            {me ? <p className="mt-4 flex items-end gap-2"><span className="sr-only">{r.file.stars(end.stars)}</span>{etoiles}</p> : null}
          </div>
          <div className="relative mx-auto w-40 pb-4 sm:w-60 sm:pb-8">{won ? <Art svg={COURONNE} className="r-couronne relative z-10 mx-auto -mb-[16%] w-[52%]" /> : null}<Pion look={star.look} team={v.teams ? star.team : undefined} className={cn(!won && !draw && "r-tombe")} /></div>
        </div>
      </div>}
      <div className={volume ? "bg-[var(--ciel)] pt-1 pb-12" : ""}><div className="mx-auto max-w-5xl px-4">
        <div className="r-bois mt-6 grid gap-x-10 gap-y-5 px-5 py-5 sm:grid-cols-2 sm:px-8">
          {what ? <div><h2 className="text-xl">{e.solution}</h2><p className="mt-1 text-lg leading-snug"><MathText>{what.texte}</MathText></p>{what.plus?.length ? <ul className="mt-2 space-y-1.5">{what.plus.map((x, i) => <li key={i} className="border-l-[5px] border-[var(--cerise)] pl-2.5 leading-snug">{x}</li>)}</ul> : null}</div> : null}
          {me ? <div><p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="r-titre text-2xl">{r.ranks[now.rank]}</span><span className="font-bold">{e.xp(end.xp)}, {e.merit(end.merit.gained)}</span></p>
            <div className="relative mt-2 h-4 bg-[var(--sable)]"><span className="absolute inset-y-0 left-0 bg-[var(--cerise)]" style={{ width: `${pct(end.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 bg-[var(--violet)]" style={{ width: `${up ? 0 : pct(end.merit.points - end.merit.gained)}%` }} /></div>
            <p className="mt-1.5 text-sm font-bold">{up ? e.rankUp(r.ranks[now.rank]!) : now.to ? r.file.next(now.to - end.merit.points, r.ranks[now.rank + 1]!) : r.file.top}</p>
            {won ? null : <p className="mt-2 leading-snug">{e.loseNote}</p>}</div> : null}
        </div>
        {rest ? <p className="mt-6 border-l-[7px] border-[var(--violet)] pl-4 font-bold">{e.rest}</p> : null}
        <div className="mt-8 flex flex-wrap gap-4"><Link href={`/univers/royaume-des-regles/${v.mode}`} className="r-bois r-touche rose grand" data-suite>{e.again}</Link><Link href="/univers/royaume-des-regles" className="r-bois r-touche violet grand">{e.other}</Link></div>
        <div className="mt-9 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {end.review.length ? <div><h2 className="text-2xl">{e.review}</h2><ul className="mt-3 space-y-3">{end.review.map((x) => <li key={x.skill} className="r-bois flex flex-wrap items-center gap-x-4 px-4 py-2.5" style={{ "--cote": x.right === x.asked ? "var(--lagune)" : "var(--cerise)" } as React.CSSProperties}><span className="min-w-44 flex-1 leading-snug"><MathText>{x.skill}</MathText><span className="block text-sm">{x.subject}, {e.right(x.right, x.asked)}</span></span>{x.href && x.right < x.asked ? <Link href={x.href} className="r-lien">{e.lesson}</Link> : null}</li>)}</ul></div> : null}
          {end.results.length > 1 ? <div><h2 className="text-2xl">{e.table}</h2><ol className="mt-3 space-y-1.5">{end.results.filter((x, i) => i < 10 || x.seat === v.me).map((x) => { const s = v.seats[x.seat]!; return <li key={x.seat} className={cn("flex items-end gap-3 pr-4 leading-tight", s.me ? "bg-[var(--citron)]" : "bg-[var(--encre)] text-[var(--ivoire)]")}><span className="r-titre w-10 self-center text-center text-xl">{x.rank}</span><Pion look={s.look} team={v.teams ? s.team : undefined} className="w-9 shrink-0 pt-1" /><span className="min-w-0 flex-1 self-center font-bold">{s.name}{s.me ? ` (${r.play.you})` : ""}</span>{maison ? <Art svg={MAISON[maison[x.seat]!]!} className="w-7 self-center" /> : null}<span className="self-center tabular-nums">{x.score} {e.points}</span></li>; })}</ol></div> : null}
        </div>
      </div></div>
    </section>
  );
}
