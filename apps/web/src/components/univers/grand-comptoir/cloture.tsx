"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf } from "@p2/pedagogy/client";
import { cloture } from "@p2/game/src/grand-comptoir/vignettes";
import { MathText } from "@/components/learning/math-text";
import { useG } from "@/i18n/comptoir-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Effigie, Gravure, Poincon, Sceaux, Titre } from "./art";
import { nombre } from "./recit";

const DEPUIS = "p2-comptoir-depuis";
/** La clôture : l'image, le renom gagné, ce qu'il faut revoir, puis le registre de la partie. */
export function Cloture({ v, volume }: { v: MatchView; /** La halle en volume reste visible au-dessus du registre. */ volume?: boolean }) {
  const g = useG(), f = g.fin, a = useAmbiance(), fin = v.end!, me = v.me === null ? null : v.seats[v.me]!, gagne = me ? fin.mine : fin.won, [pause, setPause] = useState(false);
  const avant = rankOf(fin.merit.points - fin.merit.gained), la = rankOf(fin.merit.points), monte = !!me && la.rank > avant.rank, part = (x: number) => (la.to ? Math.max(0, Math.min(100, ((x - la.from) / (la.to - la.from)) * 100)) : 100), vedette = me ?? v.seats[fin.results[0]?.seat ?? 0]!;
  useEffect(() => {
    a.play(gagne ? "victoire" : "defaite");
    try { const n = Date.now(), d = Number(sessionStorage.getItem(DEPUIS)) || n; sessionStorage.setItem(DEPUIS, String(d)); setPause(n - d > 40 * 60_000); } catch { /* navigation privée */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-12">
      {volume ? <div className="h-[calc(100dvh-15rem)] min-h-64 lg:h-[calc(100dvh-8rem)]" aria-hidden /> : <div className="relative bg-[var(--encre)]">
        <Gravure svg={cloture(vedette.look, gagne, v.mode)} plein className="imprime mx-auto h-56 max-w-6xl sm:h-[26rem]" />
      </div>}
      <div className={volume ? "bg-[var(--clair)] px-4 pb-12 [&>*]:mx-auto [&>*]:max-w-5xl" : "mx-auto max-w-5xl px-4"}>
        <div className="feuillet relative -mt-10 px-5 py-6 sm:-mt-16 sm:px-9">
          <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
            <div className="min-w-0 flex-1 basis-72"><h1 className="text-[clamp(1.9rem,8vw,3.6rem)]"><Titre>{gagne ? f.gagne : f.perdu}</Titre></h1><p className="mt-2 text-lg leading-snug font-bold">{f.raisons[fin.reason] ?? ""}</p></div>
            {me && gagne ? <p className="frappe w-24 text-center text-sm font-bold" style={{ animationDelay: "500ms" }}><Poincon mode={v.mode} /><span className="mt-1 block">{g.poincons[v.mode]}</span></p> : null}
          </div>
          {me ? <div className="filet mt-5 grid gap-x-10 gap-y-3 pt-4 sm:grid-cols-[auto_1fr] sm:items-center">
            <p className="flex items-center gap-3"><Sceaux n={fin.stars} texte={g.registre.sceaux(fin.stars)} className="w-9" /></p>
            <div><p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="romain text-xl">{monte ? f.rang(g.rangs[la.rank]!) : g.rangs[la.rank]}</span><span className="font-bold">{f.renom(fin.merit.gained)}, {f.xp(fin.xp)}</span></p>
              <div className="relative mt-1.5 h-3.5 border-[1.500px] border-[var(--encre)] bg-white"><span className="absolute inset-y-0 left-0 bg-[var(--or)]" style={{ width: `${part(fin.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 bg-[var(--encre)]" style={{ width: `${monte ? 0 : part(fin.merit.points - fin.merit.gained)}%` }} /></div>
              <p className="mt-1 text-sm">{la.to ? g.registre.prochain(la.to - fin.merit.points, g.rangs[la.rank + 1]!) : g.registre.sommet}</p></div>
          </div> : null}
          {me && !gagne ? <p className="mt-3 leading-snug">{f.perduNote}</p> : null}
          <div className="mt-6 flex flex-wrap gap-3">{me ? <Link href={`/univers/grand-comptoir/${v.mode}`} className="tampon rouge !min-h-14 !text-xl" data-suite>{f.encore}</Link> : null}<Link href={me ? "/univers/grand-comptoir" : `/enseignant/parties/${v.id}`} className="tampon creux !min-h-14">{me ? f.autre : g.jeu.retour}</Link></div>
        </div>
        {pause ? <p className="mt-6 border-l-4 border-[var(--or)] bg-[#fdefc4] px-4 py-3 font-bold">{f.pause}</p> : null}
        <div className="mt-9 grid gap-x-12 gap-y-9 lg:grid-cols-2">
          {fin.review.length ? <div><h2 className="text-2xl">{f.revoir}</h2><ul className="filets mt-2">{fin.review.map((r) => <li key={r.skill} className="flex items-center gap-3 border-b border-[var(--color-trait)] py-2"><span aria-hidden className={cn("size-3.5 shrink-0 rotate-45", r.right === r.asked ? "bg-[var(--vert)]" : "bg-[var(--vermillon)]")} /><span className="min-w-0 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm">{r.subject}, {f.justes(r.right, r.asked)}</span></span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien-c shrink-0">{f.lecon}</Link> : null}</li>)}</ul></div> : null}
          {fin.results.length > 1 ? <div><h2 className="text-2xl">{f.classement}</h2><ol className="filets mt-2">{fin.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!; return <li key={r.seat} className={cn("flex items-center gap-3 border-b border-[var(--color-trait)] py-1.5 pr-2", s.me ? "bg-[var(--encre)] text-[var(--clair)]" : "")}><span className="chiffre w-9 text-center text-lg">{r.rank}</span><Effigie look={s.look} moi={s.me} className="w-10 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${g.salle.toi})` : ""}</span><span className="chiffre">{nombre(r.score)} <span className="text-sm">{f.points}</span></span></li>; })}</ol></div> : null}
        </div>
      </div>
    </section>
  );
}
