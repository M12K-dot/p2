"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode, type Ref } from "react";
import type { DitEpreuves } from "@p2/game/src/epreuves-3d/types";
import type { Options3D, Volume } from "@p2/game/src/trois-d/types";
import type { Epreuve, SceneModel, SoundName } from "@p2/game/src/trois-epreuves/types";
import { Countdown } from "@/components/arena/countdown";
import { useLocale } from "@/i18n/client";
import { useE } from "@/i18n/trois-epreuves-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Bande, EcranVolume, auClavier } from "../../volume/ecran";
import { aVise, saitViser, type ImageVoulue } from "../../volume/image";
import { SoundSwitch, useAmbiance } from "../ambiance";
import { TRIOS, Tete, echarpeDe, image } from "../art";
import type { Draft } from "../choices";
import { hud } from "../narration";
import type { StageRef } from "../stage";
import { MODES, type Ecrit } from "./modes";
import { Fil, Porte, Viseur } from "./papier";
import "./theme.css";

type Props = {
  v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; model: SceneModel; hold: boolean; busy: boolean; pending: boolean; counting: boolean; asking: boolean; done: boolean; draft: Draft; image: ImageVoulue; report: string[]; /** Le choix est complet : on peut le lancer. */ complet: boolean;
  set: (d: Draft) => void; fire: (d: Draft) => void; onCounted: () => void; onLeave: () => void; onRepli: () => void; onEnd: () => void; /** Le bouton vers la version Classique. */ version?: ReactNode;
  /** La question et sa correction. */ sheet: ReactNode; sheetRef: Ref<HTMLDivElement>; alert: ReactNode; signals: ReactNode; finish: ReactNode; ref?: Ref<StageRef>;
};
const monte = (el: HTMLElement, m: SceneModel, o: Options3D): Promise<Volume<SceneModel>> => import("@p2/game/src/epreuves-3d").then((x) => x.monteUnivers(el, m, o as never));
const pareil = (x: Draft, y: Draft) => !!x && !!y && JSON.stringify(x) === JSON.stringify(y);

/** Une étape des Trois Épreuves en volume : le val prend tout l'écran, et la question se déroule dans l'action. */
export function EcranEpreuves(p: Props) {
  const { v, head } = p, t = useE(), k = t.volume, a = useAmbiance(), lang = useLocale(), mode = MODES[v.mode as Epreuve]!, [perte, setPerte] = useState(0), [aide, setAide] = useState(false), [souris, setSouris] = useState(false);
  useEffect(() => { setAide(!saitViser()); setSouris(window.matchMedia("(hover: hover) and (pointer: fine)").matches); }, []);
  // pendant le récit, ce qu'on perd s'en va au moment où on le voit partir
  useEffect(() => { if (!p.hold) setPerte(0); }, [p.hold]);
  const sujet = useCallback((c: string) => shortSubject(c, v.subjects[c] ?? c, lang), [v.subjects, lang]);
  const c = useMemo((): Ecrit => ({ v, head, d: p.draft, t, sujet, souris, lecon: (x) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", "), nom: (i) => (i === v.me ? t.play.you : v.seats[i]!.short) }), [v, head, p.draft, t, sujet, souris]);
  const points = mode.points(c), choisi = mode.choisi(c), ordres = mode.ordres?.(c) ?? [], detail = mode.detail?.(c, perte), trouve = points.findIndex((q) => pareil(q.choix, p.draft)), vise = trouve < 0 ? null : trouve;
  const peut = v.step === "choose" && !p.busy && !p.hold && !p.pending, suspens = p.pending && v.step === "choose" && (vise !== null || (!!mode.depose && p.complet)), prets = v.seats.filter((s) => s.ready).length;
  const eux = TRIOS.has(v.mode) ? v.seats.filter((s) => Math.floor(s.i / 3) === Math.floor((v.me ?? 0) / 3)) : [...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6);
  const tire = (d: Draft) => { if (!peut || !d) return; a.play(mode.sonGeste ?? "pose"); p.fire(d); }, joue = (i: number) => { const d = points[i]!.choix; if (!mode.prete || mode.prete(c, d)) tire(d); else choisit(i); }, choisit = (i: number) => { a.play("pose"); p.set(points[i]!.choix); }, pose = (i: number, de: number | null) => { a.play("pose"); p.set(mode.depose!(c, i, de)); };
  const dire = (x: { sorte: string; n?: number; qui?: number }) => { const s = x.sorte as DitEpreuves; if (s === "souffle") setPerte((n) => n + (x.n ?? 1)); return mode.dire?.({ ...x, sorte: s }, c) ?? (s === "rate" ? t.play.ko : s === "tenu" ? t.ev.retenue : k.say[s] ?? ""); };
  return (
    <EcranVolume theme="epreuves-volume" ref={p.ref as never} peut={peut} raconte={p.busy} suspens={suspens} finie={p.done} recit={p.report.join(" ")} question={p.asking ? p.sheet : null} ficheRef={p.sheetRef} fin={p.finish} decompte={p.counting ? t.count : null} onCompte={p.onCounted} onMot={(_, dernier) => a.play(dernier ? "gong" : "tambour")}
      onTouche={(e, can) => { if (!can) return; const ici = Number((document.activeElement as HTMLElement | null)?.dataset.point ?? NaN), i = auClavier(e, points, mode.depose ? (Number.isNaN(ici) ? null : ici) : vise); if (i !== null && !mode.depose) choisit(i); }}
      salle={{ monte, model: p.model, hold: p.hold, niveau: p.image === "auto" ? undefined : p.image, points, vise, geste: typeof mode.geste === "function" ? mode.geste(c) : mode.geste, sonGeste: mode.sonGeste, dire, sound: (n) => a.play(n as SoundName), viseur: <Viseur />, onVise: (i) => { if (i !== vise && !mode.depose) p.set(points[i]!.choix); }, onJoue: (i, de) => { aVise(); if (mode.depose) pose(i, de); else joue(i); }, onTouche: (i) => { if (mode.depose) pose(i, null); else if (vise === i) joue(i); else choisit(i); }, onRepli: p.onRepli }}
      tete={(
        <header className="tete sombre pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-1 px-1 pt-[max(0.25rem,env(safe-area-inset-top))] sm:gap-3 sm:px-3">
          <button type="button" onClick={p.onLeave} aria-label={t.play.leave} className="pointer-events-auto grid size-12 shrink-0 place-items-center"><Porte /></button>
          <div className="min-w-0 flex-1 pt-1.5"><h1 className="truncate text-[1.7rem] sm:text-4xl">{v.modeName}</h1><div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1"><Fil a={head.round} b={head.rounds} label={t.play.round(head.round, head.rounds)} />{detail ?? hud(head, t).map((x) => <p key={x} className="text-sm font-bold">{x}</p>)}</div></div>
          <div className="shrink-0 pt-1 text-right">{v.until && !p.busy ? <p className="pinceau px-2 text-4xl text-[#ffd9a0]"><span className="sr-only">{t.play.left}</span><Countdown until={v.until} now={v.now} onEnd={p.onEnd} /></p> : null}<span className="flex items-center justify-end">{p.done ? null : p.version}<span className="pointer-events-auto max-sm:hidden"><SoundSwitch dark /></span></span></div>
        </header>
      )}
      commande={(
        <div className="sombre">
          {p.signals}
          {v.relayed ? <p className="mb-1 font-bold text-[#ffd9a0]">{t.play.relayed}</p> : null}
          <div className="min-h-[4.6rem] leading-snug" aria-live="polite">{choisi ? <><p className="pinceau text-[1.65rem]">{choisi.titre}</p>{choisi.sous ? <p className="line-clamp-2 font-bold">{choisi.sous}</p> : null}{choisi.note ? <p className="text-sm">{choisi.note}</p> : null}</> : <><p className="pinceau text-[1.65rem]">{mode.appel?.(c) ?? k.pick}</p>{aide || head.round <= 1 ? <p>{mode.invite(c)}</p> : null}</>}</div>
          {p.alert}
          <div className="lg:flex lg:items-end lg:gap-3">
          {ordres.length ? <div className="-mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1 lg:mr-0 lg:min-w-0 lg:pr-0">{ordres.map((o) => <button key={o.key} type="button" className="jeton shrink-0" aria-pressed={o.on} disabled={o.off} onClick={() => { a.play("pose"); p.set(o.on ? null : o.choix); }}><span>{o.label}{o.note ? <span className="block text-xs font-normal">{o.note}</span> : null}</span></button>)}</div> : null}
          <button type="button" data-valider className="galet grand mt-2 w-full lg:w-auto lg:min-w-72 lg:flex-1" disabled={!p.complet} onClick={() => tire(p.draft)}>{mode.bouton(c)}</button>
          </div>
        </div>
      )}
      attente={<div className="sombre">{p.signals}<p className="pinceau text-3xl">{v.step === "watch" ? t.play.watch : v.step === "out" ? t.play.out : t.play.wait}</p>{v.seats.length > 1 ? <p className="font-bold">{t.play.ready(prets, v.seats.length)}</p> : null}<ul className="mt-1 flex gap-1 overflow-x-auto">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-12 shrink-0 text-center text-[0.68rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Tete look={s.look} echarpe={echarpeDe(v, s)} />{s.me ? t.play.you : s.short}</li>)}</ul></div>}
      chargement={(part) => <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={image(v.mode)} alt="" className="image" /><span className="voile" aria-hidden /><p className="pinceau text-center text-[clamp(2.8rem,13vw,5rem)]">{v.modeName}</p>
        <ul className="flex flex-wrap justify-center gap-3">{eux.map((s) => <li key={s.i} className="w-16 text-center text-sm font-bold sm:w-20"><Tete look={s.look} echarpe={echarpeDe(v, s)} />{s.me ? t.play.you : s.short}</li>)}</ul>
        <div className="w-full max-w-sm"><Bande part={part} label={k.load} role="progressbar" couleur="var(--v-accent)" /><p className="mt-2 text-center font-bold">{k.load}</p></div></>}
    />
  );
}
