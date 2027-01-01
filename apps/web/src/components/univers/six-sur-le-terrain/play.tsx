"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText } from "@/components/learning/question-fields";
import { Alert } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { showCorrection } from "@/lib/show-correction";
import type { MatchView } from "@/server/univers/service";
import { Sons } from "./ambiance";
import { Portrait } from "./art";
import { Bilan } from "./bilan";
import { Choisir } from "./choisir";
import { usePartie, type Partie } from "./partie";
import { etat, tableau } from "./recit";
import { Scene } from "./stage";
import { CoupEnvoi, Vestiaire } from "./vestiaire";

/** Un match, du vestiaire au bilan : le tableau de score, la scène, et le banc de touche où l'on décide. */
export function Play({ initial, retour }: { initial: MatchView; retour: string }) {
  const p = usePartie(initial, retour), { g, v } = p, j = g.jeu, [sortie, setSortie] = useState(false);
  useEffect(() => { document.title = `${initial.modeName} | ${g.nom}`; }, [initial.modeName, g.nom]);
  const avis = p.avis ? <Alert tone={p.avis.ton}>{p.avis.texte}</Alert> : null;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-4 py-16"><h1 className="text-4xl">{j.annulee}</h1><Link href={retour} className="coup !mt-6">{j.retour}</Link></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pb-14"><Vestiaire v={v} occupe={p.envoi} lance={p.lance} quitte={p.quitte} fin={() => setTimeout(() => void p.relis(true), 500)} />{avis ? <div className="mt-4 max-w-xl">{avis}</div> : null}</main>;
  if (p.close) return <main><Bilan v={v} /></main>;
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {p.ouverture ? <CoupEnvoi v={v} fini={p.ouvert} /> : null}
      <header className="flex h-12 items-center bg-[var(--encre)] text-white">
        <button type="button" onClick={() => setSortie(true)} className="grid size-12 shrink-0 place-items-center" aria-label={j.quitter}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M5 5 19 19M19 5 5 19" /></svg></button>
        <h1 className={cn("min-w-0 flex-1 sm:truncate sm:text-xl", v.modeName.length > 15 ? "line-clamp-2 text-[0.95rem] !leading-none" : v.modeName.length > 12 || v.until ? "line-clamp-2 text-base !leading-none" : "truncate text-xl")}>{v.modeName}</h1>
        <p className="shrink-0 px-3 text-sm font-bold">{j.echange(p.tete.round, p.tete.rounds)}</p>
        {v.until && !p.recit ? <p className="grid h-full shrink-0 content-center bg-[var(--jaune)] px-3 text-2xl text-[var(--encre)]"><span className="sr-only">{j.temps}</span><span className="score"><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void p.relis(true), 4300)} /></span></p> : null}
        <span className="max-sm:hidden"><Sons clair /></span>
      </header>
      <Score v={p.tete} p={p} />
      <Scene ref={p.scene} model={p.model} garde={p.garde} sound={p.son} onPick={p.toucheScene} className="h-[min(44dvh,24rem)] min-h-64 w-full shrink-0 overflow-hidden bg-[var(--voile)] lg:h-auto lg:min-h-64 lg:flex-1" />
      <section className="relative flex flex-1 flex-col border-t-[3px] border-[var(--encre)] bg-[var(--papier)] lg:max-h-[46dvh] lg:flex-none lg:overflow-y-auto">
        {p.recit ? <Recit titre={j.recit} lignes={p.lignes} /> : p.aRepondre ? <Epreuve p={p} avis={avis} /> : (
          <div className="mx-auto grid w-full max-w-7xl flex-1 lg:grid-cols-[1fr_19rem] lg:gap-8 lg:px-6">
            <div className="space-y-3.5 px-4 pt-4 pb-4 lg:px-0">
              {v.relayed ? <Alert tone="info">{j.repris}</Alert> : null}
              {v.step === "choose" ? <Choisir v={v} c={p.choix} set={p.choisis} /> : <Attente p={p} />}
              {avis}
            </div>
            <div className="flex flex-col gap-3 max-lg:contents lg:sticky lg:top-0 lg:self-start lg:py-4">
              {v.step === "choose" ? <div className="sticky bottom-0 z-10 border-t-2 border-[var(--color-trait)] bg-[var(--papier)] px-4 pt-3 pb-[max(0.6rem,env(safe-area-inset-bottom))] max-lg:order-last lg:static lg:border-0 lg:p-0"><button type="button" data-valider className="coup fort w-[calc(100%-6px)] !min-h-14 !text-xl" disabled={p.envoi || !p.pret} aria-busy={p.envoi} onClick={p.valide}>{j.valider}</button></div> : null}
              <div className="space-y-1 px-4 pb-4 lg:p-0">
                {v.until && v.step === "choose" ? <p className="text-sm">{j.presse}</p> : null}
                {v.access !== "SOLO" && v.me !== null ? <Signes p={p} /> : null}
                {p.lignes.length ? <details><summary className="lien-h cursor-pointer">{j.recit}</summary><ul className="space-y-1">{p.lignes.map((x, i) => <li key={i} className="leading-snug">{x}</li>)}</ul></details> : null}
              </div>
            </div>
          </div>
        )}
      </section>
      {p.coupe ? <p role="status" className="fixed inset-x-0 top-12 z-40 bg-[var(--prune)] px-4 py-2 text-center font-bold text-white">{j.perdu}</p> : null}
      {sortie ? <Sortie p={p} retour={retour} ferme={() => setSortie(false)} /> : null}
    </main>
  );
}
/** Le tableau d'affichage : les miens en cyan, les autres en magenta, et ce qu'il faut savoir au milieu. */
function Score({ v, p }: { v: MatchView; p: Partie }) {
  const t = tableau(v, p.g), e = etat(v, p.g).join(", ");
  return (
    <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-stretch border-b-[3px] border-[var(--encre)] bg-white sm:h-16">
      <p className="biais flex min-w-0 items-center justify-between gap-1 bg-[var(--mer)] pr-5 pl-2.5 sm:pr-7 text-white">{t ? <><span className="line-clamp-2 min-w-0 text-[0.8rem] leading-none font-bold sm:text-lg">{t[0].nom} <span aria-hidden className="text-[var(--jaune)]">{t[0].sous}</span></span><span className="score text-[2rem] sm:text-5xl">{t[0].n}</span></> : null}</p>
      <p className="grid max-w-[34vw] content-center px-1 text-center text-[0.8rem] leading-tight font-bold sm:max-w-72 sm:text-base">{e}</p>
      <p className="biais droite flex min-w-0 items-center justify-between gap-1 bg-[var(--prune)] pr-2.5 pl-5 sm:pl-7 text-white">{t ? <><span className="score text-[2rem] sm:text-5xl">{t[1].n}</span><span className="line-clamp-2 min-w-0 text-right text-[0.8rem] leading-none font-bold sm:text-lg"><span aria-hidden className="text-[var(--jaune)]">{t[1].sous}</span> {t[1].nom}</span></> : null}</p>
    </div>
  );
}
function Sortie({ p, retour, ferme }: { p: Partie; retour: string; ferme: () => void }) {
  const j = p.g.jeu, seul = p.v.access === "SOLO" || p.v.me === null, d = useRef<HTMLDialogElement>(null);
  useEffect(() => { d.current?.showModal(); }, []);
  return (
    <dialog ref={d} onClose={ferme} className="panneau m-auto w-[min(92vw,24rem)] p-6 text-[var(--encre)] backdrop:bg-[#0e0c2a]/80">
      <h2 className="text-3xl">{j.quitter}</h2><p className="mt-2 leading-snug">{seul ? j.quitterSeul : j.quitterSur}</p>
      <div className="mt-5 grid gap-3"><button type="button" autoFocus className="coup fort" onClick={() => d.current?.close()}>{j.rester}</button>{seul ? <Link href={retour} className="coup creux">{j.pause}</Link> : null}{p.v.me === null ? null : <button type="button" className="coup" disabled={p.envoi} onClick={p.quitte}>{j.ouiQuitter}</button>}<span className="justify-self-center sm:hidden"><Sons /></span></div>
    </dialog>
  );
}
/** L'échange en toutes lettres, pendant que la scène le joue. Ce qui me touche vient en premier. */
function Recit({ titre, lignes }: { titre: string; lignes: string[] }) {
  return <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6" aria-live="polite"><h2 className="text-xl">{titre}</h2><ol className="mt-2 gap-x-10 lg:columns-2">{lignes.map((x, i) => <li key={`${i}${x}`} className={cn("arrive break-inside-avoid border-l-4 py-1.5 pl-3 leading-snug", i ? "border-[var(--color-trait)]" : "border-[var(--magenta)] text-lg font-bold")} style={{ animationDelay: `${i ? 600 + Math.min(i, 9) * 140 : 0}ms` }}>{x}</li>)}</ol></div>;
}
function Attente({ p }: { p: Partie }) {
  const { g, v } = p, j = g.jeu;
  return (
    <div aria-live="polite"><h2 className="text-[1.6rem]">{v.step === "watch" ? j.regarde : v.step === "out" ? j.sorti : j.attends}</h2>{v.seats.length > 1 ? <p className="mt-1">{j.prets(v.seats.filter((s) => s.ready).length, v.seats.length)}</p> : null}
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">{v.seats.map((s) => <li key={s.i} className={cn("text-center text-xs leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Portrait look={s.look} moi={s.me} camp={v.me !== null && s.team !== v.seats[v.me]!.team && v.teams === 2 ? 1 : 0} /><span className="mt-1 block truncate">{s.me ? g.salle.toi : s.short}</span></li>)}</ul></div>
  );
}
/** La question du cours. Une feuille posée par-dessus le match : rien ne distrait pendant qu'on réfléchit. */
function Epreuve({ p, avis }: { p: Partie; avis: React.ReactNode }) {
  const { g, question: q, issue: o } = p, j = g.jeu, all = useT(), feuille = useRef<HTMLDivElement>(null), haut = useRef<HTMLDivElement>(null), bas = useRef<HTMLDivElement>(null);
  useEffect(() => { feuille.current?.scrollTo({ top: 0 }); }, []);
  useEffect(() => { if (o) showCorrection(haut.current, bas.current, o.review); }, [o]);
  if (!q) return null;
  return (
    <>
      <div aria-hidden className="fixed inset-x-0 top-12 bottom-0 z-20 bg-[#1c1a4a]/70" />
      <div ref={feuille} className="arrive fixed inset-x-0 top-12 bottom-0 z-30 mx-auto flex flex-col overflow-y-auto bg-white px-4 pt-3 sm:px-7 lg:top-16 lg:bottom-4 lg:max-w-3xl lg:border-[3px] lg:border-[var(--encre)]">
        <p className="bois -mx-4 -mt-3 bg-[var(--jaune)] px-4 py-2 text-lg sm:-mx-7 sm:px-7">{o ? j.correction : j.reponds}</p>
        <div ref={haut} className="mt-4 scroll-mt-4 pb-4">
          <QuestionText q={q} />
          <form id="reponse" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); p.reponds(); }}><QuestionFields key={p.moment} q={q} values={p.valeurs} onChange={p.setValeurs} disabled={p.envoi || !!o} reviewed={reviewedOf(o?.verdict, o?.review)} />{avis}</form>
          <HintList hints={q.hints} shown={p.aides} note={all.games.hintNote} />
        </div>
        {o ? <div ref={bas} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={q.layout === "pairs" || q.layout === "memory"} verdict={o.verdict} solution={o.solution} review={o.review} partLabels={q.parts ? Object.fromEntries(q.parts.map((x) => [x.id, x.label])) : undefined} /></div> : null}
        <div className="mt-auto" />
        <ActionBar tone={!o ? "libre" : o.verdict.correct ? "juste" : o.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
          {o ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={o.verdict.correct} score={o.verdict.score} size={32} /><b className="bois text-2xl">{o.verdict.score >= 0.6 ? j.ok : o.verdict.score > 0 ? j.moitie : j.ko}</b></span><button type="button" data-suite className="coup" onClick={p.continuer}>{p.enRetard ? j.voir : j.continuer}</button></>
            : <><button type="submit" form="reponse" className="coup fort max-sm:flex-1" disabled={p.envoi} aria-busy={p.envoi}>{j.envoyer}</button><HintButton used={p.aides} total={q.hints.length} onClick={p.aide} disabled={p.envoi} /></>}
        </ActionBar>
      </div>
    </>
  );
}
/** Des phrases toutes prêtes, à la place d'une messagerie. */
function Signes({ p }: { p: Partie }) {
  const { g, v } = p, j = g.jeu, faits = v.signals.filter((s) => s.seat === v.me).length;
  return (
    <div>
      {v.signals.length ? <ul className="space-y-1 pb-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="arrive flex items-center gap-2 text-sm"><Portrait look={v.seats[s.seat]!.look} className="w-8 shrink-0" /><span><b>{s.seat === v.me ? g.salle.toi : v.seats[s.seat]!.short}</b>{g.colon}{j.signe[s.key]}</span></li>)}</ul> : null}
      <details><summary className="lien-h cursor-pointer">{j.signes}</summary><div className="rang-h py-1">{j.signe.map((x, k) => <button key={x} type="button" className="!min-h-11 !flex-none" disabled={p.envoi || faits >= 2 || v.step === "watch"} onClick={() => p.signe(k)}>{x}</button>)}</div></details>
    </div>
  );
}
