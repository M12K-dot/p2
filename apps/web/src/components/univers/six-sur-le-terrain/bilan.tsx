"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { rankOf } from "@p2/pedagogy/client";
import { finale } from "@p2/game/src/six-sur-le-terrain/affiches";
import { VILLES } from "@p2/game/src/six-sur-le-terrain/noms";
import { MathText } from "@/components/learning/math-text";
import { useSix } from "@/i18n/six-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { useAmbiance } from "./ambiance";
import { Ballons, Ecusson, Image, Portrait } from "./art";
import { monCamp, tableau } from "./recit";
import type { ChampionnatView } from "./vues";

const DEPUIS = "p2-hangar-depuis";
/** Le bilan : le score en grand, les points d'équipe gagnés, ce qu'il faut revoir, puis la feuille de match. */
export function Bilan({ v }: { v: MatchView }) {
  const g = useSix(), f = g.fin, a = useAmbiance(), fin = v.end!, me = v.me === null ? null : v.seats[v.me]!, gagne = me ? fin.mine : fin.won, [pause, setPause] = useState(false), t = tableau(v, g), ch = v.mode === "le-championnat-national" ? (v.world as ChampionnatView | null) : null;
  const avant = rankOf(fin.merit.points - fin.merit.gained), la = rankOf(fin.merit.points), monte = !!me && la.rank > avant.rank, part = (x: number) => (la.to ? Math.max(0, Math.min(100, ((x - la.from) / (la.to - la.from)) * 100)) : 100), vedette = me ?? v.seats[fin.results[0]?.seat ?? 0]!;
  useEffect(() => {
    a.play(gagne ? "victoire" : "defaite");
    try { const n = Date.now(), d = Number(sessionStorage.getItem(DEPUIS)) || n; sessionStorage.setItem(DEPUIS, String(d)); setPause(n - d > 40 * 60_000); } catch { /* navigation privée */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-live="polite" className="pb-12">
      <div className={cn("border-b-[3px] border-[var(--encre)]", gagne ? "bg-[var(--jaune)]" : "bg-[var(--violet)]")}><Image svg={finale(vedette.look, gagne, v.mode)} plein className="passage mx-auto h-60 max-w-6xl sm:h-[27rem]" /></div>
      <div className="mx-auto max-w-5xl px-4">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4 pt-6">
          <div className="min-w-0 flex-1 basis-80"><h1 className="titre text-[clamp(2.7rem,12vw,5.5rem)]">{gagne ? f.gagne : f.perdu}</h1><p className="mt-4 text-lg leading-snug font-bold">{f.raisons[fin.reason] ?? ""}{ch?.rang && ch.mienne !== null ? ` ${f.rangEquipe(ch.rang, VILLES[ch.equipes[ch.mienne]!.ville] ?? "")}` : ""}</p></div>
          {t ? <p className="claque flex shrink-0 items-stretch text-white" style={{ animationDelay: "350ms" }}><span className="biais bg-[var(--mer)] py-3 pr-8 pl-5"><span className="block max-w-32 truncate text-sm font-bold">{t[0].nom}</span><span className="score text-6xl">{t[0].n}</span></span><span className="biais droite -ml-3 bg-[var(--prune)] py-3 pr-5 pl-8 text-right"><span className="block max-w-32 truncate text-sm font-bold">{t[1].nom}</span><span className="score text-6xl">{t[1].n}</span></span></p> : null}
        </div>
        {me ? <div className="panneau mt-7 grid gap-x-9 gap-y-4 p-5 sm:grid-cols-[auto_1fr] sm:items-center sm:p-7">
          <div className="flex items-center gap-5"><Ballons n={fin.stars} texte={g.carnet.ballons(fin.stars)} className="w-10" />{gagne ? <div className="claque w-24 text-center text-sm leading-tight font-bold" style={{ animationDelay: "500ms" }}><Ecusson mode={v.mode} /><span className="mt-1 block">{g.ecussons[v.mode]}</span></div> : null}</div>
          <div><p className="flex flex-wrap items-baseline justify-between gap-x-4"><span className="bois text-2xl">{monte ? f.rang(g.rangs[la.rank]!) : g.rangs[la.rank]}</span><span className="font-bold">{f.points(fin.merit.gained)}, {f.xp(fin.xp)}</span></p>
            <div className="relative mt-2 h-5 -skew-x-12 border-[3px] border-[var(--encre)] bg-white"><span className="absolute inset-y-0 left-0 bg-[var(--magenta)]" style={{ width: `${part(fin.merit.points)}%` }} /><span className="absolute inset-y-0 left-0 bg-[var(--cyan)]" style={{ width: `${monte ? 0 : part(fin.merit.points - fin.merit.gained)}%` }} /></div>
            <p className="mt-1.5 text-sm">{la.to ? g.carnet.prochain(la.to - fin.merit.points, g.rangs[la.rank + 1]!) : g.carnet.sommet}</p>{gagne ? null : <p className="mt-2 leading-snug">{f.perduNote}</p>}</div>
        </div> : null}
        <div className="mt-7 flex flex-wrap gap-3">{me ? <Link href={`/univers/six-sur-le-terrain/${v.mode}`} className="coup fort !min-h-14 !text-2xl" data-suite>{f.encore}</Link> : null}<Link href={me ? "/univers/six-sur-le-terrain" : `/enseignant/parties/${v.id}`} className="coup creux !min-h-14">{me ? f.autre : g.jeu.retour}</Link></div>
        {pause ? <p className="mt-6 border-l-[6px] border-[var(--magenta)] bg-[var(--citron)] px-4 py-3 font-bold">{f.pause}</p> : null}
        <div className="mt-10 grid gap-x-12 gap-y-9 lg:grid-cols-2">
          {fin.review.length ? <div><h2 className="text-3xl">{f.revoir}</h2><ul className="mt-3 space-y-2">{fin.review.map((r) => <li key={r.skill} className={cn("flex items-center gap-3 border-l-[6px] bg-white py-2 pr-2 pl-3", r.right === r.asked ? "border-[var(--vert)]" : "border-[var(--magenta)]")}><span className="min-w-0 flex-1 leading-snug"><MathText>{r.skill}</MathText><span className="block text-sm">{r.subject}, {f.justes(r.right, r.asked)}</span></span>{r.href && r.right < r.asked ? <Link href={r.href} className="lien-h shrink-0">{f.lecon}</Link> : null}</li>)}</ul></div> : null}
          {fin.results.length > 1 ? <div><h2 className="text-3xl">{f.feuille}</h2><ol className="mt-3 space-y-1">{fin.results.filter((r, i) => i < 10 || r.seat === v.me).map((r) => { const s = v.seats[r.seat]!, autre = v.teams === 2 && s.team !== monCamp(v); return <li key={r.seat} className={cn("flex items-center gap-3 border-l-[6px] py-1 pr-3 pl-2", autre ? "border-[var(--magenta)]" : "border-[var(--cyan)]", s.me ? "bg-[var(--encre)] text-white" : "bg-white")}><span className="score w-8 text-center text-xl">{r.rank}</span><Portrait look={s.look} moi={s.me} camp={autre ? 1 : 0} className="w-11 shrink-0" /><span className="min-w-0 flex-1 leading-tight font-bold">{s.name}{s.me ? ` (${g.salle.toi})` : ""}</span><span className="text-right leading-none"><span className="sr-only">{f.apport} </span><span className="score text-xl">{r.score}</span></span></li>; })}</ol></div> : null}
        </div>
      </div>
    </section>
  );
}
