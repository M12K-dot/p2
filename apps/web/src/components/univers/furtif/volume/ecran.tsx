"use client";
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import type { CibleView } from "@p2/pedagogy/client";
import type { SceneModel } from "@p2/game/src/furtive/types";
import { DUMMY_NAMES } from "@p2/game/src/furtive/dummies";
import type { Annonce, Phase } from "@p2/game/src/furtive-3d/types-page";
import { Countdown } from "@/components/arena/countdown";
import { useLocale } from "@/i18n/client";
import { useU } from "@/i18n/univers-client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { MatchView } from "@/server/univers/service";
import { SoundSwitch, useAmbiance } from "../ambiance";
import { Agent, Lettres } from "../art";
import type { Draft } from "../choix";
import type { StageRef } from "../stage";
import { aVise, saitViser, type ImageVoulue } from "./image";
import { Salle, type PointVu, type SalleRef } from "./salle";
import "./volume.css";

type Props = {
  v: MatchView; /** La partie telle qu'elle était avant la manche racontée. */ head: MatchView; model: SceneModel; hold: boolean; busy: boolean; pending: boolean; counting: boolean; asking: boolean; done: boolean; draft: Draft; image: ImageVoulue; report: string[];
  set: (d: Draft) => void; fire: (d: Draft) => void; onCounted: () => void; onLeave: () => void; onRepli: () => void; onEnd: () => void;
  /** La question et sa correction. */ sheet: ReactNode; sheetRef: Ref<HTMLDivElement>; alert: ReactNode; signals: ReactNode; finish: ReactNode; ref?: Ref<StageRef>;
};
const LARGE = "(min-width: 900px) and (min-aspect-ratio: 1/1)";

/** La Cible en volume : la salle prend tout l'écran, on vise du doigt, et la question monte dans l'action. */
export function EcranVolume(p: Props) {
  const { v, head } = p, t = useU().f, k = t.volume, a = useAmbiance(), lang = useLocale(), w = v.world as CibleView, h = head.world as CibleView;
  const salle = useRef<SalleRef>(null), [pret, setPret] = useState(false), [part, setPart] = useState(0), [mot, setMot] = useState<number | null>(null), [large, setLarge] = useState(false), [part2, setPart2] = useState(0), [perte, setPerte] = useState(0), [aide, setAide] = useState(false), [souris, setSouris] = useState(false);
  useImperativeHandle(p.ref, () => ({ play: async (e, n) => { await salle.current?.play(e, n); } }), []);
  useEffect(() => { const q = window.matchMedia(LARGE), s = () => setLarge(q.matches); s(); q.addEventListener("change", s); setAide(!saitViser()); setSouris(window.matchMedia("(hover: hover) and (pointer: fine)").matches); return () => q.removeEventListener("change", s); }, []);
  // la caméra sait quelle part de l'écran la question couvre, même quand elle grandit avec la correction
  const fiche = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = fiche.current; if (!p.asking || !f) { setPart2(0); return; } const o = new ResizeObserver(() => setPart2(Math.min(0.8, f.offsetHeight / window.innerHeight))); o.observe(f); return () => o.disconnect(); }, [p.asking]);
  // pendant le récit, la vie baisse à chaque coup qui porte, pas après
  useEffect(() => { if (!p.hold) setPerte(0); }, [p.hold]);

  // l'entrée dans la salle porte le décompte : Prêts, 3, 2, 1
  const entre = useRef(false);
  useEffect(() => {
    if (!pret || !p.counting || entre.current) return; entre.current = true; let vivant = true; const n = t.count.length, file = Array.from({ length: n }, (_, i) => setTimeout(() => { if (!vivant) return; setMot(i); a.play(i === n - 1 ? "cloche" : "compte"); }, i === 0 ? 350 : 900 + i * 620));
    const fin = setTimeout(() => { if (vivant) { setMot(null); p.onCounted(); } }, 900 + n * 620); void salle.current?.entree();
    return () => { vivant = false; entre.current = false; file.forEach(clearTimeout); clearTimeout(fin); };
  }, [pret, p.counting]); // eslint-disable-line react-hooks/exhaustive-deps

  const can = v.step === "choose" && !p.busy && !p.hold && !p.pending && !p.counting && pret && !p.asking, phase: Phase = p.done ? "fin" : p.counting ? "entree" : p.busy ? "recit" : p.asking || (p.pending && v.step === "choose" && typeof p.draft?.at === "number") ? "question" : v.step === "choose" ? "choix" : "attente";
  const vise = typeof p.draft?.at === "number" ? p.draft.at : null, abri = !!p.draft?.cover, moi = v.me === null ? null : w.agents[v.me]!, at = vise === null ? null : w.points[vise], sujet = useCallback((c: string) => shortSubject(c, v.subjects[c] ?? c, lang), [v.subjects, lang]);
  const points = useMemo(() => w.points.map((q, i): PointVu => { const amis = v.picks.filter((c) => (c.choice as { at?: number } | null)?.at === i).length, nom = q.locked ? k.shut : sujet(q.subject); return { nom, long: k.point(t.act.parts[q.part]!, `${v.subjects[q.subject] ?? q.subject}, ${q.topic}`, q.hp, q.max) + (amis ? k.allies(amis) : "") + (q.locked ? `. ${t.act.locked}` : ""), vie: q.hp / q.max, garde: q.guarded, ouvert: !q.broken && !q.locked, amis }; }), [w, v.picks, v.me, v.subjects, sujet, k, t]);
  const tire = (d: Draft) => { if (!can || !d) return; a.play(d.cover ? "papier" : "elastique"); p.fire(d); };
  const prend = (i: number) => { if (!can) return; if (vise === i) tire({ at: i }); else { a.play("verrou"); p.set({ at: i }); } };
  const dire = (x: Annonce) => { if (x.sorte === "degats" || x.sorte === "mien") setPerte((n) => n + (x.n ?? 0)); return (x.sorte === "degats" || x.sorte === "mien" ? `−${x.n ?? 0}` : x.sorte === "groupe" ? k.group(x.n ?? 2) : x.sorte === "rate" ? t.play.ko : x.sorte === "tenu" ? t.ev.retenue : x.sorte === "abri" ? k.back : ""); };
  const touche = (e: React.KeyboardEvent) => {
    if (!can || e.altKey || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input,textarea,select,dialog")) return;
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0, l = points.flatMap((q, i) => (q.ouvert ? [i] : []));
    if (dir && l.length) { e.preventDefault(); const i = l[(Math.max(vise === null ? (dir > 0 ? -1 : l.length) : l.indexOf(vise), -1) + dir + l.length) % l.length]!; a.play("verrou"); p.set({ at: i }); document.querySelector<HTMLElement>(`[data-point="${i}"]`)?.focus(); }
  };
  const pv = Math.max(0, h.hp - perte), vie = (pv / h.max) * 100, prets = v.seats.filter((s) => s.ready).length, bas = p.asking && !large ? part2 || 0.6 : 0, droite = p.asking && large ? 0.38 : 0;

  return (
    <main className="volume furtif-volume" onKeyDown={touche}>
      <Salle ref={salle} model={p.model} hold={p.hold} phase={phase} bas={bas} droite={droite} niveau={p.image === "auto" || p.image === "dessin" ? undefined : p.image} points={points} vise={vise} can={can} dire={dire} sound={a.play} onVise={(i) => { if (i !== vise) p.set({ at: i }); }} onTire={(i) => { aVise(); tire({ at: i }); }} onTouche={prend} onPret={() => setPret(true)} onProgres={setPart} onRepli={p.onRepli}>
        <div className="ombre-h" aria-hidden /><div className="ombre-b" aria-hidden style={{ opacity: p.asking || p.done ? 0 : 1 }} />
      </Salle>

      {p.done ? null : (
        <header className="nuit pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start gap-1 px-1 pt-[max(0.25rem,env(safe-area-inset-top))] sm:gap-3 sm:px-3">
          <button type="button" onClick={p.onLeave} aria-label={t.play.leave} className="pointer-events-auto grid size-12 shrink-0 place-items-center"><svg viewBox="0 0 24 24" className="size-7" aria-hidden><path d="M4 3H15V21H4Z" fill="#e4361f" /><path d="M7 6 13 4.500V21L7 19Z" fill="#fff8e8" /><path d="M16 11H23V13H16Z" fill="#ffc61a" /><path d="M16 8V16L12 12Z" fill="#ffc61a" /></svg></button>
          <div className="min-w-0 max-w-xl flex-1 pt-1.5">
            <div className="flex items-baseline justify-between gap-3"><h1 className="truncate text-xl sm:text-2xl">{DUMMY_NAMES[lang][h.kind]}</h1><span className="shrink-0 text-sm font-bold tabular-nums">{pv}/{h.max}</span></div>
            <div className="vie mt-1" role="img" aria-label={k.life(pv, h.max)}><span className="fuit" style={{ width: `calc(${vie}% - 6px)` }} /><span className="reste" style={{ width: `calc(${vie}% - 6px)` }} /></div>
            <p className="mt-1 flex gap-3 text-sm leading-tight font-bold"><span>{t.play.round(head.round, head.rounds)}</span>{v.me === null ? null : <span className="flex items-center gap-1" aria-label={k.covers(h.agents[v.me]!.cover)}>{Array.from({ length: Math.min(5, h.agents[v.me]!.cover) }, (_, i) => <svg key={i} viewBox="0 0 20 20" className="size-4" aria-hidden><path d="M2 3 18 2V11L10 19 3 11Z" fill="#8fd6c4" /></svg>)}</span>}</p>
          </div>
          <div className="ml-auto shrink-0 pt-1 text-right">{v.until && !p.busy ? <p className="affiche px-2 text-4xl text-craie-jaune"><span className="sr-only">{t.play.left}</span><Countdown until={v.until} now={v.now} onEnd={p.onEnd} /></p> : null}<span className="pointer-events-auto max-sm:hidden"><SoundSwitch dark /></span></div>
        </header>
      )}

      {can ? (
        <section className="nuit absolute inset-x-0 bottom-0 z-20 mx-auto max-w-2xl px-3 pb-[max(0.8rem,env(safe-area-inset-bottom))]">
          {p.signals}
          {v.relayed ? <p className="mb-1 font-bold text-craie-jaune">{t.play.relayed}</p> : null}
          <div className="min-h-[4.4rem] leading-snug" aria-live="polite">{at ? <><p className="affiche text-[1.7rem]">{t.act.aim} {t.act.parts[at.part]}</p><p className="truncate">{v.subjects[at.subject] ?? at.subject}, {at.topic}</p><p className="text-sm text-[#ffe59a]">{at.guarded ? t.act.guarded : t.act.powers[at.part]}</p></> : abri ? <><p className="affiche text-[1.7rem]">{t.act.cover}</p><p>{t.act.coverHint}</p></> : <><p className="affiche text-[1.7rem]">{t.play.choose}</p>{aide || h.round <= 1 ? <p>{souris ? k.mouse : k.drag}</p> : null}</>}</div>
          {p.alert}
          <div className="mt-2 flex items-stretch gap-3">
            <button type="button" className="ticket garde-abri shrink-0" aria-pressed={abri} disabled={!moi || moi.full} onClick={() => { a.play("papier"); p.set(abri ? null : { cover: true }); }}><span>{k.cover}</span>{moi?.full ? <span className="text-xs font-bold opacity-80">{t.act.full}</span> : null}</button>
            <button type="button" data-valider className="ticket feu flex-1" disabled={!p.draft} onClick={() => tire(p.draft)}>{abri ? k.confirm : k.fire}</button>
          </div>
        </section>
      ) : null}
      {!can && !p.asking && !p.busy && !p.done && !p.counting && pret && v.step !== "choose" ? (
        <section className="nuit absolute inset-x-0 bottom-0 z-20 mx-auto max-w-2xl px-3 pb-[max(1rem,env(safe-area-inset-bottom))]" aria-live="polite">{p.signals}<p className="affiche text-2xl">{v.step === "watch" ? t.play.watch : v.step === "out" ? t.play.out : t.play.wait}</p>{v.seats.length > 1 ? <p className="font-bold">{t.play.ready(prets, v.seats.length)}</p> : null}<ul className="mt-1 flex gap-1 overflow-x-auto">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-11 shrink-0 text-center text-[0.68rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Agent look={s.look} team={v.teams ? s.team : undefined} />{s.me ? t.play.you : s.short}</li>)}</ul></section>
      ) : null}
      {/* le récit est écrit pour qui n'a pas l'image */}
      <p className="sr-only" aria-live="polite">{p.busy ? p.report.join(" ") : ""}</p>

      {p.asking ? (
        <div ref={(x) => { fiche.current = x; const q = p.sheetRef; if (typeof q === "function") q(x); else if (q) q.current = x; }} className="fiche px-4 pt-5 sm:px-6">
          {p.sheet}
        </div>
      ) : null}
      {mot === null ? null : <p className="compte" aria-live="assertive"><span key={mot}>{t.count[mot]}</span></p>}
      {p.done ? <div className="fin">{p.finish}</div> : null}
      <div className="attente" data-fini={pret ? "" : undefined} aria-hidden={pret}>
        <p className="text-[clamp(2.6rem,13vw,5.5rem)]"><Lettres>{v.modeName}</Lettres></p>
        <ul className="flex flex-wrap justify-center gap-2">{[...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6).map((s) => <li key={s.i} className="w-16 text-center text-xs font-bold sm:w-20"><Agent look={s.look} />{s.me ? t.play.you : s.short}</li>)}</ul>
        <div className="w-full max-w-sm"><div className="vie" role="progressbar" aria-label={k.load} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><span style={{ width: `calc(${part * 100}% - 6px)`, background: "#ffc61a" }} /></div><p className="mt-2 font-bold">{k.load}</p></div>
      </div>
    </main>
  );
}
