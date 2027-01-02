"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode, type Ref } from "react";
import type { FurtiveMode, SceneModel, SoundName } from "@p2/game/src/furtive/types";
import type { DitFurtif } from "@p2/game/src/furtive-3d/types";
import type { Options3D, Volume } from "@p2/game/src/trois-d/types";
import { Countdown } from "@/components/arena/countdown";
import { useLocale } from "@/i18n/client";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Bande, EcranVolume, auClavier } from "../../volume/ecran";
import { aVise, saitViser, type ImageVoulue } from "../../volume/image";
import { SoundSwitch, useAmbiance } from "../ambiance";
import { Agent, Lettres } from "../art";
import type { Draft } from "../choix";
import { complete } from "../choices";
import { hud } from "../narration";
import type { StageRef } from "../stage";
import { MODES, type Ecrit } from "./modes";
import "./theme.css";

type Props = {
  v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; model: SceneModel; hold: boolean; busy: boolean; pending: boolean; counting: boolean; asking: boolean; done: boolean; draft: Draft; image: ImageVoulue; report: string[]; /** L'ordre est complet : on peut le lancer. */ complet: boolean;
  set: (d: Draft) => void; fire: (d: Draft) => void; onCounted: () => void; onLeave: () => void; onRepli: () => void; onEnd: () => void; /** Le bouton vers la version Classique. */ version?: ReactNode;
  /** La question et sa correction. */ sheet: ReactNode; sheetRef: Ref<HTMLDivElement>; alert: ReactNode; signals: ReactNode; finish: ReactNode; ref?: Ref<StageRef>;
};
const monte = (el: HTMLElement, m: SceneModel, o: Options3D): Promise<Volume<SceneModel>> => import("@p2/game/src/furtive-3d").then((x) => x.monteFurtif(el, m, o as never));

/** Le feuillet qu'on relit : un papier qui se déplie au-dessus des choix, et que la touche Échap referme. */
function Feuillet({ titre, alerte, corps, ferme, ouvre }: { titre: string; alerte?: string; corps: ReactNode; ferme: string; ouvre: () => void }) {
  const [vu, setVu] = useState(false);
  return <div className="mb-1" onKeyDown={(e) => { if (vu && e.key === "Escape") { e.stopPropagation(); setVu(false); } }}>{vu ? <div className="feuillet mb-2 max-h-[46dvh] space-y-2 overflow-y-auto overscroll-contain bg-[#fff8e8] p-3 text-encre">{corps}</div> : null}<button type="button" className="ticket ordre !min-h-11" aria-expanded={vu} onClick={() => { ouvre(); setVu(!vu); }}><span>{vu ? ferme : titre}</span>{alerte && !vu ? <span className="text-xs font-bold opacity-80">{alerte}</span> : null}</button></div>;
}

/** Un mode de La Classe Furtive en volume : la salle prend tout l'écran, on joue du doigt, et la question monte dans l'action. */
export function EcranFurtif(p: Props) {
  const { v, head } = p, t = useU().f, k = t.volume, a = useAmbiance(), lang = useLocale(), mode = MODES[v.mode as FurtiveMode]!, [perte, setPerte] = useState(0), [aide, setAide] = useState(false), [souris, setSouris] = useState(false);
  useEffect(() => { setAide(!saitViser()); setSouris(window.matchMedia("(hover: hover) and (pointer: fine)").matches); }, []);
  // pendant le récit, la jauge baisse à chaque coup qui porte, pas après
  useEffect(() => { if (!p.hold) setPerte(0); }, [p.hold]);
  const sujet = useCallback((c: string) => shortSubject(c, v.subjects[c] ?? c, lang), [v.subjects, lang]);
  const c = useMemo((): Ecrit => ({ v, head, d: p.draft, t, lang, sujet, souris, lecon: (x) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", "), nom: (i) => (i === v.me ? t.play.you : v.seats[i]!.short) }), [v, head, p.draft, t, lang, sujet, souris]);
  const points = mode.points(c), choisi = mode.choisi(c), ordres = mode.ordres?.(c) ?? [], jauge = mode.jauge?.(c, perte), carnet = mode.carnet?.(c) ?? null, infos = jauge ? [] : hud(head, t), pareil = (x: Draft, y: Draft) => !!x && !!y && JSON.stringify(x) === JSON.stringify(y), trouve = points.findIndex((q) => pareil(q.choix, p.draft)), vise = trouve < 0 ? null : trouve;
  const peut = v.step === "choose" && !p.busy && !p.hold && !p.pending, suspens = p.pending && v.step === "choose" && vise !== null, prets = v.seats.filter((s) => s.ready).length;
  const tire = (d: Draft) => { if (!peut || !d) return; a.play(mode.sonGeste ?? "papier"); p.fire(d); }, choisit = (i: number) => { a.play("verrou"); p.set(points[i]!.choix); };
  const dire = (x: { sorte: string; n?: number; qui?: number }) => { const s = x.sorte as DitFurtif; if (s === "degats" || s === "mien") setPerte((n) => n + (x.n ?? 0)); return mode.dire?.({ ...x, sorte: s }, c) ?? (s === "degats" || s === "mien" ? `−${x.n ?? 0}` : s === "groupe" ? k.group(x.n ?? 2) : s === "rate" ? t.play.ko : s === "tenu" ? t.ev.retenue : s === "abri" ? k.back : ""); };
  return (
    <EcranVolume theme="furtif-volume" ref={p.ref as never} peut={peut} raconte={p.busy} suspens={suspens} finie={p.done} recit={p.report.join(" ")} question={p.asking ? p.sheet : null} ficheRef={p.sheetRef} fin={p.finish} decompte={p.counting ? t.count : null} onCompte={p.onCounted} onMot={(_, dernier) => a.play(dernier ? "cloche" : "compte")}
      onTouche={(e, can) => { if (!can) return; const i = auClavier(e, points, vise); if (i !== null) choisit(i); }}
      salle={{ monte, model: p.model, hold: p.hold, niveau: p.image === "auto" ? undefined : p.image, points, vise, geste: typeof mode.geste === "function" ? mode.geste(c) : mode.geste, sonGeste: mode.sonGeste, dire, sound: (n) => a.play(n as SoundName), onVise: (i) => { if (i !== vise) p.set(points[i]!.choix); }, onJoue: (i, de) => { const x = mode.glisse ? mode.glisse(i, de, c) ?? (de === null ? points[i]!.choix : null) : points[i]!.choix; if (!x) return; aVise(); if (complete(v, x)) tire(x); else p.set(x); }, onTouche: (i) => { if (vise === i && complete(v, points[i]!.choix)) tire(points[i]!.choix); else choisit(i); }, onRepli: p.onRepli }}
      tete={(
        <header className="nuit pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-1 px-1 pt-[max(0.25rem,env(safe-area-inset-top))] sm:gap-3 sm:px-3">
          <button type="button" onClick={p.onLeave} aria-label={t.play.leave} className="pointer-events-auto grid size-12 shrink-0 place-items-center"><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d="M4 3H15V21H4Z" fill="#e4361f" /><path d="M7 6 13 4.500V21L7 19Z" fill="#fff8e8" /><path d="M16 11H23V13H16Z" fill="#ffc61a" /><path d="M16 8V16L12 12Z" fill="#ffc61a" /></svg></button>
          <div className="min-w-0 max-w-xl flex-1 pt-1.5">
            <div className="flex items-baseline justify-between gap-3"><h1 className="truncate text-xl sm:text-2xl">{mode.titre?.(c) ?? v.modeName}</h1>{jauge?.texte ? <span className="shrink-0 text-sm font-bold tabular-nums">{jauge.texte}</span> : null}</div>
            {jauge ? <div className="mt-1"><Bande part={jauge.part} label={jauge.label} couleur={jauge.couleur} /></div> : null}
            <p className="mt-1 flex flex-wrap gap-x-3 text-sm leading-tight font-bold"><span>{t.play.round(head.round, head.rounds)}</span>{infos.map((x) => <span key={x}>{x}</span>)}{mode.detail?.(c)}</p>
          </div>
          <div className="ml-auto shrink-0 pt-1 text-right">{v.until && !p.busy ? <p className="affiche px-2 text-4xl text-craie-jaune"><span className="sr-only">{t.play.left}</span><Countdown until={v.until} now={v.now} onEnd={p.onEnd} /></p> : null}<span className="flex items-center justify-end">{p.done ? null : p.version}<span className="pointer-events-auto max-sm:hidden"><SoundSwitch dark /></span></span></div>
        </header>
      )}
      commande={(
        <div className="nuit">
          {p.signals}
          {v.relayed ? <p className="mb-1 font-bold text-craie-jaune">{t.play.relayed}</p> : null}
          {carnet ? <Feuillet {...carnet} ferme={k.traitre.close} ouvre={() => a.play("papier")} /> : null}
          <div className="min-h-[4.4rem] leading-snug" aria-live="polite">{choisi ? <><p className="affiche text-[1.7rem]">{choisi.titre}</p>{choisi.sous ? <p className="truncate">{choisi.sous}</p> : null}{choisi.note ? <p className="text-sm text-[#ffe59a]">{choisi.note}</p> : null}</> : <><p className="affiche text-[1.7rem]">{t.play.choose}</p>{mode.invite && (aide || head.round <= 1) ? <p>{mode.invite(c)}</p> : null}</>}</div>
          {p.alert}
          <div className={cn("mt-2 flex items-stretch gap-3", ordres.length > 2 && "flex-col gap-2")}>
            {ordres.length ? <div className={cn("flex items-stretch gap-2", ordres.length > 2 && "-mx-3 overflow-x-auto px-3 pb-1")}>{ordres.map((o) => <button key={o.key} type="button" className={cn("ticket ordre shrink-0", o.ton)} aria-pressed={o.on} disabled={o.off} onClick={() => { a.play("papier"); p.set(o.on ? null : o.choix); }}><span>{o.label}</span>{o.note ? <span className="text-xs font-bold opacity-80">{o.note}</span> : null}</button>)}</div> : null}
            <button type="button" data-valider className="ticket feu flex-1" disabled={!p.complet} onClick={() => tire(p.draft)}>{mode.bouton(c)}</button>
          </div>
        </div>
      )}
      attente={<div className="nuit">{p.signals}<p className="affiche text-2xl">{v.step === "watch" ? t.play.watch : v.step === "out" ? t.play.out : t.play.wait}</p>{v.seats.length > 1 ? <p className="font-bold">{t.play.ready(prets, v.seats.length)}</p> : null}<ul className="mt-1 flex gap-1 overflow-x-auto">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-11 shrink-0 text-center text-[0.68rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Agent look={s.look} team={v.teams ? s.team : undefined} />{s.me ? t.play.you : s.short}</li>)}</ul></div>}
      chargement={(part) => <><p className="text-[clamp(2.6rem,13vw,5.5rem)]"><Lettres>{v.modeName}</Lettres></p>
        <ul className="flex flex-wrap justify-center gap-2">{[...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6).map((s) => <li key={s.i} className="w-16 text-center text-xs font-bold sm:w-20"><Agent look={s.look} />{s.me ? t.play.you : s.short}</li>)}</ul>
        <div className="w-full max-w-sm"><Bande part={part} label={k.load} role="progressbar" couleur="var(--v-accent)" /><p className="mt-2 font-bold">{k.load}</p></div></>}
    />
  );
}
