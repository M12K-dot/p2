"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import type { SceneModel, SelectionMode, SoundName } from "@p2/game/src/selection/plan";
import type { DitSelection } from "@p2/game/src/selection-3d/types";
import type { Options3D, Volume } from "@p2/game/src/trois-d/types";
import { Countdown } from "@/components/arena/countdown";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { Bande, EcranVolume, auClavier } from "../../volume/ecran";
import { aVise, saitViser, type ImageVoulue } from "../../volume/image";
import { SoundSwitch, useAmbiance } from "../ambiance";
import { Bust, COLORS, LIME, Mots } from "../art";
import { complete, type Draft } from "../choices";
import { hud } from "../narration";
import type { StageRef } from "../stage";
import { useS } from "../text";
import { MODES, type Ecrit, type Rang } from "./modes";
import "./theme.css";

type Props = {
  v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; model: SceneModel; hold: boolean; busy: boolean; pending: boolean; counting: boolean; asking: boolean; done: boolean; draft: Draft; image: ImageVoulue; report: string[]; /** L'ordre est complet : on peut le lancer. */ complet: boolean; /** Sorti pour de bon, et pas seulement au repos. */ sorti: boolean;
  set: (d: Draft) => void; fire: (d: Draft) => void; onCounted: () => void; onLeave: () => void; onRepli: () => void; onEnd: () => void; /** Le bouton vers la version Classique. */ version?: ReactNode;
  /** La question et sa correction. */ sheet: ReactNode; sheetRef: Ref<HTMLDivElement>; alert: ReactNode; signals: ReactNode; finish: ReactNode; ref?: Ref<StageRef>;
};
const monte = (el: HTMLElement, m: SceneModel, o: Options3D): Promise<Volume<SceneModel>> => import("@p2/game/src/selection-3d").then((x) => x.monteSelection(el, m, o as never));
/** Le viseur : trois couloirs qui se resserrent sur le coin. */
const COULOIRS = <g fill="none" strokeLinecap="round"><circle className="jauge" cx="50" cy="50" r="44" pathLength={100} stroke="var(--v-accent)" strokeWidth="5" transform="rotate(-90 50 50)" /><circle cx="50" cy="50" r="31" stroke="var(--v-clair)" strokeWidth="3" strokeDasharray="38 10.700" /><circle cx="50" cy="50" r="18" stroke="var(--v-clair)" strokeWidth="2.500" strokeDasharray="22 6.300" /><circle cx="50" cy="50" r="3" fill="var(--v-vif)" stroke="none" /></g>;
/** Une cage vue de face, et le gardien là où il se tient. */
const Cage = ({ i }: { i: number }) => <svg viewBox="0 0 48 26" className="h-6 w-11" aria-hidden><path d="M3 25V3H45V25" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /><path d="M10 4V24M17 4V24M24 4V24M31 4V24M38 4V24M4 10H44M4 17H44" stroke="currentColor" strokeWidth="1" opacity="0.35" /><g transform={`translate(${[12, 24, 36][i]} 0)`} fill="currentColor"><circle cx="0" cy="9.500" r="2.900" /><path d="M-7.500 9.500 -3 14V25H-0.500V20H0.500V25H3V14L7.500 9.500 6 7.800 2.500 12H-2.500L-6 7.800Z" /></g></svg>;

/** Combien de jetons : deux boutons et une glissière. */
function Curseur({ val, max, nom, choix, moins, plus, valeur, set }: NonNullable<Rang["curseur"]> & { moins: string; plus: string; valeur: string; set: (d: Draft) => void }) {
  return <div className="couloir jetons"><button type="button" aria-label={moins} disabled={val <= 0} onClick={() => set(choix(val - 1))}>−</button><input type="range" min={0} max={max} value={val} aria-label={nom} aria-valuetext={valeur} onChange={(e) => set(choix(Number(e.target.value)))} /><button type="button" aria-label={plus} disabled={val >= max} onClick={() => set(choix(val + 1))}>+</button></div>;
}

/** Un mode de La Sélection en volume : le terrain prend tout l'écran, on joue du doigt, et la question monte dans l'action. */
export function EcranSelection(p: Props) {
  const { v, head } = p, t = useS(), k = t.volume, a = useAmbiance(), lang = useLocale(), mode = MODES[v.mode as SelectionMode]!, [aide, setAide] = useState(false), [souris, setSouris] = useState(false);
  useEffect(() => { setAide(!saitViser()); setSouris(window.matchMedia("(hover: hover) and (pointer: fine)").matches); }, []);
  const sujet = useCallback((c: string) => shortSubject(c, v.subjects[c] ?? c, lang), [v.subjects, lang]);
  const c = useMemo((): Ecrit => ({ v, head, d: p.draft, t, sujet, souris, lecon: (x) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", "), nom: (i) => (i === v.me ? t.play.you : v.seats[i]!.short) }), [v, head, p.draft, t, sujet, souris]);
  const points = mode.points(c), vise = mode.vise(c), choisi = mode.choisi(c), rangs = mode.rangs?.(c) ?? [], infos = hud(head, t), peut = v.step === "choose" && !p.busy && !p.hold && !p.pending, suspens = p.pending && v.step === "choose" && vise !== null, prets = v.seats.filter((s) => s.ready).length;
  const geste = typeof mode.geste === "function" ? mode.geste(c) : mode.geste, rappel = mode.rappel?.(c), tenu = useRef(0), prend = (d: Draft) => { tenu.current = v.turn; a.play("toucher"); p.set(d); };
  // un choix réglé d'avance se confirme d'abord : le toucher une fois ne le joue pas
  // un ordre encore incomplet se garde ; il ne part que lorsqu'il a tout ce qu'il lui faut
  const tire = (d: Draft) => { if (!peut || !d) return; if (!complete(v, d)) { prend(d); return; } a.play("toucher"); p.fire(d); }, choisit = (i: number) => prend(points[i]!.choix), touche = (i: number) => { if (tenu.current === v.turn && (vise === i || points[i]!.depot)) tire(points[i]!.choix); else choisit(i); };
  return (
    <EcranVolume theme="selection-volume" ref={p.ref as never} peut={peut} raconte={p.busy} suspens={suspens} finie={p.done} recit={p.report.join(" ")} question={p.asking ? p.sheet : null} ficheRef={p.sheetRef} fin={p.finish} decompte={p.counting ? t.count : null} onCompte={p.onCounted} onMot={(_, dernier) => a.play(dernier ? "sifflet" : "compte")}
      onTouche={(e, can) => { if (!can) return; const pas = mode.colonnes && vise !== null ? { ArrowUp: -mode.colonnes, ArrowDown: mode.colonnes }[e.key] : undefined, i = pas ? vise! + pas : auClavier(e, points, vise); if (pas) e.preventDefault(); if (i !== null && points[i]) choisit(i); }}
      salle={{ monte, model: p.model, hold: p.hold, niveau: p.image === "auto" ? undefined : p.image, points, vise, geste, sonGeste: mode.sonGeste, viseur: COULOIRS, dire: (x) => mode.dire({ ...x, sorte: x.sorte as DitSelection }, c), sound: (n) => a.play(n as SoundName), onVise: (i) => { if (i !== vise) p.set(points[i]!.choix); }, onJoue: (i, de) => { aVise(); tire(mode.joue?.(i, de, c) ?? points[i]!.choix); }, onTouche: touche, onRepli: p.onRepli }}
      tete={(
        <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-1 px-1 pt-[max(0.25rem,env(safe-area-inset-top))] sm:gap-3 sm:px-3">
          <button type="button" onClick={p.onLeave} aria-label={t.play.leave} className="pointer-events-auto grid size-12 shrink-0 place-items-center"><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d="M20 3H10A7 7 0 0 0 3 10V14A7 7 0 0 0 10 21H20" fill="none" stroke="#f7f5ef" strokeWidth="2.500" /><path d="M20 12H9M13 7.500 8.500 12 13 16.500" fill="none" stroke="#ff7a35" strokeWidth="2.500" /></svg></button>
          <div className="min-w-0 flex-1 pt-2"><h1 className="truncate text-lg sm:text-2xl">{v.modeName}</h1><p className="mt-0.5 text-sm leading-tight font-bold">{t.play.round(head.round, head.rounds)}{infos.map((x) => <span key={x}>, <span className="whitespace-nowrap">{x}</span></span>)}</p></div>
          <div className="ml-auto flex shrink-0 items-start pt-1">{v.until && !p.busy ? <p className="large pr-2 pt-1 text-3xl text-craie-jaune tabular-nums"><span className="sr-only">{t.play.left}</span><Countdown until={v.until} now={v.now} onEnd={p.onEnd} /></p> : null}{p.done ? null : p.version}<span className="pointer-events-auto max-sm:hidden"><SoundSwitch /></span></div>
        </header>
      )}
      commande={(
        <>
          {p.signals}
          {v.relayed ? <p className="mb-1 font-bold text-craie-jaune">{t.play.relayed}</p> : null}
          <div className="min-h-[3.6rem] leading-snug" aria-live="polite">{choisi ? <><p className="large text-xl sm:text-2xl">{choisi.titre}</p>{choisi.sous ? <p className="truncate">{choisi.sous}</p> : null}{rappel ? <p className="text-sm">{rappel}</p> : null}{choisi.note ? <p className="text-sm text-[#ffc9a8]">{choisi.note}</p> : null}</> : <><p className="large text-xl sm:text-2xl">{mode.titre(c)}</p>{aide || head.round <= 1 ? <p>{mode.invite(c)}</p> : null}{rappel ? <p className="text-sm">{rappel}</p> : null}</>}</div>
          {p.alert}
          <div className="mt-2 flex gap-2">{rangs.map((r) => <div key={r.key} role="group" aria-label={r.titre} className="rang min-w-0" style={{ flexGrow: r.liste.length || 1 }}><p className="mb-1 pl-1 text-xs font-bold" aria-hidden>{r.titre}</p>{r.curseur ? <Curseur {...r.curseur} moins={k.less} plus={k.more} valeur={r.titre} set={prend} /> : <div className={r.gens ? "couloir gens" : "couloir"}>{r.liste.map((o, i) => <button key={o.key} type="button" aria-pressed={o.on} aria-label={o.long ?? o.label} disabled={o.off} data-feu={o.feu ? "" : undefined} onClick={() => prend(o.choix)}>{r.cage ? <Cage i={i} /> : null}{o.qui === undefined ? null : <Bust look={v.seats[o.qui]!.look} team={v.teams ? v.seats[o.qui]!.team : 1} className="w-7" />}<span>{o.label}</span>{o.petit ? <span className="petit">{o.petit}</span> : null}</button>)}</div>}</div>)}</div>
          <button type="button" data-valider className="depart mt-3 w-full !min-h-14 !text-xl" disabled={!p.complet} onClick={() => tire(p.draft)}>{mode.bouton(c)}</button>
        </>
      )}
      attente={<>{p.signals}<p className="large text-xl">{v.step === "watch" ? t.play.watch : v.step === "out" ? (p.sorti ? t.play.out : t.play.bench) : t.play.wait}</p>{v.seats.length > 1 && v.step !== "out" ? <p className="font-bold">{t.play.ready(prets, v.seats.length)}</p> : null}<ul className="mt-2 flex gap-1.5 overflow-x-auto p-1">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-11 shrink-0 text-center text-[0.68rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-45")}><Bust look={s.look} team={s.team} ring={s.ready ? COLORS.citron : COLORS.cendre} />{s.me ? t.play.you : s.short}</li>)}</ul></>}
      chargement={(part) => <><p className="w-full text-[clamp(1.9rem,8.5vw,4rem)]"><Mots colors={LIME} className="justify-center">{v.modeName}</Mots></p>
        <ul className="flex flex-wrap justify-center gap-3">{[...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 8).map((s) => <li key={s.i} className="w-14 text-center text-xs font-bold sm:w-20"><Bust look={s.look} team={s.team} ring={s.me ? COLORS.citron : undefined} />{s.me ? t.play.you : s.short}</li>)}</ul>
        <div className="w-full max-w-sm"><Bande part={part} label={k.load} role="progressbar" couleur="var(--v-accent)" /><p className="mt-2 text-center font-bold">{k.load}</p></div></>}
    />
  );
}
