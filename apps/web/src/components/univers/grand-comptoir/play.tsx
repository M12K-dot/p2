"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { MODES_3D } from "@p2/game/src/comptoir-3d/types";
import { Countdown } from "@/components/arena/countdown";
import { ActionBar } from "@/components/learning/action-bar";
import { CorrectionView, Mark, reviewedOf } from "@/components/learning/correction";
import { HintButton, HintList } from "@/components/learning/hints";
import { QuestionFields, QuestionText } from "@/components/learning/question-fields";
import { Alert } from "@/components/ui/card";
import { useT } from "@/i18n/client";
import { useGV } from "@/i18n/comptoir-volume";
import { cn } from "@/lib/cn";
import { showCorrection } from "@/lib/show-correction";
import { ouvertEn3D } from "@/lib/univers-3d";
import type { MatchView } from "@/server/univers/service";
import { Sons } from "./ambiance";
import { Effigie } from "./art";
import { Cloture } from "./cloture";
import { Guichet } from "./guichet";
import { usePartie, type Partie } from "./partie";
import { etat } from "./recit";
import { Ouverture, Salle } from "./salle";
import { Scene } from "./stage";
import { BoutonVersion, ChoixVersion, ReglageVersion, ReglagesJeu, useVersion, type VersionDuJeu } from "../volume/version";
import type { Props as PropsEcran } from "./volume/ecran";

/** Une partie, de la salle d'attente à la clôture : la scène gravée, et le registre où l'on décide. */
export function Play({ initial, retour }: { initial: MatchView; retour: string }) {
  const p = usePartie(initial, retour), { g, v } = p, j = g.jeu, [sortie, setSortie] = useState(false);
  useEffect(() => { document.title = `${initial.modeName} | ${g.nom}`; }, [initial.modeName, g.nom]);
  // 3D ou Classique : au choix de l'élève, sur cet appareil ; la partie et le serveur sont les mêmes
  const jeu = useVersion<PropsEcran>({ possible: ouvertEn3D(initial.universe) && (MODES_3D as readonly string[]).includes(initial.mode) && initial.status !== "FINISHED", charge: () => import("./volume/ecran").then((x) => x.EcranComptoir), libre: !p.envoi && !p.recit && !p.ouverture, avance: v.status === "LOBBY" ? () => import("@p2/game/src/comptoir-3d").then((x) => x.prechargeComptoir(p.model)) : null }), { vue, Ecran } = jeu;
  const [relit, setRelit] = useState(false), file = vue === "3d" && !!p.issue?.verdict.correct && !relit, { continuer } = p;
  // en volume, une réponse entièrement juste laisse vite la place au geste ; une erreur garde sa correction
  useEffect(() => { if (!p.issue) { setRelit(false); return; } if (!file) return; const id = setTimeout(continuer, 1100); return () => clearTimeout(id); }, [p.issue, file]); // eslint-disable-line react-hooks/exhaustive-deps
  const avis = p.avis || jeu.mot ? <>{p.avis ? <Alert tone={p.avis.ton}>{p.avis.texte}</Alert> : null}{jeu.mot ? <Alert tone="info">{jeu.mot}</Alert> : null}</> : null;
  const choix = jeu.demande ? <ChoixVersion choisir={jeu.choisir} /> : null;

  if (v.status === "CANCELLED") return <main className="mx-auto max-w-xl px-4 py-16"><h1 className="text-3xl">{j.annulee}</h1><Link href={retour} className="tampon !mt-6">{j.retour}</Link></main>;
  if (v.status === "LOBBY") return <main className="mx-auto max-w-5xl px-4 pb-14"><Salle v={v} occupe={p.envoi} lance={p.lance} quitte={p.quitte} fin={() => setTimeout(() => void p.relis(true), 500)} />{jeu.possible ? <div className="mt-6"><ReglageVersion valeur={vue} sait={jeu.sait} vient={jeu.vient} choisir={jeu.choisir} /></div> : null}{avis ? <div className="mt-4 max-w-xl">{avis}</div> : null}{choix}</main>;
  if (vue === null) return <main className="fixed inset-0 bg-[var(--clair)]">{choix}</main>; // le choix, ou un instant : la 3D arrive
  if (vue === "3d" && Ecran) return <><Ecran key={jeu.image} p={p} image={jeu.image} quitte={() => setSortie(true)} repli={jeu.repli} version={<BoutonVersion jeu={jeu} className="carre" />} feuille={<Feuille p={p} avis={avis} file={file} relis={() => setRelit(true)} volume />} avis={avis} signes={v.access !== "SOLO" && v.me !== null ? <Signes p={p} /> : null} fin={p.close ? <Cloture v={v} volume /> : null} />{p.coupe ? <p role="status" className="fixed inset-x-0 top-16 z-40 bg-[var(--vermillon)] px-4 py-2 text-center font-bold text-white">{j.perdu}</p> : null}{sortie ? <Sortie p={p} retour={retour} ferme={() => setSortie(false)} jeu={jeu} /> : null}</>;
  if (p.close) return <main><Cloture v={v} /></main>;
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      {p.ouverture ? <Ouverture v={v} fini={p.ouvert} /> : null}
      <header className="flex min-h-14 items-stretch border-b-[5px] border-double border-[var(--encre)]">
        <button type="button" onClick={() => setSortie(true)} className="grid w-13 shrink-0 place-items-center border-r-[1.500px] border-[var(--encre)]" aria-label={j.quitter}><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.400" aria-hidden><path d="M5 5 19 19M19 5 5 19" /></svg></button>
        <div className="min-w-0 flex-1 self-center px-3 py-1"><h1 className="truncate text-lg sm:text-xl">{v.modeName}</h1><p className="text-sm leading-tight">{j.manche(p.tete.round, p.tete.rounds)}{etat(p.tete, g).map((x) => <span key={x}>, {x}</span>)}</p></div>
        {v.until && !p.recit ? <p className="grid shrink-0 content-center border-l-[1.500px] border-[var(--encre)] bg-[var(--encre)] px-3 text-2xl text-[var(--or)]"><span className="sr-only">{j.temps}</span><span className="chiffre"><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void p.relis(true), 4300)} /></span></p> : null}
        {jeu.possible && jeu.sait ? <span className="grid shrink-0 content-center border-l-[1.500px] border-[var(--encre)] px-1"><BoutonVersion jeu={jeu} /></span> : null}
        <span className="content-center border-l-[1.500px] border-[var(--encre)] max-sm:hidden"><Sons /></span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <Scene ref={p.scene} model={p.model} garde={p.garde} sound={p.son} onPick={p.toucheScene} className="h-[min(46dvh,25rem)] min-h-64 w-full shrink-0 overflow-hidden bg-[var(--saumon)] lg:h-auto lg:min-h-0 lg:w-auto lg:flex-1 lg:shrink" />
        <section className="relative flex min-h-0 flex-1 flex-col bg-[var(--papier)] max-lg:border-t-[5px] max-lg:border-double max-lg:border-[var(--encre)] lg:w-[27rem] lg:flex-none lg:overflow-y-auto lg:border-l-[5px] lg:border-double lg:border-[var(--encre)] xl:w-[31rem]">
          {p.recit ? <Recit titre={j.recit} lignes={p.lignes} /> : p.aRepondre ? <Epreuve p={p} avis={avis} /> : (
            <>
              <div className="flex-1 space-y-4 px-4 pt-4 pb-4 sm:px-6">
                {v.relayed ? <Alert tone="info">{j.repris}</Alert> : null}
                {v.step === "choose" ? <Guichet v={v} c={p.choix} set={p.choisis} /> : <Attente p={p} />}
                {avis}
                {v.access !== "SOLO" && v.me !== null ? <Signes p={p} /> : null}
                {p.lignes.length ? <details className="filet pt-1"><summary className="lien-c cursor-pointer">{j.recit}</summary><ul className="space-y-1">{p.lignes.map((x, i) => <li key={i} className="leading-snug">{x}</li>)}</ul></details> : null}
                {v.until && v.step === "choose" ? <p className="text-sm">{j.presse}</p> : null}
              </div>
              {v.step === "choose" ? <div className="filet sticky bottom-0 z-10 bg-[var(--papier)] px-4 pt-2.5 pb-[max(0.6rem,env(safe-area-inset-bottom))] sm:px-6"><button type="button" data-valider className="tampon rouge w-full !min-h-14 !text-xl" disabled={p.envoi || !p.pret} aria-busy={p.envoi} onClick={p.valide}>{j.valider}</button></div> : null}
            </>
          )}
        </section>
      </div>
      {p.coupe ? <p role="status" className="fixed inset-x-0 top-14 z-40 bg-[var(--vermillon)] px-4 py-2 text-center font-bold text-white">{j.perdu}</p> : null}
      {sortie ? <Sortie p={p} retour={retour} ferme={() => setSortie(false)} jeu={jeu} /> : null}
    </main>
  );
}
function Sortie({ p, retour, ferme, jeu }: { p: Partie; retour: string; ferme: () => void; jeu: VersionDuJeu<PropsEcran> }) {
  const j = p.g.jeu, seul = p.v.access === "SOLO" || p.v.me === null, d = useRef<HTMLDialogElement>(null);
  useEffect(() => { d.current?.showModal(); }, []);
  return (
    <dialog ref={d} onClose={ferme} className="feuillet m-auto w-[min(92vw,24rem)] p-6 text-[var(--encre)] backdrop:bg-[#150a36]/80">
      <h2 className="text-2xl">{j.quitter}</h2><p className="mt-2 leading-snug">{seul ? j.quitterSeul : j.quitterSur}</p>
      <div className="mt-5 grid gap-3"><button type="button" autoFocus className="tampon" onClick={() => d.current?.close()}>{j.rester}</button>{seul ? <Link href={retour} className="tampon creux">{j.pause}</Link> : null}{p.v.me === null ? null : <button type="button" className="tampon rouge" disabled={p.envoi} onClick={p.quitte}>{j.ouiQuitter}</button>}<span className="justify-self-center sm:hidden"><Sons /></span></div>
      <ReglagesJeu jeu={jeu} fait={() => d.current?.close()} />
    </dialog>
  );
}
/** La manche en toutes lettres, pendant que la scène la joue. Son propre résultat vient en premier. */
function Recit({ titre, lignes }: { titre: string; lignes: string[] }) {
  return <div className="px-4 py-5 sm:px-6" aria-live="polite"><h2 className="text-xl">{titre}</h2><ol className="mt-3">{lignes.map((x, i) => <li key={`${i}${x}`} className={cn("arrive border-t border-[var(--color-trait)] py-2 leading-snug", i ? "" : "text-lg font-bold")} style={{ animationDelay: `${i ? 700 + Math.min(i, 9) * 160 : 0}ms` }}>{x}</li>)}</ol></div>;
}
function Attente({ p }: { p: Partie }) {
  const { g, v } = p, j = g.jeu;
  return (
    <div aria-live="polite"><h2 className="text-2xl">{v.step === "watch" ? j.regarde : v.step === "out" ? j.sorti : j.attends}</h2>{v.seats.length > 1 ? <p>{j.prets(v.seats.filter((s) => s.ready).length, v.seats.length)}</p> : null}
      <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">{v.seats.map((s) => <li key={s.i} className={cn("text-center text-xs leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Effigie look={s.look} moi={s.me} /><span className="mt-1 block truncate">{s.me ? g.salle.toi : s.short}</span></li>)}</ul></div>
  );
}
/** La question du cours. Plein écran sur téléphone : rien ne distrait pendant qu'on réfléchit. */
function Epreuve({ p, avis }: { p: Partie; avis: React.ReactNode }) {
  const feuille = useRef<HTMLDivElement>(null);
  useEffect(() => { feuille.current?.scrollTo({ top: 0 }); }, []);
  if (!p.question) return null;
  return <div ref={feuille} className="arrive fixed inset-x-0 top-[calc(3.5rem+5px)] bottom-0 z-30 flex flex-col overflow-y-auto bg-[var(--papier)] px-4 pt-3 sm:px-6 lg:static lg:z-auto lg:min-h-full lg:flex-1 lg:overflow-visible"><Feuille p={p} avis={avis} /></div>;
}
/** L'énoncé, la réponse, puis la correction. `file` : tout est juste, la suite part toute seule. */
function Feuille({ p, avis, file, relis, volume }: { p: Partie; avis: React.ReactNode; file?: boolean; relis?: () => void; volume?: boolean }) {
  const { g, question: q, issue: o } = p, j = g.jeu, all = useT(), t = useGV(), haut = useRef<HTMLDivElement>(null), bas = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!o || file) return; if (volume) { const f = bas.current?.closest(".fiche"); f?.scrollTo({ top: f.scrollTop + bas.current!.getBoundingClientRect().top - f.getBoundingClientRect().top - 14, behavior: "smooth" }); } else showCorrection(haut.current, bas.current, o.review); }, [o, file, volume]);
  if (!q) return null;
  return (
    <>
      <p className="filet border-t-0 border-b-[1.500px] border-solid border-[var(--encre)] pb-1.5 font-bold">{o ? j.correction : j.reponds}</p>
      <div ref={haut} className="mt-3 scroll-mt-4 pb-4">
        <QuestionText q={q} />
        <form id="coup" className="mt-4 space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); p.reponds(); }}><QuestionFields key={p.moment} q={q} values={p.valeurs} onChange={p.setValeurs} disabled={p.envoi || !!o} reviewed={reviewedOf(o?.verdict, o?.review)} />{avis}</form>
        <HintList hints={q.hints} shown={p.aides} note={all.games.hintNote} />
      </div>
      {o && !file ? <div ref={bas} className="scroll-mt-4 pb-4" aria-live="polite"><CorrectionView cards={q.layout === "pairs" || q.layout === "memory"} verdict={o.verdict} solution={o.solution} review={o.review} partLabels={q.parts ? Object.fromEntries(q.parts.map((x) => [x.id, x.label])) : undefined} /></div> : null}
      <div className="mt-auto" />
      <ActionBar tone={!o ? "libre" : o.verdict.correct ? "juste" : o.verdict.score > 0 ? "presque" : "faux"} tabs={false}>
        {o ? <><span className="flex min-w-0 flex-1 items-center gap-2"><Mark correct={o.verdict.correct} score={o.verdict.score} size={32} /><b className="romain text-xl">{o.verdict.score >= 0.6 ? j.ok : o.verdict.score > 0 ? j.moitie : j.ko}</b></span><button type="button" data-suite className="tampon" onClick={file ? relis : p.continuer}>{file ? t.voir : p.enRetard ? j.voir : j.continuer}</button></>
          : <><button type="submit" form="coup" className="tampon rouge max-sm:flex-1" disabled={p.envoi} aria-busy={p.envoi}>{j.envoyer}</button><HintButton used={p.aides} total={q.hints.length} onClick={p.aide} disabled={p.envoi} /></>}
      </ActionBar>
    </>
  );
}
/** Des phrases toutes prêtes, à la place d'une messagerie. */
function Signes({ p }: { p: Partie }) {
  const { g, v } = p, j = g.jeu, faits = v.signals.filter((s) => s.seat === v.me).length;
  return (
    <div className="filet pt-1">
      {v.signals.length ? <ul className="space-y-1 pt-1" aria-live="polite">{v.signals.slice(-4).map((s, i) => <li key={i} className="arrive flex items-center gap-2 text-sm"><Effigie look={v.seats[s.seat]!.look} className="w-8 shrink-0" /><span><b>{s.seat === v.me ? g.salle.toi : v.seats[s.seat]!.short}</b>{g.colon}{j.signe[s.key]}</span></li>)}</ul> : null}
      <details><summary className="lien-c cursor-pointer">{j.signes}</summary><div className="flex flex-wrap gap-2 py-1">{j.signe.map((x, k) => <button key={x} type="button" className="min-h-11 border-[1.500px] border-[var(--encre)] bg-white px-3 font-bold disabled:opacity-40" disabled={p.envoi || faits >= 2 || v.step === "watch"} onClick={() => p.signe(k)}>{x}</button>)}</div></details>
    </div>
  );
}
