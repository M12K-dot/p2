"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf } from "@p2/pedagogy/client";
import { cloture } from "@p2/game/src/cent-cartes/vignettes";
import { MathText } from "@/components/learning/math-text";
import { useC } from "@/i18n/cent-cartes-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Etoiles, Medaillon, Perlage, Portrait, Titre } from "./art";
import { nombre } from "./recit";

const DEPUIS = "p2-cent-cartes-depuis";
/** La clôture : l'image, les perles gagnées, ce qu'il faut revoir, puis tout le monde autour de la natte. */
export function Cloture({ v }: { v: MatchView }) {
  const g = useC(), f = g.fin, a = useAmbiance(), fin = v.end!, me = v.me === null ? null : v.seats[v.me]!, gagne = me ? fin.mine : fin.won, [pause, setPause] = useState(false);
  const avant = rankOf(fin.merit.points - fin.merit.gained), la = rankOf(fin.merit.points), monte = !!me && la.rank > avant.rank, part = (x: number) => (la.to ? Math.max(0, Math.min(100, ((x - la.from) / (la.to - la.from)) * 100)) : 100), vedette = me ?? v.seats[fin.results[0]?.seat ?? 0]!;
  useEffect(() => {
    a.play(gagne ? "victoire" : "defaite");
    try { const n = Date.now(), d = Number(sessionStorage.getItem(DEPUIS)) || n; sessionStorage.setItem(DEPUIS, String(d)); setPause(n - d > 40 * 60_000); } catch { /* navigation privée */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-12">
      <Perlage svg={cloture(vedette.look, gagne, v.mode)} plein className="arrive h-56 w-full sm:h-[24rem]" />
      <div className="mx-auto max-w-5xl px-4">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4 pt-7">
          <div className="min-w-0 flex-1 basis-72"><h1 className="text-[clamp(1.700rem,8vw,3.200rem)]"><Titre>{gagne ? f.gagne : f.perdu}</Titre></h1><p className="mt-3 text-lg leading-snug font-bold">{f.raisons[fin.reason] ?? ""}</p>{me && !gagne ? <p className="mt-2 max-w-prose leading-snug">{f.perduNote}</p> : null}</div>
          {me && gagne ? <p className="tourne flex items-center gap-3 font-bold sm:block sm:w-32 sm:text-center" style={{ animationDelay: "400ms" }}><Medaillon mode={v.mode} className="w-16 shrink-0 sm:w-full" /><span className="sm:mt-1 sm:block">{g.medaillons[v.mode]}</span></p> : null}
        </div>
        {me ? <div className="etoffe mt-6 grid gap-x-10 gap-y-3 px-4 py-4 sm:grid-cols-[auto_1fr] sm:items-center sm:px-6">
          <p><Etoiles n={fin.stars} texte={g.parure.etoiles(fin.stars)} className="w-8" /></p>
          <div><p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="text-xl font-bold">{monte ? f.rang(g.rangs[la.rank]!) : g.rangs[la.rank]}</span><span className="font-bold">{f.perles(fin.merit.gained)}, {f.xp(fin.xp)}</span></p>
            <div className="relative mt-2 h-4 overflow-hidden rounded-full bg-[var(--sable)]"><span className="absolute inset-y-0 left-0 rounded-full bg-[var(--jaune)]" style={{ width: `${part(fin.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 rounded-full bg-[var(--cobalt)]" style={{ width: `${monte ? 0 : part(fin.merit.points - fin.merit.gained)}%` }} /></div>
            <p className="mt-1 text-sm">{la.to ? g.parure.prochain(la.to - fin.merit.points, g.rangs[la.rank + 1]!) : g.parure.sommet}</p></div>
        </div> : null}
        <div className="mt-7 flex flex-wrap gap-4">{me ? <Link href={`/univers/cent-cartes/${v.mode}`} className="perle corail !min-h-14 !text-xl" data-suite>{f.encore}</Link> : null}<Link href={me ? "/univers/cent-cartes" : `/enseignant/parties/${v.id}`} className="perle claire !min-h-14">{me ? f.autre : g.jeu.retour}</Link></div>
        {pause ? <p className="mt-6 rounded-md bg-[#fff3cf] px-4 py-3 font-bold">{f.pause}</p> : null}
        <div className="mt-9 grid gap-x-12 gap-y-9 lg:grid-cols-2">
          {fin.review.length ? <div><h2 className="text-2xl">{f.revoir}</h2><ul className="mt-2 border-t-2 border-[var(--noir)]">{fin.review.map((r) => <li key={r.skill} className="flex items-center gap-3 border-b border-[var(--color-trait)] py-2"><span aria-hidden className={cn("size-3.5 shrink-0 rounded-full", r.right === r.asked ? "bg-[var(--lagon)]" : "bg-[var(--corail)]")} /><span className="min-w-0 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm">{r.subject}, {f.justes(r.right, r.asked)}</span></span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien-p shrink-0">{f.lecon}</Link> : null}</li>)}</ul></div> : null}
          {fin.results.length > 1 ? <div><h2 className="text-2xl">{f.classement}</h2><ol className="mt-2 border-t-2 border-[var(--noir)]">{fin.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 border-b border-[var(--color-trait)] py-1.5 pr-2", s.me ? "bg-[var(--nuit)] text-[var(--ivoire)]" : "")}><span className="compte w-9 text-center text-lg">{r.rank}</span><Portrait look={s.look} moi={s.me} className="w-10 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${g.salle.toi})` : ""}</span><span className="compte">{nombre(r.score)} <span className="text-sm">{f.points}</span></span></li>; })}</ol></div> : null}
        </div>
      </div>
    </section>
  );
}
