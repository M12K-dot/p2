"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { colonie } from "@p2/game/src/academie-des-sceaux/colonies";
import { useLocale } from "@/i18n/client";
import { useA } from "@/i18n/univers-academie-client";
import { cn } from "@/lib/cn";
import type { CampagneVue } from "@/server/univers/barrieres/vue";
import { Son, useAmbiance } from "../ambiance";
import { Art, Eleve, plein } from "../art";
import { Detail } from "../lignes";
import { Stage } from "../stage";
import { Accords } from "./accords";
import { Carte } from "./carte";
import { Epreuve } from "./epreuve";
import { useCampagne } from "./fil";
import { Attente, Ici, Resultat } from "./ici";
import { Lois } from "./lois";
import { quand, places, type Choix } from "./modele";
import { Moi } from "./moi";
import { Rangs } from "./rangs";

const LISTE = "/univers/academie-des-sceaux/barrieres";
const ONGLET = ["M50 12 84 40V86H16V40ZM40 86V60H60V86", "M14 24 38 14 62 24 86 14V76L62 86 38 76 14 86ZM38 14V76M62 24V86", "M12 50 32 30 50 44 68 30 88 50 62 76 50 66 38 76Z", "M28 12H78V74C78 84 70 88 62 88H22C30 88 34 84 34 76V22C34 14 26 12 22 18V30H34M46 32H66M46 48H66", "M18 86V52H38V86ZM40 86V20H60V86ZM62 86V38H82V86Z", "M50 12A18 18 0 1 1 49.9 12ZM16 90C16 58 84 58 84 90Z"];

/** Une campagne : la ville, sa colonie, et ce qu'on peut y faire maintenant. */
export function Jeu({ initial }: { initial: CampagneVue }) {
  const t = useA(), lang = useLocale(), l = t.loi, c = l.campagne, a = useAmbiance(), x = useCampagne(initial), { v } = x, [tab, setTab] = useState(0), [revoir, setRevoir] = useState(false), nouveau = v.moi.zone === null, panneau = useRef<HTMLDivElement>(null);
  const aller = (i: number) => { setTab(i); panneau.current?.scrollTo({ top: 0 }); }, bilan = x.bilan;
  useEffect(() => { if (bilan) { setTab(0); panneau.current?.scrollTo({ top: 0 }); window.scrollTo({ top: 0 }); } }, [bilan]);
  if (v.status === "ANNULEE") return <main className="mx-auto max-w-xl px-5 py-20"><p className="ample text-3xl">{t.play.cancelled}</p><Link href={LISTE} className="galet mt-7">{c.fin.autre}</Link></main>;
  if (v.status === "FINIE" && !x.essai && !revoir) return <Fin v={v} revoir={() => setRevoir(true)} />;
  const pick = x.pick, vers = pick?.sorte === "aller" && pick.to !== undefined ? pick.to : null, joue = v.status === "OUVERTE" && v.moi.captif === null, cout = !pick ? 0 : pick.sorte === "aller" && nouveau ? 0 : (v.couts[pick.sorte as keyof typeof v.couts] ?? 0), court = cout > v.moi.elan;
  const lancer = () => { if (!pick) return; const { sorte, on, to, handicap, matiere, mission } = pick; x.commencer({ sorte, ...(on ? { contre: on } : {}), ...(to !== undefined ? { vers: to } : {}), ...(handicap ? { handicap } : {}), ...(matiere ? { matiere } : {}), ...(mission ? { mission } : {}) }); };
  const toucher = (d: unknown) => { const w = d as { act: string; on?: number; to?: number }, l = places(v); a.play("geste"); if (w.act === "aller") { choisir(w.to!); return; } const g = w.on === undefined ? null : l[w.on]; if (g?.moi || (g && g.etat)) return; setTab(0); x.setPick({ sorte: w.act, ...(g ? { on: g.id } : {}) }); };
  const choisir = (i: number) => { setTab(1); x.setPick(i === v.moi.zone || !v.zones[i]!.passage ? ({ sorte: "voir", to: i } as Choix) : { sorte: "aller", to: i }); };
  const sel = pick?.to ?? null, zone = sel === null ? null : v.zones[sel]!, attend = v.defis.filter((d) => d.ajouer).length + v.recues.length, bouton = joue && !!pick && pick.sorte !== "voir" && (tab === 0 || tab === 1) && (tab === 1 ? vers !== null : vers === null);
  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="flex min-h-[3.75rem] items-center gap-2 px-2 sm:px-4">
        <Link href={LISTE} aria-label={c.titre} className="grid size-12 shrink-0 place-items-center rounded-full"><svg viewBox="0 0 32 32" className="size-8" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M21 5.500A12 12 0 1 0 21 26.500" stroke="#8fc0b2" /><path d="M28 16H14M19 11 14 16 19 21" stroke="#f6c9a0" /></svg></Link>
        <div className="min-w-0 flex-1 py-1.5"><h1 className="truncate text-[1.12rem] !font-medium sm:text-xl">{v.name}</h1><p className="doux mt-0.5 text-[0.82rem] leading-tight sm:text-sm">{[c.hud.jour(v.jour, v.jours), c.hud.points(v.moi.points), ...(v.moi.rang && !nouveau ? [c.hud.rang(v.moi.rang)] : [])].join(" · ")}</p></div>
        {v.status === "OUVERTE" ? <Elan n={v.moi.elan} max={v.moi.elanMax} note={v.moi.prochain ? c.hud.prochain(quand(v.moi.prochain, v.now, t, lang)) : c.hud.plein} /> : null}
        <Son className="max-sm:hidden" />
      </header>
      <div className="flex grow flex-col lg:grid lg:min-h-0 lg:grid-cols-[1.5fr_1fr] lg:pb-3">
        {nouveau ? <div className="relative isolate overflow-hidden bg-[radial-gradient(70%_60%_at_50%_45%,#17504e,#0b2a2c)] px-3 py-2 lg:grid lg:min-h-0 lg:place-items-center lg:rounded-r-[2.5rem]"><Carte v={v} sel={sel} pick={choisir} className="max-lg:max-w-[25rem] lg:w-[min(100%,calc(100dvh-6rem))]" /></div>
          : <Stage ref={x.stage} model={x.model} hold={x.busy} sound={a.play} onPick={toucher} className="h-[min(42dvh,23rem)] min-h-60 w-full shrink-0 overflow-hidden bg-[var(--nuit)] lg:h-auto lg:min-h-0 lg:rounded-r-[2.5rem]" />}
        <div ref={panneau} className="relative z-10 -mt-6 grow rounded-t-[1.75rem] bg-[linear-gradient(#12403f,#0b2a2c_16rem)] lg:mx-3 lg:mt-0 lg:min-h-0 lg:overflow-y-auto lg:rounded-[1.75rem]">
          {x.essai ? <Epreuve key={x.essai.id} x={x} /> : (
            <div className="flex min-h-full flex-col gap-4 px-4 pt-4 sm:px-6">
              {nouveau ? (zone ? null : <div><p className="ample text-2xl">{c.ici.choisir}</p><p className="doux mt-1 leading-snug">{c.ici.choisirNote}</p><ol className="mt-6 space-y-3">{c.regles.liste.slice(0, 5).map((y, i) => <li key={y} className="flex gap-3.5 leading-snug"><span className="ample w-5 shrink-0 text-xl text-[var(--citron)]">{i + 1}</span><span>{y}</span></li>)}</ol></div>) : <div role="tablist" className="sticky top-0 z-10 -mx-4 grid grid-cols-6 bg-[#12403f]/95 px-2 pt-1 pb-1 sm:-mx-6 sm:px-4">{c.onglets.map((y, i) => <button key={y} type="button" role="tab" id={`ong-${i}`} aria-controls="ong-p" aria-selected={tab === i} onClick={() => { a.play("geste"); if (i !== tab && pick && (pick.sorte === "aller" || pick.sorte === "voir") !== (i === 1)) x.setPick(null); aller(i); }} className={cn("relative flex min-h-[3.4rem] flex-col items-center justify-center gap-0.5 rounded-2xl text-[0.72rem] font-semibold sm:text-sm", tab === i ? "bg-[var(--porcelaine)] text-[#10231c]" : "")}><svg viewBox="0 0 100 100" className="size-6" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ONGLET[i]} /></svg>{y}{(i === 0 && v.defis.some((d) => d.ajouer)) || (i === 2 && v.recues.length) ? <span className="absolute top-1 right-[18%] size-2.5 rounded-full bg-[var(--corail)]"><span className="sr-only">{c.liste.attend(attend)}</span></span> : null}</button>)}</div>}
              <div role={nouveau ? undefined : "tabpanel"} id="ong-p" aria-labelledby={nouveau ? undefined : `ong-${tab}`} className="flex flex-col gap-4 pb-4">
                {tab === 0 && !nouveau ? <>{bilan ? <Resultat x={x} b={bilan} /> : null}<Attente x={x} versAccords={() => aller(2)} />{joue ? <Ici x={x} /> : null}</> : null}
                {nouveau || tab === 1 ? <>{nouveau ? null : <Carte v={v} sel={sel} pick={choisir} />}{zone ? <Colonie v={v} i={sel!} /> : null}</> : null}
                {tab === 2 && !nouveau ? <Accords x={x} /> : null}{tab === 3 && !nouveau ? <Lois x={x} /> : null}{tab === 4 && !nouveau ? <Rangs v={v} /> : null}{tab === 5 && !nouveau ? <Moi x={x} /> : null}
                {x.notice ? <p role="alert" className="rounded-2xl bg-[#fbd9cb] px-4 py-3 font-semibold text-[#6d2410]">{x.notice}</p> : null}
              </div>
              {bouton ? <div className="sticky bottom-0 z-10 -mx-4 mt-auto bg-[linear-gradient(transparent,#0b2a2c_1.2rem)] px-4 pt-5 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">{court ? <p className="mb-2 rounded-2xl bg-[rgb(246_201_160/0.16)] px-4 py-2.5 text-sm leading-snug text-[var(--aube)]">{c.ici.manque}</p> : null}<button type="button" data-valider className="galet w-full !min-h-14 !text-xl" disabled={x.pending || court} aria-busy={x.pending} onClick={lancer}>{nouveau ? c.ici.entrer : vers !== null ? c.ici.aller : c.ici.commencer}<span className="text-sm font-semibold opacity-75">{c.ici.cout(cout)}</span></button></div> : null}
            </div>
          )}
        </div>
      </div>
      {x.lost ? <p role="status" className="fixed inset-x-4 top-[4.2rem] z-40 mx-auto max-w-md rounded-full bg-[var(--corail)] px-5 py-2.5 text-center font-semibold text-[#2b0f06]">{t.play.lost}</p> : null}
    </main>
  );
}
/** L'élan : un anneau qui se remplit, et le nombre dedans. */
function Elan({ n, max, note }: { n: number; max: number; note: string }) {
  const c = useA().loi.campagne, r = 20, p = 2 * Math.PI * r;
  return <p className="flex shrink-0 items-center gap-2" title={note}><span className="sr-only">{c.hud.elanDe(n, max)}. {note}</span><span aria-hidden className="relative grid size-12 place-items-center"><svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="4" strokeLinecap="round"><circle cx="24" cy="24" r={r} stroke="rgb(143 192 178 / 0.3)" />{n ? <circle cx="24" cy="24" r={r} stroke="var(--citron)" strokeDasharray={`${(Math.min(n, max) / max) * p} ${p}`} /> : null}</svg><span className="text-lg font-semibold tabular-nums">{n}</span></span><span aria-hidden className="text-xs leading-tight"><b className="block text-sm">{c.hud.elan}</b><span className="doux block max-w-24 max-sm:hidden">{note}</span></span></p>;
}
/** Ce qu'on sait d'une colonie choisie sur la carte. */
function Colonie({ v, i }: { v: CampagneVue; i: number }) {
  const t = useA(), l = t.loi, c = l.campagne, z = v.zones[i]!, n = l.colonies[z.code]!, ici = v.moi.zone === i, tenue = z.tenue ? (z.tenue.joueur ? l.ui.held(v.gens.find((g) => g.id === z.tenue!.joueur)?.nom ?? "") : l.ui.held(c.accords.nom(v.alliances.find((a) => a.id === z.tenue!.alliance)?.graine ?? 0))) : c.carte.libre;
  return <div className="rounded-3xl bg-[rgb(6_26_29/0.5)] px-5 py-4"><Detail title={n[1]} sub={ici ? c.ici.tu : z.fermee ? c.carte.fermee : z.seuil > v.moi.points ? c.carte.seuil(z.seuil) : z.passage ? (v.moi.zone === null ? undefined : c.carte.rue) : c.carte.loin}>{n[2]}</Detail><p className="mt-2 text-sm leading-relaxed">{[l.ui.level[z.difficulte], c.ici.peuple(z.monde), tenue, ...(z.relique ? [c.carte.eclat] : []), ...(z.missions ? [c.carte.mission(z.missions)] : []), ...(z.treve ? [c.carte.treve] : [])].join(" · ")}</p>{z.meilleure ? <p className="doux text-sm">{c.carte.marque(z.marque, z.meilleure)}</p> : null}{z.matieres.length ? <p className="doux text-sm">{z.matieres.map((k) => v.subjects[k] ?? k).join(", ")}</p> : null}</div>;
}
/** La fin de la campagne : la ville rouverte, et ce que chacun en garde. */
function Fin({ v, revoir }: { v: CampagneVue; revoir: () => void }) {
  const t = useA(), l = t.loi, c = l.campagne, f = c.fin, me = v.gens.find((g) => g.moi)!, joue = v.moi.stats.actions > 0, code = v.zones[v.moi.zone ?? 0]!.code;
  return (
    <main className="pb-12">
      <div className="relative isolate flex min-h-[58vh] flex-col items-center justify-end overflow-hidden px-4 pt-10 text-center">
        <Art svg={plein(colonie(code, 1000, 640, 430), "xMidYMax")} className="absolute inset-0 -z-20 [&>svg]:h-full" /><div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-3/5 bg-[linear-gradient(rgb(6_26_29/0.78),transparent)]" />
        <h1 className="leve max-w-3xl text-[clamp(2.2rem,8.5vw,4.6rem)]">{v.moi.gagnant ? f.gagne : f.fini}</h1><p className="leve mt-3 text-lg" style={{ animationDelay: "120ms" }}>{v.name}</p><Eleve look={me.look} className="leve mt-4 w-48 sm:w-60" />
      </div>
      <div className="mx-auto max-w-3xl px-4">
        <div className="voile z-10 -mt-7 px-6 py-6 sm:px-8">{joue ? <><div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><p className="ample text-2xl sm:text-3xl">{v.moi.rang ? f.place(v.moi.rang, v.joueurs) : f.attente}</p><p className="text-[var(--aube)]">{[f.points(v.moi.points), ...(v.moi.xp ? [f.xp(v.moi.xp)] : [])].join(", ")}</p></div>{v.moi.titres.length ? <ul className="mt-4 flex flex-wrap gap-2">{v.moi.titres.map((k) => <li key={k} className="rounded-full bg-[rgb(23_80_78/0.7)] px-4 py-1.5 font-semibold text-[var(--citron)]">{c.titresNoms[k]![0]}</li>)}</ul> : null}</> : <p className="leading-snug">{f.pasJoue}</p>}</div>
        <div className="mt-7 flex flex-wrap gap-3"><Link href={LISTE} className="galet !min-h-14 !text-xl" data-suite>{f.autre}</Link><button type="button" className="galet creux !min-h-14" onClick={revoir}>{f.revoir}</button></div>
        <div className="mt-9 flex flex-col gap-4"><Rangs v={v} /></div>
      </div>
    </main>
  );
}
