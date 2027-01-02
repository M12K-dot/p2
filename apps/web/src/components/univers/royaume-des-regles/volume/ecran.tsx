"use client";
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { royaume } from "@p2/pedagogy/client";
import type { DitRoyaume } from "@p2/game/src/royaume-3d/types";
import type { RegleEvent, RegleModel, RegleSound } from "@p2/game/src/royaume-des-regles/types";
import type { Options3D, Volume } from "@p2/game/src/trois-d/types";
import { Countdown } from "@/components/arena/countdown";
import { cn } from "@/lib/cn";
import { useLocale } from "@/i18n/client";
import { useU } from "@/i18n/univers-client";
import { shortSubject } from "@/lib/matieres-courtes";
import { Bande, EcranVolume, auClavier, type EcranRef } from "../../volume/ecran";
import { aVise, saitViser, type ImageVoulue } from "../../volume/image";
import { SoundSwitch } from "../ambiance";
import { Pion } from "../art";
import { Carnet } from "../carnet";
import { complete, type Draft } from "../choix";
import type { Partie } from "../partie";
import { hud, nomDuJeu } from "../recit";
import { TOURNOI, ici } from "./tournoi";
import { MODES, type Ecrit } from "./modes";
import "./theme.css";

type Props = { g: Partie; image: ImageVoulue; onLeave: () => void; onRepli: () => void; /** Le bouton vers la version Classique. */ version?: ReactNode; /** La question et sa correction. */ sheet: ReactNode | null; alert: ReactNode; signals: ReactNode; finish: ReactNode };
const monte = (el: HTMLElement, m: RegleModel, o: Options3D): Promise<Volume<RegleModel>> => import("@p2/game/src/royaume-3d").then((x) => x.monteRoyaume(el, m, o as never));
const cle = (x: NonNullable<Draft>) => JSON.stringify(Object.entries(x).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1))), pareil = (x: Draft, y: Draft) => !!x && !!y && cle(x) === cle(y);
/** Plusieurs manches arrivent d'un coup quand les autres finissent sans nous : notre coup, puis la dernière. */
const resume = (l: RegleEvent[][], me: number | null): RegleEvent[] => { const bout = l.findIndex((e) => e.some((x) => x.k === "epreuve-finie")); if (bout >= 0 && bout < l.length - 1) return [...resume(l.slice(0, bout + 1), me), ...resume(l.slice(bout + 1), me)]; const fin = l.at(-1) ?? [], mien = l.findLast((e) => e.some((x) => x.s === me)); return !mien || mien === fin ? fin : [...mien.filter((x) => x.s === me), ...fin]; };

/** Un jeu du Royaume des Règles en volume : la salle prend tout l'écran, on joue du doigt, et la question monte dans l'action. */
export function EcranRoyaume(p: Props) {
  const { g, image } = p, { v, head, r, a, draft } = g, k = r.volume, t = r.play, f = useU().f, lang = useLocale(), mode = MODES[v.mode]!, [aide, setAide] = useState(false), [souris, setSouris] = useState(false), [ouvert, setOuvert] = useState(false), [perte, setPerte] = useState(0), ecran = useRef<EcranRef>(null), carnet = useRef<HTMLDialogElement>(null), entete = useRef<HTMLElement>(null), [haut, setHaut] = useState(0);
  useEffect(() => { setAide(!saitViser()); setSouris(window.matchMedia("(hover: hover) and (pointer: fine)").matches); }, []);
  // ce qui est écrit sous le titre commence là où l'en-tête finit, même sur deux lignes
  useEffect(() => { const e = entete.current; if (!e) return; const o = new ResizeObserver(() => setHaut(e.offsetHeight)); o.observe(e); return () => o.disconnect(); }, [g.done]);
  // pendant le récit, une jauge baisse à chaque coup qui porte
  useEffect(() => { if (!g.hold) setPerte(0); }, [g.hold]);
  useEffect(() => { if (ouvert) carnet.current?.showModal(); }, [ouvert]);
  useImperativeHandle(g.stage, () => ({ play: async (l, next) => { carnet.current?.close(); await ecran.current?.play(resume(l, next.me), next); } }), []);
  const sujet = useCallback((c: string) => shortSubject(c, v.subjects[c] ?? c, lang), [v.subjects, lang]);
  const c = useMemo((): Ecrit => ({ v, head, d: draft, r, f, sujet, souris, lecon: (x) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", "), nom: (i) => (i === v.me ? t.you : v.seats[i]!.short) }), [v, head, draft, r, f, t, sujet, souris]), jeu = ici(c);
  const points = mode.points(c), choisi = mode.choisi(c), plein = complete(v, draft), trouve = points.findIndex((q) => pareil(q.choix, draft)), vise = trouve < 0 ? null : trouve, prets = v.seats.filter((s) => s.ready).length;
  const peut = v.step === "choose" && !g.busy && !g.hold && !g.pending, suspens = g.pending && v.step === "choose" && plein;
  const pose = typeof mode.pose === "function" ? mode.pose(c) : !!mode.pose;
  const joue = (d: Draft) => { if (!peut || !d) return; a.play("pose"); g.confirm(d); }, choisit = (i: number) => { if (points[i]!.choix) g.set(points[i]!.choix); };
  const dire = (x: { sorte: string; n?: number; qui?: number }) => { const s = x.sorte as DitRoyaume; if (x.sorte === "degats" || x.sorte === "mien") setPerte((n) => n + (x.n ?? 0)); return mode.dire?.({ ...x, sorte: s }, c) ?? (s === "rate" ? t.missed : s === "tenu" ? t.held : ""); };
  // au tournoi, le titre est celui de l'épreuve, et la ligne dit laquelle c'est
  const epreuve = v.mode === TOURNOI ? (head.world as royaume.TournoiView) : null, titre = epreuve ? nomDuJeu(r, epreuve.jeu) : v.modeName, infos = epreuve ? [r.act.game(epreuve.k + 1), ...hud(head, r).slice(1)] : hud(head, r);
  const plus = ouvert ? mode.carnet?.({ ...c, v: head }) : null, notes = <button type="button" className="r-bois r-touche ivoire" onClick={() => { a.play("carte"); setOuvert(true); }}>{k.book}</button>;
  return (
    <>
      <EcranVolume theme={`royaume-volume m-${g.hold ? jeu.head.mode : jeu.v.mode}`} ref={ecran} peut={peut} raconte={g.busy} suspens={suspens} finie={g.done} recit={g.report.join(" ")} question={p.sheet} fin={p.finish} decompte={g.counting ? r.count.slice(1) : null} onCompte={g.counted} onMot={(_, dernier) => a.play(dernier ? "porte" : "compte")}
        onTouche={(e, can) => { if (!can) return; const i = auClavier(e, points, vise); if (i !== null) choisit(i); }}
        salle={{ monte, range: true, patience: epreuve ? 24_000 : undefined, model: g.model, hold: g.hold, niveau: image === "auto" ? undefined : image, points, vise, geste: typeof mode.geste === "function" ? mode.geste(c) : mode.geste, sonGeste: mode.sonGeste, dire, sound: (n) => a.play(n as RegleSound), onVise: (i) => { if (i !== vise) choisit(i); }, onJoue: (i, de) => { const x = mode.glisse ? mode.glisse(i, de, c) : points[i]!.choix; if (!x) return; aVise(); if (complete(v, x) && !pose) { g.pose(x); joue(x); } else g.set(x); }, onTouche: (i) => { const x = points[i]!.choix; if (pareil(x, draft) && complete(v, x) && !pose) joue(x); else choisit(i); }, onRepli: p.onRepli }}
        tete={(<>
          {mode.affiche && !p.sheet && !g.busy && !g.counting && !suspens ? <div className="affiche" style={haut ? { "--tete": `${haut}px` } as CSSProperties : undefined}>{mode.affiche(c)}</div> : null}
          <header ref={entete} className="r-nuit pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-1 px-1 pt-[max(0.25rem,env(safe-area-inset-top))] sm:gap-3 sm:px-3">
            <button type="button" onClick={p.onLeave} aria-label={t.leave} className="pointer-events-auto grid size-12 shrink-0 place-items-center"><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d="M11 3 2 12l9 9v-6h11V9H11Z" fill="var(--citron)" stroke="#1f0d3d" strokeWidth="1.200" /></svg></button>
            <div className="min-w-0 max-w-xl flex-1 pt-1.5"><h1 className={cn("text-balance sm:text-2xl", titre.length > 19 ? "text-[1.05rem] leading-[1.05]" : "text-xl")}>{titre}</h1><p className="mt-0.5 flex flex-wrap gap-x-3 text-sm leading-tight font-bold"><span>{t.round(jeu.head.round, jeu.head.rounds)}</span>{infos.map((x) => <span key={x} className="text-[var(--citron)]">{x}</span>)}</p>{mode.tete?.(c, perte)}</div>
            <div className="ml-auto shrink-0 pt-1 text-right">{v.until && !g.busy ? <p className="r-titre px-2 text-3xl text-[var(--citron)] tabular-nums"><span className="sr-only">{t.left}</span><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void g.poll(true), 4300)} /></p> : null}<span className="flex items-center justify-end">{g.done ? null : p.version}<span className="pointer-events-auto max-sm:hidden"><SoundSwitch /></span></span></div>
          </header>
        </>)}
        commande={(
          <div className="r-bois commande">
            {p.signals}
            {v.relayed ? <p className="mb-1 font-bold">{t.relayed}</p> : null}
            <div className={mode.planche ? "mots leading-snug" : "mots min-h-[3.9rem] leading-snug"} aria-live="polite">{(typeof mode.tout === "function" ? mode.tout(c) : mode.tout) ? null : choisi ? <><p className="r-titre text-xl">{choisi.titre}</p>{choisi.sous ? <p className="truncate text-[0.95rem]">{choisi.sous}</p> : null}</> : <p className="r-titre text-xl">{k.ask}</p>}{!plein && mode.invite?.(c) && (aide || jeu.head.round <= 1) ? <p className="text-[0.95rem] text-encre-2">{mode.invite(c)}</p> : choisi?.note ? <p className="text-[0.95rem] text-encre-2">{choisi.note}</p> : null}</div>
            {mode.planche?.(c, (d) => { a.play("carte"); g.set(d); })}
            {p.alert}
            <div className="mt-1.5 flex items-stretch gap-3">{notes}<button type="button" data-valider className="r-bois r-touche rose flex-1" disabled={!plein || g.pending} aria-busy={g.pending} onClick={() => joue(draft)}>{mode.bouton(c)}</button></div>
          </div>
        )}
        attente={<div className="r-bois commande">{p.signals}<div className="flex items-start justify-between gap-3"><div><p className="r-titre text-xl">{v.step === "watch" ? t.watch : v.step === "out" ? t.out : t.wait}</p>{v.seats.length > 1 ? <p className="font-bold">{t.ready(prets, v.seats.length)}</p> : null}</div>{notes}</div>{p.alert}<ul className="mt-1 flex gap-1 overflow-x-auto">{v.seats.map((s) => <li key={s.i} className={cn("w-11 shrink-0 text-center text-[0.68rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Pion look={s.look} team={v.teams ? s.team : undefined} /><span className="block truncate">{s.me ? t.you : s.short}</span></li>)}</ul></div>}
        chargement={(part) => <><p className="text-center text-[clamp(2.6rem,13vw,5.5rem)]"><span className="r-enseigne">{v.modeName}</span></p>
          <ul className="flex flex-wrap justify-center gap-2">{[...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6).map((s) => <li key={s.i} className="w-16 text-center text-xs font-bold sm:w-20"><Pion look={s.look} />{s.me ? t.you : s.short}</li>)}</ul>
          <p className="max-w-sm text-center text-lg leading-snug font-bold">{r.modes[v.mode]?.brief}</p><div className="w-full max-w-sm"><Bande part={part} label={k.load} role="progressbar" couleur="var(--v-accent)" /><p className="mt-2 text-center font-bold">{k.load}</p></div></>}
      />
      {ouvert ? <dialog ref={carnet} className="royaume-carnet" aria-label={k.book} onClose={() => setOuvert(false)} onClick={(e) => { if (e.target === e.currentTarget) carnet.current?.close(); }}>
        <div className="r-bois space-y-3 px-5 py-4"><div className="flex items-center justify-between gap-3"><h2 className="text-2xl">{k.book}</h2><button type="button" autoFocus className="r-bois r-touche petit" onClick={() => carnet.current?.close()}>{k.close}</button></div>
          <Carnet v={head} d={null} set={() => {}} can={false} />{plus ? <><h3 className="text-lg">{k.boards}</h3>{plus}</> : null}</div>
      </dialog> : null}
    </>
  );
}
