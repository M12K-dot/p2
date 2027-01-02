"use client";
import { useState } from "react";
import { sceaux } from "@p2/pedagogy/client";
import { useA } from "@/i18n/univers-academie-client";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/cn";
import { shortSubject } from "@/lib/matieres-courtes";
import type { CampagneVue } from "@/server/univers/barrieres/vue";
import { Eleve, LUMIERE, T } from "../art";
import { ACTE } from "../barrieres";
import { Detail, Grains, Lignes, cadreIcone, type Opt } from "../lignes";
import { alerte } from "../narration";
import type { Bilan, Campagne } from "./fil";
import { personne, phrase, quand, type Choix } from "./modele";

const C: Record<string, string> = { mission: LUMIERE[3]!, duel: T.corail, equipe: T.corail, territoire: T.citron, defense: LUMIERE[0]!, capture: "#ffe27a", mosaique: LUMIERE[4]!, survie: T.aube, embuscade: "#ef7fb8", conditions: LUMIERE[2]!, aller: LUMIERE[0]!, chantier: LUMIERE[3]!, enquete: LUMIERE[4]!, sauvetage: T.citron, roi: "#ef7fb8" };
export const TRACE: Record<string, string> = { ...ACTE, chantier: "M16 86V46L50 18 84 46V86ZM16 86H84M40 86V60H60V86", enquete: "M42 14A28 28 0 1 1 41.9 14ZM62 62 88 88M32 42H52M42 32V52", sauvetage: "M30 90V44C30 14 70 14 70 44V90M42 90V50M58 90V50M50 30V10", roi: "M14 74V34L34 52 50 22 66 52 86 34V74ZM14 86H86" };
/** Une épreuve que l'on peut lancer d'ici : son détail, et la matière si l'on veut la choisir. */
const CHOISIR = new Set(["mission", "territoire", "defense", "capture", "conditions", "embuscade", "duel", "equipe"]);

/** Le résultat d'une épreuve : juste après, en haut du panneau. */
export function Resultat({ x, b }: { x: Campagne; b: Bilan }) {
  const t = useA(), lang = useLocale(), c = t.loi.campagne, d = b.attente ? x.v.defis.find((y) => y.id === b.attente) : null, l = b.lignes.length || d ? b.lignes : [c.essai.rienPerdu];
  return (
    <div className="leve rounded-3xl bg-[rgb(6_26_29/0.6)] px-5 py-4 shadow-[inset_0_0_0_1.5px_rgb(230_255_122/0.55)]" aria-live="polite">
      <div className="flex items-baseline justify-between gap-3"><p className="ample text-xl">{d ? c.essai.attente : c.essai.bilan(b.justes, b.sur)}</p>{b.points ? <p className={cn("text-xl font-semibold", b.points > 0 ? "text-[var(--citron)]" : "text-[var(--corail)]")}>{b.points > 0 ? `+${b.points}` : b.points}</p> : null}</div>
      {d ? <p className="doux mt-1 leading-snug">{c.essai.attenteNote(personne(x.v, d.cote ? d.de : d.contre)?.nom ?? "", quand(d.fin, x.v.now, t, lang))}</p> : null}
      {l.length ? <ul className="mt-1.5 space-y-1">{l.map((y, i) => <li key={i} className="leading-snug">{y}</li>)}</ul> : null}
      <button type="button" className="lien mt-1" onClick={x.fermer}>{c.essai.suite}</button>
    </div>
  );
}

/** Ce qui attend le joueur : duels, capture, propositions. */
export function Attente({ x, versAccords }: { x: Campagne; versAccords: () => void }) {
  const t = useA(), lang = useLocale(), l = t.loi, c = l.campagne, v = x.v, nom = (id: string) => personne(v, id)?.nom ?? "", todo = v.defis.filter((d) => d.ajouer), mine = v.defis.filter((d) => !d.ajouer && d.de === v.moi.id);
  if (!todo.length && !v.recues.length && !v.moi.captif && !mine.length) return null;
  return (
    <div className="space-y-2.5">
      {v.moi.captif ? <div className="rounded-3xl bg-[rgb(238_143_106/0.16)] px-5 py-4"><p className="ample text-xl">{c.ici.captif}</p><p className="mt-1 leading-snug">{c.ici.captifNote(quand(v.moi.captif, v.now, t, lang))}</p><button type="button" className="galet mt-3" disabled={x.pending} onClick={() => x.commencer({ sorte: "evasion" })}>{c.ici.evasion}</button></div> : null}
      {todo.length ? <section><h2 className="mb-2 text-[1.15rem] !font-medium">{c.ici.defis}</h2><ul className="space-y-2">{todo.map((d) => { const o = personne(v, d.cote ? d.de : d.contre), me = d.contre === v.moi.id; return <li key={d.id} className="flex items-center gap-3 rounded-3xl bg-[rgb(238_143_106/0.14)] py-2.5 pr-3 pl-3">{o ? <span className="block w-12 shrink-0 overflow-hidden rounded-full bg-[var(--sarcelle)] px-1 pt-1"><Eleve look={o.look} className="aspect-square overflow-hidden" /></span> : null}<span className="min-w-0 flex-1 leading-tight"><b>{me ? c.ici.defi(nom(d.de)) : d.cote ? c.ici.defiAllie(nom(d.de), nom(d.contre)) : c.ici.appui(nom(d.de), nom(d.contre))}</b><span className="doux mt-0.5 block text-sm">{c.ici.avant(quand(d.fin, v.now, t, lang))}</span></span><button type="button" className="galet aube petit shrink-0" disabled={x.pending || v.moi.captif !== null} onClick={() => x.commencer({ sorte: d.sorte, defi: d.id })}>{me ? c.ici.repondre : c.ici.aider}</button></li>; })}</ul></section> : null}
      {v.recues.length ? <button type="button" onClick={versAccords} className="choix !min-h-14"><i aria-hidden className="anneau" /><span className="flex-1"><b>{c.accords.recues}</b><span className="doux block text-sm">{v.recues.map((r) => `${nom(r.de)}, ${c.accords.noms[r.sorte]![0].toLowerCase()}`).join(" · ")}</span></span></button> : null}
      {mine.length ? <p className="doux text-sm">{mine.map((d) => c.ici.lance(nom(d.contre))).join(". ")}.</p> : null}
    </div>
  );
}

const actuel = (v: CampagneVue, pick: Choix) => (pick && !["aller"].includes(pick.sorte) ? pick : null);
/** Agir dans sa colonie. */
export function Ici({ x }: { x: Campagne }) {
  const t = useA(), lang = useLocale(), l = t.loi, c = l.campagne, u = l.ui, v = x.v, [tous, setTous] = useState(false), [long, setLong] = useState(false), z = v.zones[v.moi.zone!]!, pick = actuel(v, x.pick), prendre = (d: Record<string, unknown> | null) => x.setPick(d as Choix);
  const ici = v.gens.filter((g) => !g.moi && g.zone === v.moi.zone), allies = ici.filter((g) => g.allie), foes = ici.filter((g) => !g.allie).sort((a, b) => Number(b.relique) - Number(a.relique) || (b.points ?? 0) - (a.points ?? 0)), vus = tous ? foes : foes.slice(0, 6);
  const nom = l.colonies[z.code]!, holder = z.tenue ? (z.tenue.joueur === v.moi.id || v.alliances.some((a) => a.mienne && a.id === z.tenue!.alliance) ? u.mine : z.tenue.joueur ? u.held(personne(v, z.tenue.joueur)?.nom ?? "") : u.held(c.accords.nom(v.alliances.find((a) => a.id === z.tenue!.alliance)?.graine ?? 0))) : null;
  const cout = (k: string) => String(v.couts[k as keyof typeof v.couts] ?? 0), mat = z.matieres.filter((k) => v.matieres.includes(k)), dispo = mat.length ? mat : v.matieres, cible = pick?.on ? personne(v, pick.on) : null, texte = pick ? c.epreuves[pick.sorte]! : null, team = pick?.sorte === "equipe";
  const missions = v.missions.filter((m) => m.zone === v.moi.zone), locales = (["mission", "territoire", "defense", "capture", "mosaique", "survie", "conditions", "embuscade"] as const).filter((k) => (k === "mission" || v.ouverts.includes(k)) && (k !== "capture" || (z.relique && !v.moi.relique)) && (k !== "embuscade" || v.moi.piege === null)), garde = (d: Record<string, unknown>) => ({ ...d, ...(pick?.matiere && CHOISIR.has(String(d.sorte)) ? { matiere: pick.matiere } : {}) });
  const fil = v.fil.map((f) => ({ f, s: phrase(v, f, t) })).filter((y) => y.s), nouvelles = [v.evenement ? [c.ici.evenement, alerte(t, v.evenement.sorte, l.colonies[v.zones[v.evenement.zone]!.code]![1])] : null, v.annonce ? [c.ici.bientot(v.annonce.dans), alerte(t, v.annonce.sorte, l.colonies[v.zones[v.annonce.zone]!.code]![1])] : null].filter((y): y is [string, string] => !!y);
  return (
    <>
      {v.roi && v.roi.vie > 0 ? <div className="rounded-3xl bg-[rgb(214_70_143/0.2)] px-5 py-4"><p className="ample text-xl">{c.ici.roi}</p><p className="doux mt-1 leading-snug">{c.ici.roiNote}</p><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--abysse)]"><span className="block h-full rounded-full bg-[var(--orchidee)]" style={{ width: `${(v.roi.vie / v.roi.max) * 100}%` }} /></div><p className="mt-1.5 text-sm">{c.ici.roiVie(v.roi.vie, v.roi.max)}</p></div> : null}
      {texte ? <Detail title={cible ? `${texte[0]}${t.colon}${cible.nom}` : texte[0]} sub={pick?.sorte === "mosaique" || pick?.sorte === "survie" || pick?.sorte === "enquete" || pick?.sorte === "chantier" || pick?.sorte === "roi" ? undefined : `${nom[1]}, ${u.level[z.difficulte]!.toLowerCase()}`}>{texte[1]}</Detail> : <Detail title={nom[1]} sub={[u.level[z.difficulte], holder ?? c.carte.libre, ...(mat.length ? [mat.map((k) => shortSubject(k, v.subjects[k] ?? k, lang)).join(", ")] : [])].join(". ")}>{nom[2]}</Detail>}
      {nouvelles.map(([a, b]) => <p key={b} className="rounded-2xl bg-[rgb(246_201_160/0.14)] px-3.5 py-2 text-sm leading-snug text-[var(--aube)]"><b>{a}{t.colon}</b>{b}</p>)}
      {v.moi.abri ? <p className="doux text-sm">{c.ici.abri(quand(v.moi.abri, v.now, t, lang))}</p> : null}
      <Lignes two set={prendre} label={c.ici.faire} list={[...(v.roi && v.roi.vie > 0 ? ["roi"] : []), ...locales].map((k): Opt => ({ key: k, label: c.epreuves[k]![0], icon: cadreIcone(TRACE[k]!, C[k]!), c: C[k], tag: cout(k), on: pick?.sorte === k, choice: garde({ sorte: k, ...(k === "conditions" ? { handicap: pick?.handicap ?? "sans-indice" } : {}) }) }))} />
      {pick?.sorte === "conditions" ? <Lignes set={prendre} label={u.which} list={sceaux.loi.HANDICAPS.map((h) => ({ key: h, label: l.handicaps[h]![0], note: l.handicaps[h]![1], on: pick.handicap === h, choice: garde({ sorte: "conditions", handicap: h }) }))} /> : null}
      {missions.length ? <Lignes set={prendre} label={c.ici.missions} list={missions.map((m): Opt => { const fait = m.sorte === "enquete" && m.moi; return { key: m.id, label: c.epreuves[m.sorte]![0], note: fait ? c.ici.faitParMoi : `${m.sorte === "chantier" ? `${c.ici.faits(m.faits, m.besoin)}, ` : ""}${c.ici.reste(m.reste)}`, icon: cadreIcone(TRACE[m.sorte]!, C[m.sorte]!), c: C[m.sorte], tag: cout(m.sorte), off: fait, on: pick?.mission === m.id, choice: { sorte: m.sorte, mission: m.id } }; })} /> : null}
      {z.treve ? <p className="doux text-sm">{u.calm}</p> : foes.length ? <div><Grains label={u.foes} set={prendre} list={vus.map((g) => ({ key: g.id, label: g.nom, note: g.etat === "captif" ? c.ici.capture : g.etat === "repos" ? c.ici.repos : g.valeur === null ? undefined : u.worth(g.valeur), off: g.etat !== null, on: !!pick && (pick.sorte === "duel" || team) && pick.on === g.id, choice: garde({ sorte: team && allies.length ? "equipe" : "duel", on: g.id }) }))} />{foes.length > vus.length ? <button type="button" className="lien" onClick={() => setTous(true)}>{c.ici.tous(foes.length - vus.length)}</button> : null}</div> : <p className="doux text-sm">{u.nobody}</p>}
      {cible && allies.length && v.ouverts.includes("equipe") ? <button type="button" className="grain self-start" aria-pressed={team} onClick={() => prendre(garde({ sorte: team ? "duel" : "equipe", on: cible.id }))}>{u.team}</button> : null}
      {allies.length ? <p className="doux text-sm">{c.ici.allies}{t.colon}{allies.map((g) => g.nom).join(", ")}</p> : null}
      {pick && CHOISIR.has(pick.sorte) && dispo.length > 1 ? <Grains label={c.ici.matiere} set={prendre} list={[{ key: "", label: c.ici.toutes, on: !pick.matiere, choice: { ...pick, matiere: undefined } }, ...dispo.map((k) => ({ key: k, label: shortSubject(k, v.subjects[k] ?? k, lang), on: pick.matiere === k, choice: { ...pick, matiere: k } }))]} /> : null}
      <section className="border-t border-[rgb(143_192_178/0.25)] pt-4 pb-2"><h2 className="mb-2 text-[1.15rem] !font-medium">{c.ici.fil}</h2>{fil.length ? <><ol className="space-y-1.5">{fil.slice(0, long ? 40 : 7).map(({ f, s }) => <li key={f.id} className={cn("flex gap-3 text-sm leading-snug", f.s === v.moi.id || f.o === v.moi.id ? "" : "doux")}><span className="w-11 shrink-0 text-[var(--aube)]">{c.moi.jour(f.jour)}</span><span className="min-w-0 flex-1">{s}</span></li>)}</ol>{fil.length > 7 && !long ? <button type="button" className="lien" onClick={() => setLong(true)}>{c.ici.filPlus}</button> : null}</> : <p className="doux leading-snug">{c.ici.silence}</p>}</section>
    </>
  );
}
