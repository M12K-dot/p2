"use client";
import { six } from "@p2/pedagogy/client";
import { VILLES } from "@p2/game/src/six-sur-le-terrain/noms";
import { signe } from "@p2/game/src/six-sur-le-terrain/objets";
import { MathText } from "@/components/learning/math-text";
import { useSix } from "@/i18n/six-client";
import { cn } from "@/lib/cn";
import type { MatchView } from "@/server/univers/service";
import { Image, Portrait } from "./art";
import { Aide, Annonce, Cartes, Question } from "./cartes";
import { court, type ChoisirProps } from "./choisir";
import { monCamp, nomSujet } from "./recit";
import type { AveugleView, ChampionnatView, CoachView, RemonteeView, RivaliteView, RondeView, SynchroView } from "./vues";

const pris = <T,>(c: ChoisirProps["c"], k: string): T | undefined => (c ? (c[k] as T | undefined) : undefined);
/** Les choix déjà faits par les miens, quand la règle les laisse voir. */
const combien = (v: MatchView, k: string, x: unknown) => v.picks.filter((p) => p.seat !== v.me && (p.choice as Record<string, unknown> | null)?.[k] === x).length;

export function ChoisirSuite(p: ChoisirProps) {
  switch (p.v.mode) {
    case "la-synchronisation": return <Synchro {...p} />;
    case "le-passe-aveugle": return <Aveugle {...p} />;
    case "le-coach": return <Coach {...p} />;
    case "la-rotation": return <Ronde {...p} />;
    case "la-remontee": return <Remontee {...p} />;
    case "le-match-de-rivalite": return <Rivalite {...p} />;
    case "le-championnat-national": return <Championnat {...p} />;
    default: return null;
  }
}

function Synchro({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as SynchroView;
  return <><Question>{t.vague}</Question><Cartes nom={t.vague} cols={3} set={set} liste={w.vagues.map((x, i) => ({ cle: `${i}`, titre: t.vaguesT[i], note: <>{nomSujet(v, x)}<br />{t.faut(x.faut)}. {v.seats.length > 1 ? `${t.yVont(combien(v, "vague", i))}.` : ""}</>, droite: `+${x.vaut + w.bonus}`, on: pris(c, "vague") === i, choix: { vague: i } }))} /><Aide>{t.cadence(w.bonus)}</Aide></>;
}
const Reponse = ({ x, ok, non }: { x: string; ok?: boolean; non?: boolean }) => <li className={cn("border-2 px-3 py-2 leading-snug", ok ? "border-[var(--encre)] bg-[var(--citron)] font-bold" : "border-[var(--color-trait)] bg-white", non && "opacity-45")}><MathText>{x}</MathText></li>;
function Aveugle({ v, c, set }: ChoisirProps) {
  const g = useSix(), t = g.c, w = v.world as AveugleView, max = v.variant === "un-seul-signe" ? 1 : 2, n = w.autre === null ? "" : court(v, w.autre);
  const avant = w.hier.length ? <details className="border-t-2 border-[var(--color-trait)] pt-1"><summary className="lien-h cursor-pointer">{t.hier}</summary><ul className="space-y-3 pt-1">{w.hier.map((h) => <li key={h.par}><p className="leading-snug"><MathText>{h.texte}</MathText></p><p className="font-bold"><MathText>{t.etait(h.reponses[h.bon]!)}</MathText></p><p className="text-sm">{h.signes.map((x) => t.signes[x]).join(", ")}</p></li>)}</ul></details> : null;
  if (w.phase === "signes" && w.lis) {
    const pris2 = (pris<six.Signe[]>(c, "signes") ?? []), reste = pris2.length ? six.restent(w.lis.reponses, pris2) : null, nb = reste?.filter(Boolean).length ?? 0;
    return (
      <>
        <Question>{t.lis}</Question>
        <p className="text-lg leading-snug font-bold"><MathText>{w.lis.texte}</MathText></p>
        <ul className="grid gap-2 sm:grid-cols-2">{w.lis.reponses.map((x, i) => <Reponse key={i} x={x} ok={reste?.[i]} non={reste ? !reste[i] : false} />)}</ul>
        <Aide>{t.lisAide(max)}</Aide>
        <div role="group" aria-label={t.lis} className="grid grid-cols-3 gap-2 sm:grid-cols-5">{w.permis.map((x) => { const on = pris2.includes(x); return <button key={x} type="button" aria-pressed={on} className="carte-h !flex-col !gap-1 !px-1 !py-2 text-center" onClick={() => set({ signes: on ? pris2.filter((y) => y !== x) : [...(pris2.length >= max ? pris2.slice(1) : pris2), x] })}><Image svg={signe(x)} className="w-14" /><span className="text-[0.82rem] leading-tight font-bold">{t.signes[x]}</span></button>; })}</div>
        {reste ? <Annonce>{nb ? t.reste(nb) : t.resteRien}</Annonce> : null}
        {avant}
      </>
    );
  }
  if (!w.devant) return null;
  const recus = w.recus, reste = recus ? six.restent(w.devant.reponses, recus) : null;
  return (
    <>
      <Question>{t.frapper}</Question>
      {recus ? <div><p className="font-bold">{n ? t.recus(n) : t.seulSigne}</p><ul className="mt-1.5 flex gap-3">{recus.map((x) => <li key={x} className="w-24 text-center"><Image svg={signe(x)} /><span className="mt-1 block text-sm leading-tight font-bold">{t.signes[x]}</span></li>)}</ul></div> : <Annonce>{t.muet(n || g.salle.toi)}</Annonce>}
      <Cartes nom={t.frapper} cols={2} set={set} liste={w.devant.reponses.map((x, i) => ({ cle: `${i}`, titre: <MathText>{x}</MathText>, note: reste?.[i] ? t.possible : undefined, bord: reste && !reste[i] ? "var(--voile)" : undefined, on: pris(c, "frappe") === i, choix: { frappe: i } }))} />
    </>
  );
}
function Coach({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as CoachView, couloir = pris<number>(c, "couloir"), confiance = pris<number>(c, "confiance"), camp = monCamp(v);
  if (w.role === "coach") {
    const l = v.seats.filter((s) => s.team === v.seats[v.me!]!.team), mes = l.length > 1 ? l.filter((s) => !s.me) : l;
    return (
      <>
        <Question>{t.coach}</Question><Aide>{t.coachAide}</Aide>
        <ul className="grid gap-2 sm:grid-cols-2">{w.notes.map((x, i) => <li key={i} className="bg-[var(--encre)] px-3 py-2 leading-snug font-bold text-white">{x.k === "pas" ? t.pas(t.couloirs[x.a]!) : t.moins(t.couloirs[x.a]!, t.couloirs[x.b]!)}</li>)}</ul>
        <Cartes nom={t.coach} cols="3s" set={set} liste={w.couloirs.map((x, i) => ({ cle: `${i}`, titre: t.couloirs[i], note: nomSujet(v, x), on: couloir === i, choix: { couloir: i, confiance } }))} />
        <div><p className="mb-1.5 font-bold">{t.confiance}</p><Cartes nom={t.confiance} set={set} liste={mes.map((s) => ({ cle: `${s.i}`, titre: s.short, note: t.forme(w.joueurs[s.i]!.bien, w.joueurs[s.i]!.faits), marque: <Portrait look={s.look} className="w-10 shrink-0" />, on: confiance === s.i, choix: { couloir, confiance: s.i } }))} /><p className="mt-1.5 text-[0.95rem]">{t.confianceAide(w.fois)}</p></div>
      </>
    );
  }
  const qui = w.coachs[camp], dit = v.picks.find((x) => x.seat === qui)?.choice as { couloir?: number } | undefined, n = court(v, qui);
  return <><Question>{t.couloir}</Question><Annonce>{dit?.couloir === undefined ? t.ditRien(n) : t.dit(n, t.couloirs[dit.couloir]!)}</Annonce><Cartes nom={t.couloir} cols="3s" set={set} liste={w.couloirs.map((x, i) => ({ cle: `${i}`, titre: t.couloirs[i], note: nomSujet(v, x), bord: dit?.couloir === i ? "var(--magenta)" : undefined, on: couloir === i, choix: { couloir: i } }))} /><Aide>{t.bareme3(w.vaut[0], w.vaut[1], w.vaut[2])}</Aide></>;
}
function Ronde({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as RondeView, ici = w.mienne ?? 0;
  return <><Question>{t.ronde}</Question><Aide>{w.filet ? t.auFilet : t.arriere}, {t.places(ici)}{w.places[ici] ? <>. {t.taQuestion(nomSujet(v, w.places[ici]))}</> : null} <b>{t.enjeu(w.enjeu)}</b></Aide><Cartes nom={t.ronde} cols={2} set={set} liste={(w.filet ? (["frappe", "bloc"] as const) : (["relance", "appui"] as const)).map((x, i) => ({ cle: x, titre: t.action[x], note: <>{t.actionD[x]!(w.force[x])}{combien(v, "geste", x) ? ` ${t.dejaVont(combien(v, "geste", x))}.` : ""}</>, droite: `${x === "bloc" ? "−" : "+"}${w.force[x]}`, bord: i ? "var(--magenta)" : undefined, on: pris(c, "geste") === x, choix: { geste: x } }))} /></>;
}
function Remontee({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as RemonteeView, va = (x: string) => (v.seats.length > 1 && combien(v, "geste", x) ? ` ${t.dejaVont(combien(v, "geste", x))}.` : "");
  return (
    <>
      <Question>{t.remonter}</Question><Annonce>{t.reste2(w.cible - w.nous, w.cible - w.eux)}</Annonce>
      <Cartes nom={t.remonter} set={set} liste={[
        { cle: "attaque", titre: t.attaque, note: <>{nomSujet(v, w.attaque)}<br />{t.attaqueD(w.parPoint, w.elan)}{va("attaque")}</>, on: pris(c, "geste") === "attaque", choix: { geste: "attaque" } },
        { cle: "defense", titre: t.defense, note: <>{nomSujet(v, w.defense)}<br />{t.defenseD(w.faut)}{va("defense")}</>, bord: "var(--magenta)", on: pris(c, "geste") === "defense", choix: { geste: "defense" } },
        { cle: "temps-mort", titre: t.mort, note: w.mort ? t.mortPris : t.mortD, bord: "var(--jaune)", off: w.mort, on: pris(c, "geste") === "temps-mort", choix: { geste: "temps-mort" } },
      ]} />
    </>
  );
}
function Rivalite({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as RivaliteView, k = monCamp(v), h = w.histoire, ferme = v.variant === "carnet-ferme";
  return (
    <>
      <Question>{t.jeu}</Question>
      <Aide>{h.rencontres ? t.rencontres(h.rencontres, h.gagnees[k], h.gagnees[1 - k]!) : t.premiere}{h.derniere !== null && w.manche === 1 ? ` ${t.honneur(w.honneur)}` : ""}</Aide>
      <Cartes nom={t.jeu} cols={2} set={set} liste={w.jeux.map((x, i) => ({ cle: `${i}`, titre: t.jeux[i], note: <>{nomSujet(v, x)}{ferme ? null : <><br />{t.lecture[String(w.lecture[k][i])]}. {t.fois(w.carnet[k][i]!)}.</>}</>, droite: ferme ? undefined : `+${w.vaut[k][i]}`, bord: ferme || !w.lecture[k][i] ? undefined : w.lecture[k][i]! < 0 ? "var(--rouge)" : "var(--vert)", on: pris(c, "jeu") === i, choix: { jeu: i } }))} />
      {ferme ? <Aide>{t.cache}</Aide> : null}
    </>
  );
}
function Championnat({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as ChampionnatView, zone = pris<number>(c, "zone"), elan = pris<boolean>(c, "elan") ?? false, ville = (k: number | null) => (k === null ? "" : VILLES[w.equipes[k]!.ville] ?? ""), q = t.zoneDe(ville(w.contre));
  return (
    <>
      <Question>{q}</Question><Aide>{t.tonTrio(ville(w.mienne))} {t.aDeux}</Aide>
      <Cartes nom={q} cols="3s" set={set} liste={w.zones.map((x, i) => { const la = v.picks.filter((p) => p.seat !== v.me && (p.choice as { zone?: number } | null)?.zone === i).map((p) => t.equipier(court(v, p.seat))); return { cle: `${i}`, titre: nomSujet(v, x), note: <>{t.couloirs[i]}<br />{t.gardee[x.mur]}{la.length ? <b><br />{la.join(", ")}</b> : null}</>, droite: `+${x.vaut * (elan ? 2 : 1)}`, bord: ["var(--vert)", "var(--jaune)", "var(--rouge)"][x.mur], on: zone === i, choix: { zone: i, elan } }; })} />
      {w.elans > 0 ? <label className="case-h"><input type="checkbox" checked={elan} onChange={(e) => set({ zone, elan: e.target.checked })} /><span className="rond" aria-hidden /><span><b>{t.elan}</b><span className="block text-sm">{t.elanAide(w.elans)}</span></span></label> : v.variant === "sans-elan" ? null : <Aide>{t.elanRien}</Aide>}
    </>
  );
}
