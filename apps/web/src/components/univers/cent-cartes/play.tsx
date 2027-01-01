"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Countdown } from "@/components/arena/countdown";
import { Alert } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Sons } from "./ambiance";
import { Portrait } from "./art";
import { Panneau } from "./choix";
import { Cloture } from "./cloture";
import { Barre, Consigne, Correction, Liste } from "./defi";
import { usePartie, type Partie } from "./partie";
import { etat } from "./recit";
import { Ouverture, Salle } from "./salle";
import { Scene } from "./stage";

/** Une partie, de la salle d'attente à la clôture : la natte où l'on touche les cartes, et le panneau où l'on décide. */
export function Play({ initial, retour }: { initial: MatchView; retour: string }) {
  const p = usePartie(initial, retour), { g, v } = p, j = g.jeu, [sortie, setSortie] = useState(false), haut = useRef<HTMLElement>(null);
  useEffect(() => { document.title = `${initial.modeName} | ${g.nom}`; }, [initial.modeName, g.nom]);
  // chaque nouveau moment se lit depuis le haut : les cartes d'abord
  const ou = `${p.pas}/${p.recit}/${p.issue !== null}`; useEffect(() => {
    haut.current?.scrollIntoView?.({ block: "start" }); if (!p.issue || p.issue.verdict.correct) return;
    // raté : ses cartes d'abord, puis la bonne réponse, écrite dessous
    const t = setTimeout(() => document.getElementById?.("correction")?.scrollIntoView?.({ block: "start", behavior: "smooth" }), 1100); return () => clearTimeout(t);
  }, [ou]); // eslint-disable-line react-hooks/exhaustive-deps
  const avis = p.avis ? <Alert tone={p.avis.ton}>{p.avis.texte}</Alert> : null;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-4 py-16"><h1 className="text-3xl">{j.annulee}</h1><p className="mt-2">{j.annuleeNote}</p><Link href={retour} className="perle mt-6">{j.retour}</Link></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pb-14"><Salle v={v} occupe={p.envoi} lance={p.lance} quitte={p.quitte} fin={() => setTimeout(() => void p.relis(true), 500)} />{avis ? <div className="mt-4 max-w-xl">{avis}</div> : null}</main>;
  if (p.close) return <main><Cloture v={v} /></main>;
  return (
    <main ref={haut} className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {p.ouverture ? <Ouverture v={v} fini={p.ouvert} /> : null}
      <header className="sticky top-0 z-30 flex h-14 shrink-0 items-stretch bg-[var(--nuit)] text-[var(--ivoire)]">
        <button type="button" onClick={() => setSortie(true)} className="grid w-13 shrink-0 place-items-center" aria-label={j.quitter}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" aria-hidden><path d="M5 5 19 19M19 5 5 19" /></svg></button>
        <div className="min-w-0 flex-1 self-center px-2"><h1 className="truncate text-lg">{v.modeName}</h1><p className="truncate text-sm leading-tight">{j.manche(p.tete.round, p.tete.rounds)}{etat(p.tete, g).map((x) => <span key={x}>, {x}</span>)}</p></div>
        {v.until && !p.recit ? <p className="grid shrink-0 content-center bg-[var(--jaune)] px-3 text-2xl text-[var(--noir)]"><span className="sr-only">{j.temps}</span><span className="compte"><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void p.relis(true), 4300)} /></span></p> : null}
        <span className="content-center max-sm:hidden"><Sons clair /></span>
      </header>
      {/* sur téléphone, la barre du bas suit toute la page : les cartes peuvent être plus hautes que l'écran */}
      <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_30rem]">
        <div className="flex min-w-0 flex-col lg:row-span-2 lg:min-h-0">
          {p.enDefi ? <Consigne p={p} /> : null}
          <Scene ref={p.scene} model={p.model} garde={p.recit} sound={p.son} onPick={p.toucheScene} onGeste={p.geste} className="w-full lg:min-h-0 lg:flex-1 lg:overflow-y-auto" />
        </div>
        <section className="relative flex min-h-0 flex-1 flex-col lg:overflow-y-auto lg:border-l-[3px] lg:border-[var(--noir)]">
          <div aria-hidden className="rangee shrink-0 lg:hidden" />
          {p.recit ? <Recit titre={j.recit} lignes={p.lignes} /> : p.enDefi ? (
            <div className="flex-1 space-y-4 px-4 pt-3 pb-4 sm:px-6">{avis}<Correction p={p} /><Liste p={p} /></div>
          ) : (
              <div className="flex-1 space-y-5 px-4 pt-4 pb-4 sm:px-6">
                {v.relayed ? <Alert tone="info">{j.repris}</Alert> : null}
                {v.large && v.round === 1 && v.step === "choose" ? <Alert tone="info">{j.large}</Alert> : null}
                {v.step === "choose" ? <Panneau v={v} c={p.choix} set={p.choisis} /> : <Attente p={p} />}
                {avis}
                {v.access !== "SOLO" && v.me !== null ? <Signes p={p} /> : null}
                {p.lignes.length ? <details><summary className="lien-p cursor-pointer">{j.recit}</summary><ul className="space-y-1">{p.lignes.map((x, i) => <li key={i} className="leading-snug">{x}</li>)}</ul></details> : null}
                {v.calme ? <p className="text-sm font-bold">{j.posee}</p> : null}
                {v.until && v.step === "choose" ? <p className="text-sm">{j.presse}</p> : null}
              </div>
          )}
        </section>
        {p.recit ? null : p.enDefi ? <div className="sticky bottom-0 z-20 lg:static lg:border-l-[3px] lg:border-[var(--noir)] [&>*]:!static [&>*]:!mx-0 [&>*]:!rounded-none [&>*]:!border-x-0 [&>*]:!border-b-0 [&>*]:!shadow-none sm:[&>*]:!px-6"><Barre p={p} /></div>
          : v.step === "choose" ? <div className="sticky bottom-0 z-20 lg:static lg:border-l-[3px] lg:border-[var(--noir)]"><div className="border-t-[3px] border-[var(--noir)] bg-[var(--kaolin)] px-4 pt-2.5 pb-[max(0.800rem,env(safe-area-inset-bottom))] sm:px-6"><button type="button" data-valider className="perle corail w-full !min-h-13 !text-xl" disabled={p.envoi || !p.pret} aria-busy={p.envoi} onClick={p.valide}>{j.valider}</button></div></div> : null}
      </div>
      {p.coupe ? <p role="status" className="fixed inset-x-0 top-14 z-40 bg-[var(--brique)] px-4 py-2 text-center font-bold text-white">{j.perdu}</p> : null}
      {sortie ? <Sortie p={p} retour={retour} ferme={() => setSortie(false)} /> : null}
    </main>
  );
}
function Sortie({ p, retour, ferme }: { p: Partie; retour: string; ferme: () => void }) {
  const j = p.g.jeu, seul = p.v.access === "SOLO" || p.v.me === null, d = useRef<HTMLDialogElement>(null);
  useEffect(() => { d.current?.showModal(); }, []);
  return (
    <dialog ref={d} onClose={ferme} className="etoffe m-auto w-[min(92vw,24rem)] p-5 text-[var(--noir)] backdrop:bg-[#1c1420]/75">
      <h2 className="text-2xl">{j.quitter}</h2><p className="mt-2 leading-snug">{seul ? j.quitterSeul : j.quitterSur}</p>
      <div className="mt-5 grid gap-3.5"><button type="button" autoFocus className="perle" onClick={() => d.current?.close()}>{j.rester}</button>{seul ? <Link href={retour} className="perle claire">{j.pause}</Link> : null}{p.v.me === null ? null : <button type="button" className="perle corail" disabled={p.envoi} onClick={p.quitte}>{j.ouiQuitter}</button>}<span className="justify-self-center sm:hidden"><Sons /></span></div>
    </dialog>
  );
}
/** La manche en toutes lettres, pendant que la scène la joue. Son propre résultat vient en premier. */
function Recit({ titre, lignes }: { titre: string; lignes: string[] }) {
  return <div className="px-4 py-4 sm:px-6" aria-live="polite"><h2 className="text-xl">{titre}</h2><ol className="mt-2">{lignes.map((x, i) => <li key={`${i}${x}`} className={cn("arrive border-t-2 border-dotted border-[var(--gris)] py-2 leading-snug", i ? "" : "text-lg font-bold")} style={{ animationDelay: `${i ? 700 + Math.min(i, 9) * 160 : 0}ms` }}>{x}</li>)}</ol></div>;
}
function Attente({ p }: { p: Partie }) {
  const { g, v } = p, j = g.jeu;
  return (
    <div aria-live="polite"><h2 className="text-2xl">{v.step === "watch" ? j.regarde : v.step === "out" ? j.sorti : j.attends}</h2>{v.seats.length > 1 ? <p>{j.prets(v.seats.filter((s) => s.ready).length, v.seats.length)}</p> : null}
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(3.500rem,1fr))] gap-2">{v.seats.map((s) => <li key={s.i} className={cn("text-center text-xs leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Portrait look={s.look} moi={s.me} /><span className="mt-1 block truncate">{s.me ? g.salle.toi : s.short}</span></li>)}</ul></div>
  );
}
/** Des phrases toutes prêtes, à la place d'une messagerie. */
function Signes({ p }: { p: Partie }) {
  const { g, v } = p, j = g.jeu, faits = v.signals.filter((s) => s.seat === v.me).length;
  return (
    <div>
      {v.signals.length ? <ul className="space-y-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="arrive flex items-center gap-2 text-sm"><Portrait look={v.seats[s.seat]!.look} className="w-8 shrink-0" /><span><b>{s.seat === v.me ? g.salle.toi : v.seats[s.seat]!.short}</b>{g.colon}{j.signe[s.key]}</span></li>)}</ul> : null}
      <details><summary className="lien-p cursor-pointer">{j.signes}</summary><div className="flex flex-wrap gap-2 py-1">{j.signe.map((x, k) => <button key={x} type="button" className="min-h-11 rounded-full border-2 border-[var(--gris)] bg-[var(--ivoire)] px-4 font-bold disabled:opacity-40" disabled={p.envoi || faits >= 2 || v.step === "watch"} onClick={() => p.signe(k)}>{x}</button>)}</div></details>
    </div>
  );
}
