"use client";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ComptoirMode, SceneModel, Son } from "@p2/game/src/grand-comptoir/planche";
import type { DitComptoir } from "@p2/game/src/comptoir-3d/types";
import type { Options3D, Volume } from "@p2/game/src/trois-d/types";
import { Countdown } from "@/components/arena/countdown";
import { useLocale } from "@/i18n/client";
import type { ComptoirTexte } from "@/i18n/comptoir";
import { useGV, type VolumeTexte } from "@/i18n/comptoir-volume";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { shortSubject } from "@/lib/matieres-courtes";
import { EcranVolume, auClavier } from "../../volume/ecran";
import { aVise, saitViser, type ImageVoulue } from "../../volume/image";
import { Sons } from "../ambiance";
import { Effigie, Titre } from "../art";
import { complet, type Choix } from "../choix";
import type { Partie } from "../partie";
import { chacun, etat } from "../recit";
import { MODES, type Cran as UnCran, type Ecrit } from "./modes";
import "./theme.css";

const ouvre = async (el: HTMLElement, m: SceneModel, o: Options3D): Promise<Volume<SceneModel>> => (await import("@p2/game/src/comptoir-3d")).monteComptoir3D(el, m, o as never);
export type Props = { p: Partie; image: ImageVoulue; quitte: () => void; repli: () => void; /** La question et sa correction. */ feuille: ReactNode; avis: ReactNode; signes: ReactNode; fin: ReactNode; /** Le bouton vers la version Classique. */ version?: ReactNode };

/** Un mode du Grand Comptoir en volume : la halle prend tout l'écran, et ce qu'on décide est imprimé sur un bordereau. */
export function EcranComptoir({ p, image, quitte, repli, feuille, avis, signes, fin, version }: Props) {
  const { v, g, tete } = p, j = g.jeu, t = useGV(), lang = useLocale(), mode = MODES[v.mode as ComptoirMode]!, [aide, setAide] = useState(false), [ouverte, setOuverte] = useState(false), [souris, setSouris] = useState(false);
  useEffect(() => { setAide(!saitViser()); setSouris(window.matchMedia("(hover: hover) and (pointer: fine)").matches); }, []);
  const sujet = useCallback((c: string) => shortSubject(c, v.subjects[c] ?? c, lang), [v.subjects, lang]);
  const e = useMemo((): Ecrit => ({ v, c: p.choix, g, t, souris, sujet, lecon: (x) => [v.subjects[x.subject] ?? x.subject, x.topic].filter(Boolean).join(", "), set: p.choisis }), [v, p.choix, p.choisis, g, t, souris, sujet]);
  const points = mode.points(e), titre = mode.titre(e), ordres = mode.ordres?.(e) ?? [], pas = mode.pas?.(e) ?? null, cours = mode.cours?.({ ...e, v: tete }), liste = !p.close && (v.seats.length > 1 || !!cours), pareil = (x: Choix, y: Choix) => !!x && !!y && JSON.stringify(x) === JSON.stringify(y), trouve = points.findIndex((q) => q.ouvert && pareil(q.choix, p.choix)), vise = trouve < 0 || mode.touche?.(trouve, e) !== undefined ? null : trouve;
  const peut = v.step === "choose" && !p.recit && !p.garde && !p.envoi, part = (c: Choix) => { if (peut && complet(v, c)) { p.son("tampon"); p.pars(c); } }, ma = p.lignes[0], prets = v.seats.filter((s) => s.ready).length;
  const touche = (i: number) => { if (!peut) return; const c = mode.touche?.(i, e); if (c !== undefined) { p.choisis(c); return; } if (vise === i) part(points[i]!.choix); else p.choisis(points[i]!.choix); };
  const joue = (i: number, de: number | null) => { if (!peut) return; const x = mode.joue ? mode.joue(i, de, e) : { choix: points[i]!.choix, part: true }; if (!x) return; aVise(); if (x.part) part(x.choix); else p.choisis(x.choix); };
  const dire = (a: { sorte: string; n?: number; qui?: number }) => { const sorte = a.sorte as DitComptoir; return mode.dire?.({ ...a, sorte }, e) ?? (sorte === "rate" ? t.rate : sorte === "tenu" ? g.retenue : sorte === "gain" ? `+${a.n ?? 0}` : ""); };
  return (
    <EcranVolume theme={`comptoir-volume ${v.mode}`} ref={p.scene as never} peut={peut} raconte={p.recit} suspens={p.envoi && v.step === "choose"} finie={p.close} recit={p.lignes.join(" ")} question={p.aRepondre ? feuille : null} fin={fin} decompte={p.ouverture ? g.compte : null} onCompte={p.ouvert} onMot={(_, dernier) => p.son(dernier ? "cloche" : "compte")}
      onTouche={(x, can) => { if (!can) return; const i = auClavier(x, points, vise); if (i !== null && mode.touche?.(i, e) === undefined) p.choisis(points[i]!.choix); }}
      salle={{ monte: ouvre, model: p.model, hold: p.garde, niveau: image === "auto" ? undefined : image, points, vise, geste: typeof mode.geste === "function" ? mode.geste(e) : mode.geste, dire, sound: (n) => p.son(n as Son), onVise: (i) => { if (i !== vise && mode.touche?.(i, e) === undefined) p.choisis(points[i]!.choix); }, onJoue: joue, onTouche: touche, onRepli: repli }}
      tete={(
        <header className="tete">
          <button type="button" onClick={quitte} aria-label={j.quitter} className="carre"><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.400" aria-hidden><path d="M5 5 19 19M19 5 5 19" /></svg></button>
          <div className="plaque relative"><h1 className="truncate">{v.modeName}</h1><p>{j.manche(tete.round, tete.rounds)}{etat(tete, g).map((x) => <span key={x}>, {x}</span>)}</p>{liste ? <><svg viewBox="0 0 24 24" className="fleche" fill="none" stroke="currentColor" strokeWidth="2.800" aria-hidden><path d={ouverte ? "M5 15 12 8 19 15" : "M5 9 12 16 19 9"} /></svg><button type="button" className="absolute inset-0" aria-label={t.joueurs} aria-expanded={ouverte} onClick={() => setOuverte(!ouverte)} /></> : null}</div>
          {v.until && !p.recit ? <p className="carre montre"><span className="sr-only">{j.temps}</span><span className="chiffre"><Countdown until={v.until} now={v.now} onEnd={() => setTimeout(() => void p.relis(true), 4300)} /></span></p> : null}
          {p.close ? null : <span className="ml-auto flex">{version}</span>}
          <span className="carre sons"><Sons /></span>
          {liste && ouverte ? <Registre v={tete} g={g} t={t} cours={cours} ferme={() => setOuverte(false)} /> : null}
          {ma && p.raconte && peut && !ouverte ? <p key={tete.turn} className="echo arrive" aria-live="polite">{ma}</p> : null}
        </header>
      )}
      commande={(
        <div className="bordereau">
          {signes}
          {v.relayed ? <p className="invite">{j.repris}</p> : null}
          <div className="titre"><div aria-live="polite" className="min-w-0 flex-1"><h2>{titre.fort}</h2>{titre.note ? <p>{titre.note}</p> : null}</div>{cours?.at !== undefined && cours.l[cours.at] ? <Courbe h={cours.l[cours.at]!.h} /> : null}</div>
          {mode.invite?.(e) && (aide || tete.round <= 2) ? <p className="invite">{mode.invite(e)}</p> : null}
          {mode.plus?.(e)}
          {avis}
          <div className="actes">{ordres.map((o) => o.signe ? <button key={o.cle} type="button" className="cran" aria-label={o.titre} title={o.titre} disabled={o.off} onClick={() => p.choisis(o.choix)}><svg viewBox="0 0 24 24" className="mx-auto size-6" fill="none" stroke="currentColor" strokeWidth="2.400" aria-hidden><path d={o.signe} /></svg></button> : <button key={o.cle} type="button" className={cn("tampon creux", o.note && "long")} aria-pressed={o.on} disabled={o.off} onClick={() => p.choisis(o.on ? o.sinon ?? null : o.choix)}><span className="block"><span className="block">{o.titre}</span>{o.note ? <span className="block text-xs font-normal">{o.note}</span> : null}</span></button>)}{pas ? <Cran {...pas.moins} signe="−" set={p.choisis} /> : null}<button type="button" data-valider className="tampon rouge flex-1" disabled={!p.pret} onClick={() => part(p.choix)}><span className="block"><span className="block">{mode.bouton(e)}</span>{pas?.sous ? <span className="block text-xs font-normal">{pas.sous}</span> : null}</span></button>{pas ? <Cran {...pas.plus} signe="+" set={p.choisis} /> : null}</div>
        </div>
      )}
      attente={<div className="bordereau">{signes}<h2>{v.step === "watch" ? j.regarde : v.step === "out" ? j.sorti : j.attends}</h2>{v.seats.length > 1 ? <p>{j.prets(prets, v.seats.length)}</p> : null}<ul className="mt-2 flex gap-2 overflow-x-auto">{v.seats.slice(0, 24).map((s) => <li key={s.i} className={cn("w-12 shrink-0 text-center text-[0.7rem] leading-tight font-bold transition-opacity", s.ready ? "" : "opacity-40")}><Effigie look={s.look} moi={s.me} /><span className="block truncate">{s.me ? g.salle.toi : s.short}</span></li>)}</ul></div>}
      chargement={(k) => <><div className="w-full max-w-3xl text-[clamp(2rem,10vw,4.4rem)]"><Titre className="justify-center">{v.modeName}</Titre></div>
        <ul className="flex flex-wrap justify-center gap-2">{[...v.seats].sort((x, y) => Number(y.me) - Number(x.me)).slice(0, 6).map((s) => <li key={s.i} className="w-16 text-center text-xs leading-tight font-bold sm:w-20"><Effigie look={s.look} moi={s.me} /><span className="mt-1 block truncate">{s.me ? g.salle.toi : s.short}</span></li>)}</ul>
        <div className="w-full max-w-sm"><div className="h-4 border-[1.500px] border-[var(--encre)] bg-white p-[2px]" role="progressbar" aria-label={t.charge} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(k * 100)}><span className="block h-full bg-[var(--vermillon)] transition-[width]" style={{ width: `${k * 100}%` }} /></div><p className="mt-2 text-center font-bold">{t.charge}</p></div></>}
    />
  );
}
/** Le registre, sous la plaque : ce que chacun a, et les prix passés. Tout ce que la version classique garde sous les yeux. */
function Registre({ v, g, t, cours, ferme }: { v: MatchView; g: ComptoirTexte; t: VolumeTexte; cours?: { l: { nom: string; h: readonly number[] }[] }; ferme: () => void }) {
  return (
    <section className="registre" aria-label={t.chacun} onKeyDown={(e) => { if (e.key === "Escape") ferme(); }}>
      <ul>{[...v.seats].sort((a, b) => Number(b.me) - Number(a.me)).map((s) => <li key={s.i}><Effigie look={s.look} moi={s.me} /><b className="truncate">{s.me ? g.salle.toi : s.short}</b><span>{chacun(v, s.i, g)}</span></li>)}</ul>
      {cours ? <><p>{t.courbe}</p><ul>{cours.l.map((x, i) => <li key={i}><Courbe h={x.h} /><b className="truncate">{x.nom}</b><span className="chiffre">{x.h.at(-1)}</span></li>)}</ul></> : null}
    </section>
  );
}
/** Les dix derniers prix, du plus ancien au plus récent. */
function Courbe({ h, className }: { h: readonly number[]; className?: string }) {
  const l = h.slice(-10), bas = Math.min(...l), pas = Math.max(6, Math.max(...l) - bas), x = (i: number) => (l.length < 2 ? 32 : 4 + (i * 56) / (l.length - 1)), y = (n: number) => 27 - ((n - bas) * 22) / pas;
  return <svg viewBox="0 0 64 32" className={cn("courbe", className)} role="img" aria-label={l.join(", ")}><path d={l.map((n, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join("")} fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinejoin="round" /><circle cx={x(l.length - 1)} cy={y(l.at(-1) ?? 0)} r="3.500" fill="var(--vermillon)" /></svg>;
}
const Cran = ({ nom, choix, signe, set }: UnCran & { signe: string; set: (c: Choix) => void }) => <button type="button" className="cran" aria-label={nom} disabled={!choix} onClick={() => set(choix)}>{signe}</button>;
