"use client";
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import type { SceauxMode, SceneModel, SoundName } from "@p2/game/src/academie-des-sceaux/types";
import type { DitAcademie } from "@p2/game/src/academie-3d/types";
import type { Options3D, Volume } from "@p2/game/src/trois-d/types";
import { Countdown } from "@/components/arena/countdown";
import { useLocale } from "@/i18n/client";
import { MOTS } from "@/i18n/univers-academie-volume";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Bande, EcranVolume, auClavier } from "../../volume/ecran";
import { aVise, saitViser, type ImageVoulue } from "../../volume/image";
import { Son, useAmbiance } from "../ambiance";
import { Art, Eleve } from "../art";
import { complete } from "../choices";
import type { Draft } from "../lignes";
import { hud } from "../narration";
import type { StageRef } from "../stage";
import { MODES, type Ecrit } from "./modes";
import "./theme.css";

type Props = {
  v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; model: SceneModel; hold: boolean; busy: boolean; pending: boolean; counting: boolean; asking: boolean; done: boolean; draft: Draft; image: ImageVoulue; report: string[]; /** Le choix est complet : on peut le jouer. */ complet: boolean;
  set: (d: Draft) => void; joue: (d: Draft) => void; onCounted: () => void; onLeave: () => void; onRepli: () => void; onEnd: () => void; /** Le bouton vers la version Classique. */ version?: ReactNode;
  /** La question et sa correction. */ sheet: ReactNode; sheetRef: Ref<HTMLDivElement>; alert: ReactNode; signals: ReactNode; finish: ReactNode; ref?: Ref<StageRef>;
};
const monte = (el: HTMLElement, m: SceneModel, o: Options3D): Promise<Volume<SceneModel>> => import("@p2/game/src/academie-3d").then((x) => x.monteAcademie(el, m, o as never)), pareil = (x: Draft, y: Draft) => !!x && !!y && JSON.stringify(x) === JSON.stringify(y);

/** Un mode de L'Académie des Sceaux en volume : la crypte prend tout l'écran, on trace du doigt, et la question monte dans l'action. */
export function EcranAcademie(p: Props) {
  const { v, head } = p, t = useA(), k = t.volume, a = useAmbiance(), lang = useLocale(), mode = MODES[v.mode as SceauxMode]!, [perte, setPerte] = useState(0), [aide, setAide] = useState(false), [souris, setSouris] = useState(false), [feuille, setFeuille] = useState(false);
  useEffect(() => { setAide(!saitViser()); setSouris(window.matchMedia("(hover: hover) and (pointer: fine)").matches); }, []);
  // pendant le récit, la jauge baisse à chaque coup qui porte, pas après
  useEffect(() => { if (!p.hold) setPerte(0); }, [p.hold]);
  const sujet = useCallback((c: string) => shortSubject(c, v.subjects[c] ?? c, lang), [v.subjects, lang]);
  const c = useMemo((): Ecrit => ({ v, head, d: p.draft, t, sujet, souris, m: MOTS[lang === "en" ? "en" : "fr"], lecon: (x) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", "), nom: (i) => (i === v.me ? t.play.you : v.seats[i]!.short) }), [v, head, p.draft, t, sujet, souris, lang]);
  const points = mode.points(c).map((q) => ({ ...q, long: q.long.replace(/\.{2,}/g, ".") })), choisi = mode.choisi(c), ordres = mode.ordres?.(c) ?? [], rang = mode.rang?.(c) ?? [], jauge = mode.jauge?.(c, perte), panneau = mode.panneau?.(c, p.set) ?? null, charge = mode.charge?.(c) ?? k.load, infos = jauge ? [] : hud(head, t), trouve = points.findIndex((q) => pareil(q.choix, p.draft)), vise = trouve < 0 ? null : trouve;
  const peut = v.step === "choose" && !p.busy && !p.hold && !p.pending, suspens = p.pending && v.step === "choose" && vise !== null, prets = v.seats.filter((s) => s.ready).length;
  // la feuille se ferme d'elle-même quand la manche part
  useEffect(() => { if (!peut) setFeuille(false); }, [peut]);
  const joue = (d: Draft) => { if (peut && d) p.joue(d); }, choisit = (i: number) => { a.play("geste"); p.set(points[i]!.choix); };
  const dire = (x: { sorte: string; n?: number; qui?: number }) => { const s = x.sorte as DitAcademie, coup = s === "degats" || s === "mien" || s === "double"; if (coup) setPerte((n) => n + (x.n ?? 0)); else if (s === "nourri") setPerte((n) => n - (x.n ?? 0)); return mode.dire?.({ ...x, sorte: s }, c) ?? (coup ? `−${x.n ?? 0}` : s === "groupe" ? k.group(x.n ?? 2) : s === "rate" ? t.play.ko : s === "tenu" ? t.held : s === "gain" ? `+${x.n ?? 0}` : s === "perte" ? `−${x.n ?? 0}` : ""); };
  return (
    <EcranVolume theme="academie-volume" ref={p.ref as never} peut={peut} raconte={p.busy} suspens={suspens} finie={p.done} recit={p.report.join(" ")} question={p.asking ? p.sheet : null} ficheRef={p.sheetRef} fin={p.finish} decompte={p.counting ? t.count : null} onCompte={p.onCounted} onMot={(_, dernier) => a.play(dernier ? "gong" : "compte")}
      onTouche={(e, can) => { if (!can) return; const i = auClavier(e, points, vise); if (i !== null) choisit(i); }}
      salle={{ monte, model: p.model, hold: p.hold, niveau: p.image === "auto" ? undefined : p.image, points, vise, geste: typeof mode.geste === "function" ? mode.geste(c) : mode.geste, sonGeste: mode.sonGeste, viseur: TRACE, dire, sound: (n) => a.play(n as SoundName), onVise: (i) => { if (i !== vise) p.set(points[i]!.choix); }, onJoue: (i, de) => { const x = mode.glisse ? (mode.glisse(i, de, c) ?? (de === null ? points[i]!.choix : null)) : points[i]!.choix; if (!x) return; aVise(); if (complete(v, x)) joue(x); else p.set(x); }, onTouche: (i) => { if (vise === i && complete(v, points[i]!.choix)) joue(points[i]!.choix); else choisit(i); }, onRepli: p.onRepli }}
      tete={(
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-1 px-1 pt-[max(0.35rem,env(safe-area-inset-top))] sm:gap-3 sm:px-3">
          <button type="button" onClick={p.onLeave} aria-label={t.play.leave} className="pointer-events-auto grid size-12 shrink-0 place-items-center rounded-full"><svg viewBox="0 0 32 32" className="size-8" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 5.500A12 12 0 1 0 21 26.500" stroke="#8fc0b2" /><path d="M14 16H28M23 11 28 16 23 21" stroke="#f2cf7a" /></svg></button>
          <div className="min-w-0 max-w-lg flex-1 pt-2">
            <div className="flex items-baseline justify-between gap-3"><h1 className="truncate text-lg !font-medium sm:text-xl">{mode.titre?.(c) ?? v.modeName}</h1>{jauge?.texte ? <span className="shrink-0 text-sm font-semibold tabular-nums">{jauge.texte}</span> : null}</div>
            {jauge ? <div className="mt-1.5"><Bande part={jauge.part} label={jauge.label} /></div> : null}
            <p className="mt-1.5 flex flex-wrap gap-x-3.5 text-[0.82rem] leading-snug sm:text-sm"><span>{t.play.round(head.round, head.rounds)}</span>{infos.map((x) => <span key={x}>{x}</span>)}{mode.detail?.(c)}</p>
          </div>
          <div className="ml-auto flex shrink-0 flex-col items-end gap-1 pt-1 sm:flex-row sm:items-center sm:gap-2">{v.until && !p.busy ? <p className="grid size-12 place-items-center rounded-full shadow-[inset_0_0_0_1.5px_var(--v-accent)]"><span className="sr-only">{t.play.left}</span><span className="text-[0.95rem] font-semibold tabular-nums"><Countdown until={v.until} now={v.now} onEnd={p.onEnd} /></span></p> : null}{p.done ? null : p.version}<Son className="pointer-events-auto max-sm:hidden" /></div>
        </header>
      )}
      commande={(
        <div style={{ "--teinte": choisi?.teinte ?? "var(--v-accent)" } as CSSProperties}>
          {p.signals}
          {v.relayed ? <p className="mb-1 text-[var(--v-accent)]">{t.play.relayed}</p> : null}
          <div className="min-h-[4.9rem] leading-snug" aria-live="polite">{choisi ? <><p className="ample text-2xl text-[var(--teinte)]">{choisi.titre}</p>{choisi.sous ? <p className="mt-0.5 line-clamp-2 text-[0.95rem]">{choisi.sous}</p> : null}{choisi.note ? <p className="text-sm text-[#cfe0d6]">{choisi.note}</p> : null}</> : <><p className="ample text-2xl">{mode.vide?.(c) ?? k.choose}</p>{mode.invite && (aide || head.round <= 1) ? <p className="mt-0.5 text-[0.95rem]">{mode.invite(c)}</p> : null}</>}</div>
          {p.alert}
          {rang.length ? <div role="group" className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${rang.length > 4 ? 3 : rang.length}, minmax(0, 1fr))` }}>{rang.map((o) => <button key={o.key} type="button" className="jeton ordre" aria-pressed={o.on} disabled={o.off} aria-label={[o.label, o.note].filter(Boolean).join(". ")} onClick={() => { a.play("geste"); p.set(o.choix); }}>{o.icone ? <Art svg={o.icone} className="w-7 shrink-0" /> : null}<span className="min-w-0">{o.label}</span></button>)}</div> : null}
          {panneau ? <button type="button" className="jeton mt-2 w-full justify-center" aria-haspopup="dialog" aria-pressed={!!panneau.pris} onClick={() => { a.play("geste"); setFeuille(true); }}>{panneau.label}{panneau.pastille ? <span className="ml-1.5 rounded-full bg-[var(--v-accent)] px-2 text-xs font-semibold text-[#10231c]">{panneau.pastille}</span> : null}</button> : null}
          {panneau && feuille ? <Feuille titre={panneau.label} fermer={MOTS[lang === "en" ? "en" : "fr"]["la-loi-des-barrieres"].fermer} onFerme={() => setFeuille(false)}>{panneau.corps}</Feuille> : null}
          <div className="mt-2.5 flex items-stretch gap-2.5">
            {ordres.map((o) => <button key={o.key} type="button" className="cachet ordre" aria-pressed={o.on} disabled={o.off} onClick={() => { a.play("geste"); p.set(o.on ? null : o.choix); }}>{o.label}{o.note ? <span className="block text-xs font-normal opacity-80">{o.note}</span> : null}</button>)}
            <button type="button" data-valider className="cachet plein flex-1" disabled={!p.complet} onClick={() => joue(p.draft)}>{mode.bouton(c)}</button>
          </div>
        </div>
      )}
      attente={<div>{p.signals}<p className="ample text-xl">{v.step === "watch" ? t.play.watch : v.step === "out" ? t.play.out : t.play.wait}</p>{v.seats.length > 1 ? <p className="mt-0.5 text-[0.95rem]">{t.play.ready(prets, v.seats.length)}</p> : null}<ul className="mt-2 flex gap-2 overflow-x-auto pb-1">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-12 shrink-0 text-center text-[0.72rem] leading-tight transition-opacity", s.ready ? "" : "opacity-40")}><Medaillon v={v} i={s.i} on={s.ready} />{s.me ? t.play.you : s.short}</li>)}</ul></div>}
      chargement={(part) => <><p className="ample text-center text-[clamp(2.2rem,10.5vw,4.6rem)]">{v.modeName}</p>
        <ul className="flex flex-wrap justify-center gap-3">{[...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6).map((s) => <li key={s.i} className="w-14 text-center text-xs sm:w-16"><Medaillon v={v} i={s.i} on={s.me} />{s.me ? t.play.you : s.short}</li>)}</ul>
        <div className="w-full max-w-xs text-center"><Bande part={part} label={charge} role="progressbar" /><p className="mt-3">{charge}</p></div></>}
    />
  );
}
/** Une feuille posée par-dessus la scène : elle prend le clavier, et se ferme par Échap ou par son bouton. */
function Feuille({ titre, fermer, onFerme, children }: { titre: string; fermer: string; onFerme: () => void; children: ReactNode }) {
  const pose = useCallback((x: HTMLDialogElement | null) => { if (x && !x.open) x.showModal(); }, []);
  return <dialog ref={pose} aria-label={titre} onClose={onFerme} className="feuille"><div className="flex flex-col gap-4 px-4 pt-5 pb-4 sm:px-6"><h2 className="ample text-2xl">{titre}</h2>{children}<button type="button" className="cachet plein sticky bottom-2 w-full" onClick={onFerme}>{fermer}</button></div></dialog>;
}
/** Le cercle qui se referme pendant qu'on garde le doigt : il devient le contour du sceau. */
const TRACE = <><circle cx="50" cy="50" r="42" fill="none" stroke="var(--v-clair)" strokeWidth="1" opacity="0.3" /><circle className="jauge" cx="50" cy="50" r="42" fill="none" stroke="var(--v-accent)" strokeWidth="3" strokeLinecap="round" pathLength={100} transform="rotate(-90 50 50)" /></>;
const Medaillon = ({ v, i, on }: { v: MatchView; i: number; on: boolean }) => { const s = v.seats[i]!; return <span className={cn("mb-1 block overflow-hidden rounded-full bg-[#123433] px-1 pt-1.5", on && "shadow-[0_0_0_2px_var(--v-accent)]")}><Eleve look={s.look} team={v.teams ? s.team : undefined} className="aspect-square overflow-hidden" /></span>; };
