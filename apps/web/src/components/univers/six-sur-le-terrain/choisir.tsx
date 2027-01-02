"use client";
import { six } from "@p2/pedagogy/client";
import { useSix } from "@/i18n/six-client";
import type { MatchView } from "@/server/univers/service";
import { Aide, Annonce, Cartes, Question, Rang } from "./cartes";
import type { Choix } from "./choix";
import { ChoisirSuite } from "./choisir-suite";
import { nomSujet, nomZone } from "./recit";
import type { BlocageView, CombinaisonView, MatieresView, PasseView, ReceptionView, RemplacementView, RolesView, ServiceView } from "./vues";

export type ChoisirProps = { v: MatchView; c: Choix; set: (c: Choix) => void };
const pris = <T,>(c: Choix, k: string): T | undefined => (c ? (c[k] as T | undefined) : undefined);
export const court = (v: MatchView, i: number | null | undefined) => (i === null || i === undefined ? "" : v.seats[i]?.short ?? "");

/** Ce qu'on décide à cet échange, mode par mode. Tout ce que la scène laisse toucher se fait aussi ici, au clavier et à la voix. */
export function Choisir(p: ChoisirProps) {
  switch (p.v.mode) {
    case "les-six-roles": return <Roles {...p} />;
    case "la-passe-decisive": return <Passe {...p} />;
    case "la-combinaison": return <Combinaison {...p} />;
    case "le-match-multidisciplinaire": return <Matieres {...p} />;
    case "le-remplacement": return <Remplacement {...p} />;
    case "le-service-decisif": return <Service {...p} />;
    case "le-blocage": return <Blocage {...p} />;
    case "la-reception": return <Reception {...p} />;
    default: return <ChoisirSuite {...p} />;
  }
}

function Roles({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as RolesView;
  if (w.phase === "postes") return <><Question>{t.poste}</Question><Aide>{t.posteAide}</Aide><Cartes nom={t.poste} set={set} liste={w.postes.map((x, i) => ({ cle: `${i}`, titre: t.postesN[i], note: <>{t.postesD[i]} <b>{nomSujet(v, x)}</b>, {t.formes[six.FORMES[i] === null || six.FORMES[i] === x.forme ? i : Math.max(0, six.FORMES.indexOf(x.forme))]}.</>, on: pris(c, "poste") === i, choix: { poste: i } }))} /></>;
  const k = w.mien ?? 0;
  return <><Question>{t.ose}</Question><Aide>{t.tonPoste(t.postesN[k]!, nomSujet(v, w.postes[k]!))} {t.postesD[k]}</Aide><Cartes nom={t.ose} set={set} cols={2} liste={[false, true].map((ose) => ({ cle: `${ose}`, titre: ose ? t.oser : t.assurer, note: ose ? t.oserAide : t.assurerAide, bord: ose ? "var(--magenta)" : undefined, on: pris(c, "ose") === ose, choix: { ose } }))} /><Aide>{t.bareme(w.points.service, w.points.attaque, w.points.contre)}</Aide></>;
}
function Passe({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as PasseView;
  if (w.phase === "coeur") return <><Question>{t.coeur}</Question><Aide>{t.coeurAide}</Aide><Cartes nom={t.coeur} cols={2} set={set} liste={w.offre.map((x, i) => ({ cle: `${i}`, titre: nomSujet(v, x), note: v.subjects[x.subject], on: pris(c, "coeur") === i, choix: { coeur: i } }))} /></>;
  const sujet = pris<number>(c, "sujet"), hauteur = pris<number>(c, "hauteur") ?? w.mini, n = court(v, w.autre), m = sujet === undefined ? null : w.menu[sujet];
  return (
    <>
      {w.recu ? <Annonce>{w.recu.hauteur === null ? t.recueSecours(nomSujet(v, w.recu), w.recu.vaut) : t.recue(nomSujet(v, w.recu), w.recu.vaut)}</Annonce> : null}
      <Question>{t.envoie(n)}</Question>
      {w.sonCoeur ? <Aide>{t.aime(nomSujet(v, w.sonCoeur))}</Aide> : null}
      <Cartes nom={t.envoie(n)} cols={3} set={set} liste={w.menu.map((x, i) => ({ cle: `${i}`, titre: nomSujet(v, x), note: x.coeur ? t.favori : v.subjects[x.subject], bord: x.coeur ? "var(--magenta)" : undefined, droite: x.coeur ? t.vaut(w.plus) : undefined, on: sujet === i, choix: { sujet: i, hauteur } }))} />
      <div><p className="mb-1.5 font-bold">{t.hauteur}</p><Rang nom={t.hauteur} val={hauteur} set={(h) => set({ sujet, hauteur: Number(h) })} valeurs={w.vaut.map((n, h) => ({ v: h, t: <span>{t.hauteurs[h]} <b className="score">{t.vaut(n + (m?.coeur ? w.plus : 0))}</b></span>, off: h < w.mini || (h === 2 && !w.rythme) }))} /></div>
      <Aide>{t.hauteurAide[hauteur]}. {w.rythme ? "" : t.pasRythme}</Aide>
    </>
  );
}
function Combinaison({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as CombinaisonView, k = pris<number>(c, "geste"), fin = k === undefined ? [] : [...w.chaine, k], camp = v.me === null || v.seats[v.me]!.team !== 1 ? 0 : 1, vue = fin.length === 3 && w.jouees[camp].some((l) => l.join() === fin.join());
  return (
    <>
      <Question>{t.geste}</Question>
      <Aide>{t.suiteN(w.chaine.length)}{w.chaine.length ? <b> {w.chaine.map((g) => t.gestes[g]).join(", ")}.</b> : null}</Aide>
      <Cartes nom={t.geste} set={set} liste={w.gestes.map((x, g) => { const fait = w.chaine.includes(g); return { cle: `${g}`, titre: t.gestes[g], note: fait ? t.dejaFait : <>{nomSujet(v, x)}<br />{t.gestesD[g]}</>, droite: fait ? undefined : t.vaut(six.etapes([...w.chaine, g]).at(-1)!), off: fait, on: k === g, choix: { geste: g } }; })} />
      {fin.length === 3 ? <Annonce>{vue ? t.suiteVue(Math.ceil(six.valeur(fin) * w.part)) : t.suiteVaut(six.valeur(fin))}</Annonce> : null}
    </>
  );
}
function Matieres({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as MatieresView, camp = v.me === null ? 0 : v.seats[v.me]!.team, tient = (e: number, k: number) => v.seats.filter((s) => s.team === e && w.tient[s.i] === k).map((s) => s.short);
  if (w.phase === "matiere") return <><Question>{t.matiere}</Question><Aide>{t.matiereAide}</Aide><Cartes nom={t.matiere} set={set} liste={w.zones.map((_, i) => ({ cle: `${i}`, titre: nomZone(v, i), on: pris(c, "matiere") === i, choix: { matiere: i } }))} /></>;
  const libres = w.orphelines[(1 - camp) as 0 | 1] ?? [], ici = w.mienne === null ? "" : nomZone(v, w.mienne);
  return (
    <>
      <Question>{t.viser}</Question><Aide>{t.taQuestion(w.chapitre || ici)}</Aide>
      <Cartes nom={t.viser} set={set} liste={[...w.zones.map((_, i) => ({ cle: `${i}`, titre: nomZone(v, i), note: libres.includes(i) ? t.videN(w.libre) : t.tenue(tient(1 - camp, i).join(", ")), droite: `+${libres.includes(i) ? w.libre : 1}`, bord: "var(--magenta)", on: pris(c, "vise") === i, choix: { vise: i } as Choix })), { cle: "garde", titre: t.garder, note: t.garderAide(ici), on: pris(c, "garde") === true, choix: { garde: true } }]} />
    </>
  );
}
function Remplacement({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as RemplacementView, k = pris<number>(c, "joue") ?? w.court, suivant = w.forts.find((x) => x > w.round);
  return (
    <>
      <Question>{t.joueur}</Question>
      {w.fort ? <Annonce>{t.fort(w.fois)}</Annonce> : null}
      <Cartes nom={t.joueur} cols={3} set={set} liste={w.banc.map((j, i) => ({ cle: `${i}`, titre: nomSujet(v, j), note: <><b>{i === w.court ? t.surTerrain : t.entrer}.</b> {t.souffle(j.souffle)}</>, droite: `+${j.vaut}`, off: i !== w.court && w.reste <= 0, bord: j.dur ? "var(--rouge)" : undefined, on: k === i, choix: { joue: i } }))} />
      <Aide>{t.changements(w.reste)} {suivant ? t.prochainFort(suivant) : ""}</Aide>
    </>
  );
}
function Service({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as ServiceView, zone = pris<number>(c, "zone"), risque = pris<number>(c, "risque") ?? 0, garde = pris<number>(c, "garde");
  return (
    <>
      <Question>{t.servir}</Question>
      <Cartes nom={t.servir} cols="3s" set={set} liste={w.zones.map((x, i) => ({ cle: `${i}`, titre: nomSujet(v, x), note: t.zone(i + 1), bord: "var(--magenta)", on: zone === i, choix: { zone: i, risque, garde } }))} />
      <div><p className="mb-1.5 font-bold">{t.service}</p><Rang nom={t.service} val={risque} set={(r) => set({ zone, risque: Number(r), garde })} valeurs={w.vaut.map((n, r) => ({ v: r, t: <span>{t.services[r]} <b className="score">+{n}</b></span> }))} /><p className="mt-1.5 text-[0.95rem] leading-snug">{t.servicesD[risque]}</p></div>
      <div><p className="mb-1.5 font-bold">{t.garde}</p><div role="group" aria-label={t.garde} className="rang-h !grid grid-cols-3">{w.zones.map((_, i) => <button key={i} type="button" aria-pressed={garde === i} onClick={() => set({ zone, risque, garde: i })}>{t.zone(i + 1)}</button>)}</div><p className="mt-1.5 text-[0.95rem] leading-snug">{t.gardeAide(w.garde)}</p></div>
      <ul className="text-[0.95rem] leading-snug">{w.face.slice(0, 3).map((f) => <li key={f.seat}>{f.traces.length ? t.traces(court(v, f.seat), f.traces.map((x) => t.zone(x.zone + 1)).join(", ")) : t.traceVide(court(v, f.seat))}</li>)}</ul>
    </>
  );
}
function Blocage({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as BlocageView, carte = pris<number>(c, "carte"), bloc = pris<number>(c, "bloc"), q = w.face === null ? t.devineRien : t.devine(court(v, w.face));
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <div className="space-y-3"><Question>{t.carte}</Question><Cartes nom={t.carte} cols={2} set={set} liste={w.main.map((x, i) => ({ cle: `${i}`, titre: nomSujet(v, x), note: x.repos ? t.repos : i ? t.simple : t.forte, droite: `+${x.vaut}`, off: x.repos, on: carte === i, choix: { carte: i, bloc } }))} /></div>
      <div className="space-y-3"><Question>{q}</Question><Cartes nom={q} cols={2} set={set} liste={w.sienne.map((x, i) => ({ cle: `${i}`, titre: nomSujet(v, x), note: x.repos ? t.repos : i ? t.simple : t.forte, bord: "var(--magenta)", off: x.repos, on: bloc === i, choix: { carte, bloc: i } }))} /><Aide>{t.contreVaut(w.contre)}</Aide></div>
    </div>
  );
}
function Reception({ v, c, set }: ChoisirProps) {
  const t = useSix().c, w = v.world as ReceptionView, camp = v.me === null ? 0 : v.seats[v.me]!.team, miens = w.balles.filter((b) => b.cote === camp).sort((a, b) => a.haut - b.haut);
  return (
    <>
      <Question>{t.relever}</Question>
      {miens.length ? null : <Aide>{t.aucun}</Aide>}
      <Cartes nom={t.relever} set={set} liste={[...miens.map((b) => ({ cle: `${b.id}`, titre: nomSujet(v, b), note: <>{t.ballon(court(v, b.de))}<br />{b.haut <= 1 ? t.dernier(w.points.rattrape) : t.encore(w.points.releve)}</>, bord: b.haut <= 1 ? "var(--rouge)" : undefined, on: pris(c, "sauve") === b.id, choix: { sauve: b.id } as Choix })), { cle: "attaque", titre: t.attaquer, note: <>{nomSujet(v, w.attaque)}<br />{w.plein ? t.plein : t.attaquerAide(w.points.sol)}</>, bord: "var(--magenta)", on: pris(c, "attaque") === true, choix: { attaque: true } }]} />
    </>
  );
}
