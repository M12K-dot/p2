/**
 * Le temps d'une campagne. Aucune tâche planifiée : la première personne qui regarde fait passer
 * les heures manquées, dans l'ordre. `avancer` est rejouable : appelé deux fois, il ne fait rien de plus.
 */
import { Rng, type Difficulty } from "../../../rng";
import { arenaSeed } from "../../../tournament";
import { allianceDe } from "./alliances";
import { HEURE, JOUR, annonce, auRepos, captif, contexteC, dire, dispoC, duCamp, elanA, enJeu, evenement, jourDe, loisEnCours, ouvert, points, peutAller, presents, qui, treve, type Defi, type Essai, type EvenementC, type Monde } from "./campagne";
import { classer, parGroupe } from "./classements";
import { complet, jouerGuerrier, objectif, regler, tenir, type Demande } from "./epreuves";
import { actives, proposer as idee } from "./lois";
import { HANDICAPS, type Epreuve } from "./noms";
import { dissoudre, ecrire, proposer, repondre } from "./pactes";

export type Horloge = { /** Essais finis des défis encore ouverts. */ essais: Essai[]; graine: number; base: Difficulty };

/** Règle ce qui pouvait l'être : duels complets ou trop vieux, propositions passées. */
export function echeances(m: Monde, h: Horloge, t: number): void {
  for (const d of m.defis) if (d.statut === "OUVERT") { if (d.sorte === "embuscade") { if (d.fin <= t) d.statut = "EXPIRE"; } else if (d.attaque.length) { riposte(m, h, d, t); if (complet(m, d, t) || d.fin <= t) regler(m, d, h.essais, Math.min(t, d.fin)); } }
  for (const p of m.propositions) if (p.statut === "ATTENTE") {
    if (p.jusqua <= t) { p.statut = "EXPIREE"; continue; }
    // un guerrier réfléchit une petite heure, puis accepte une fois sur deux
    const o = qui(m, p.a); if (!o.guerrier || t - p.le < HEURE) continue; const r = new Rng(arenaSeed(h.graine, "accord", p.id.length, p.id.charCodeAt(0), p.id.charCodeAt(3), p.le % 100_000));
    try { repondre(m, p.a, p.id, r.next() < 0.55, t); } catch { p.statut = "REFUSEE"; }
  }
}
/** Un guerrier défié répond aussitôt, et les siens s'en mêlent si c'est une affaire d'équipe. */
function riposte(m: Monde, h: Horloge, d: Defi, t: number): void {
  if (!d.contre) return; const camp_ = (id: string) => [id, ...(allianceDe(enJeu(m), id)?.membres ?? [])], r = new Rng(arenaSeed(h.graine, "riposte", d.le % 1_000_000, m.defis.indexOf(d)));
  const l = d.sorte === "duel" ? [d.contre] : [...new Set([...camp_(d.contre), ...camp_(d.par)])];
  for (const id of l) { const j = qui(m, id); if (!j.guerrier || d.attaque.includes(id) || d.defense.includes(id) || d.statut !== "OUVERT" || captif(j, t)) continue; if (elanA(m, j, t) < 1) j.elan++; const e = jouerGuerrier(m, j, { sorte: d.sorte as "duel" | "equipe", defi: d.id }, h.base, t, r); if (e) h.essais.push(e); }
}

/** Fait passer les jours, jusqu'à celui de `t`. Après une longue absence de tous, on ne rejoue que les derniers. */
export function avancer(m: Monde, h: Horloge, t: number): void {
  if (m.fini || t < m.debut) return; const but = Math.min(jourDe(m, t), m.jours + 1);
  while (m.jour < but && !m.fini) { m.jour++; const matin = m.debut + (m.jour - 1) * JOUR; echeances(m, h, matin); if (m.jour > m.jours) { terminer(m, h, matin); return; } matinee(m, h, matin, but - m.jour < 7); }
  echeances(m, h, t); if (m.g.victoire && [...m.gens.values()].some((j) => j.points >= m.g.victoire)) terminer(m, h, t);
}
function matinee(m: Monde, h: Horloge, t: number, joue: boolean): void {
  const r = new Rng(arenaSeed(h.graine, "jour", m.jour)), n = m.zones.length;
  for (const l of m.lois) if (l.statut === "ACTIVE" && l.fin !== null && l.fin < m.jour) { l.statut = "FINIE"; dire(m, { k: "loi-finie", x: l.code }); }
  for (const a of enJeu(m)) if (a.finJour !== null && a.finJour < m.jour) { dissoudre(m, a.id); dire(m, { k: "alliance-finie", s: a.membres[0] }); }
  // ce que rapportent colonies et éclats : à ceux qui jouent encore
  m.zones.forEach((z, i) => { if (z.tenue) for (const k of duCamp(m, z.tenue)) { const j = qui(m, k); if (j.zone === i && j.statut === "ACTIF" && !auRepos(m, j, t)) points(m, k, m.g.quotidien.territoire, "territoire-tenu"); } for (const k of Object.keys(z.marques)) z.marques[k] = z.marques[k]! - 1 + Number(z.marques[k]! > 6 ? -1 : 0); tenir(m, i); });
  for (const j of m.gens.values()) if (j.relique && j.statut === "ACTIF" && !auRepos(m, j, t)) points(m, j.id, m.g.quotidien.relique, "eclat-porte");
  // un éclat par colonie dans toute la campagne, portés compris : ils circulent, ils ne s'empilent pas
  const portes = () => [...m.gens.values()].filter((j) => j.relique && j.statut === "ACTIF" && !auRepos(m, j, t)).length; m.zones.forEach((z) => { if (!z.relique && r.next() < 0.3 && portes() + m.zones.filter((x) => x.relique).length < n) z.relique = true; });
  // événements : annoncés la veille au moins, un jour de durée
  const now = evenement(m); if (now && now.jour < m.jour) now.statut = "FINI"; const next = annonce(m);
  if (next && next.jour <= m.jour) lancer(m, next, t); if (m.g.evenements.rythme && m.g.evenements.choix.length && !annonce(m) && m.jour + 1 < m.jours - m.g.campagne.finale) {
    const prev = m.evenements.at(-1), jour = Math.max(m.jour + 1, (prev?.jour ?? 0) + m.g.evenements.rythme), sorte = r.pick(m.g.evenements.choix.filter((x) => x !== prev?.sorte || m.g.evenements.choix.length === 1)); if (jour - m.jour <= 2) { const e: EvenementC = { id: m.uid(), sorte: sorte === "maree" && n < 3 ? "eclipse" : sorte, zone: r.int(0, n - 1), jour, statut: "ANNONCE", pris: false }; m.evenements.push(e); dire(m, { k: "annonce", x: e.sorte, z: e.zone, n: jour - m.jour }); }
  }
  for (const x of m.missions) if (x.statut === "OUVERTE" && x.finJour < m.jour) x.statut = "FINIE"; if ((m.jour - 1) % m.g.missions.rythme === 0) nouvelleMission(m, r, t);
  // la finale : tout le monde contre le Roi des Fléaux
  if (m.g.campagne.finale && !m.roi && m.jour > m.jours - m.g.campagne.finale) { const vie = m.g.roi * Math.max(3, [...m.gens.values()].filter((j) => j.statut === "ACTIF" && !auRepos(m, j, t)).length); m.roi = { vie, max: vie }; dire(m, { k: "roi", n: vie }); }
  if (joue) guerriers(m, h, t, r);
}
function lancer(m: Monde, e: EvenementC, t: number): void {
  e.statut = "ENCOURS"; e.jour = m.jour; dire(m, { k: "evenement", x: e.sorte, z: e.zone }); if (e.sorte !== "maree") return;
  // la marée ne prend personne au piège : on est porté chez le voisin, sans rien perdre
  const z = m.zones[e.zone]!, n = m.zones.length; z.fermeeJusqua = t + JOUR; presents(m, e.zone).forEach((j, i) => { j.zone = (e.zone + (i % 2 ? 1 : n - 1)) % n; }); dire(m, { k: "maree", z: e.zone });
}
function nouvelleMission(m: Monde, r: Rng, t: number): void {
  const pris = [...m.gens.values()].filter((j) => captif(j, t) && j.zone !== null), can = m.g.missions.choix.filter((x) => x !== "sauvetage" || pris.length); if (!can.length || m.missions.filter((x) => x.statut === "OUVERTE").length >= m.zones.length) return;
  const sorte = r.pick(can), zone = sorte === "sauvetage" ? pris[0]!.zone! : r.int(0, m.zones.length - 1); if (m.missions.some((x) => x.statut === "OUVERTE" && x.zone === zone && x.sorte === sorte)) return;
  m.missions.push({ id: m.uid(), sorte, zone, finJour: m.jour + m.g.missions.duree - 1, besoin: sorte === "chantier" ? Math.max(3, Math.ceil(presents(m, zone).length * 1.2)) : 1, faits: [], statut: "OUVERTE" }); dire(m, { k: "nouvelle-mission", x: sorte, z: zone });
}

/** La journée des guerriers : assez pour faire vivre les colonies, jamais assez pour écraser un élève régulier. */
function guerriers(m: Monde, h: Horloge, t: number, r: Rng): void {
  let defis = 0; const humains = [...m.gens.values()].filter((j) => !j.guerrier && j.statut === "ACTIF").length, eveille = [...m.gens.values()].some((j) => !j.guerrier && j.stats.bon > 0 && j.stats.bon >= m.jour - 1);
  for (const j of r.shuffle([...m.gens.values()].filter((x) => x.guerrier && x.statut === "ACTIF").sort((a, b) => (a.id < b.id ? -1 : 1)))) {
    j.vuLe = t; const n = r.int(1, 3); if (j.zone === null) j.zone = r.pick(m.zones.map((_, i) => i).filter((i) => peutAller(m, j, i, t)));
    for (let k = 0; k < n; k++) {
      if (captif(j, t)) { jouerGuerrier(m, j, { sorte: "evasion" }, h.base, t, r); break; } const z = j.zone!, x = r.next(), jouer = (d: Demande) => { const e = jouerGuerrier(m, j, d, h.base, t, r); if (e?.defi) h.essais.push(e); };
      if (m.roi && m.roi.vie > 0 && x < 0.35 && eveille) { jouer({ sorte: "roi" }); continue; }
      /* le Roi ne recule que sous les coups de vrais élèves : les guerriers les accompagnent */ const go = m.zones.map((_, i) => i).filter((i) => peutAller(m, j, i, t)); if (go.length && x < 0.12) { jouer({ sorte: "aller", vers: r.pick(go) }); continue; }
      const cibles = presents(m, z).filter((o) => o.id !== j.id && !allianceDe(enJeu(m), j.id)?.membres.includes(o.id) && !auRepos(m, o, t)); if (cibles.length && defis < Math.max(1, Math.ceil(humains / 3)) && x < 0.24 && !treve(m, z)) { defis++; jouer({ sorte: "duel", contre: r.pick(cibles).id }); continue; }
      const mi = m.missions.find((q) => q.statut === "OUVERTE" && q.zone === z && (q.sorte !== "enquete" || !q.faits.includes(j.id))); if (mi && x < 0.4) { jouer({ sorte: mi.sorte, mission: mi.id }); continue; }
      if (m.zones[z]!.relique && !j.relique && x < 0.45) { jouer({ sorte: "capture" }); continue; } const l = (["territoire", "defense", "mosaique", "conditions", "survie", "embuscade"] as Epreuve[]).filter((q) => ouvert(m, q as "duel")), sorte: Epreuve = x > 0.75 && l.length ? r.pick(l) : "mission"; jouer({ sorte, ...(sorte === "conditions" ? { handicap: r.pick(HANDICAPS) } : {}) });
    }
    if (dispoC(j) >= 90 && r.next() < 0.18 && j.zone !== null) { const x = idee(contexteC(m, j), j.zone, r); if (x) try { ecrire(m, j.id, x.code, x.v, t); } catch { /* une autre vient d'être écrite */ } }
    if (!allianceDe(enJeu(m), j.id) && r.next() < 0.08) { const o = presents(m, j.zone!).filter((k) => k.id !== j.id && !k.bloques.includes(j.id)); if (o.length) try { proposer(m, j.id, r.pick(o).id, "alliance", t); } catch { /* déjà alliés ailleurs */ } }
  }
}

/** La fin : objectifs tenus jusqu'au bout, places, victoire aux points et victoires écrites par une loi. */
export function terminer(m: Monde, h: Horloge, t: number): void {
  if (m.fini) return; for (const d of m.defis) if (d.statut === "OUVERT") { if (d.sorte === "embuscade") d.statut = "EXPIRE"; else regler(m, d, h.essais, t); }
  const la = [...m.gens.values()].filter((j) => j.statut !== "EXCLU" && (j.stats.actions > 0 || j.guerrier)); for (const j of la) objectif(m, j, t, true); if (m.roi && m.roi.vie <= 0) dire(m, { k: "roi-vaincu" });
  const rang = classer(la, (j) => j.points); for (const x of rang) { const j = qui(m, x.id); j.place = x.rang; j.gagnant = x.rang === 1 && j.points > 0; }
  for (const l of actives(loisEnCours(m), "victoire")) {
    if (l.v.victoire === "territoires") { const c = new Map<string, number>(); for (const z of m.zones) if (z.tenue) c.set(z.tenue, (c.get(z.tenue) ?? 0) + 1); const s = [...c].sort((a, b) => b[1] - a[1]); if (s.length && (s.length < 2 || s[0]![1] > s[1]![1])) for (const k of duCamp(m, s[0]![0])) qui(m, k).gagnant = true; }
    if (l.v.victoire === "alliance") for (const g of parGroupe(la.map((j) => ({ groupe: allianceDe(enJeu(m), j.id)?.id ?? null, points: j.points })), 2)) if (g.rang === 1) for (const k of enJeu(m).find((a) => a.id === g.groupe)!.membres) qui(m, k).gagnant = true;
    if (l.v.victoire === "savoir") { const top = Math.max(0, ...la.map((j) => j.c.matieres.length)); if (top > 1) for (const j of la) if (j.c.matieres.length === top) j.gagnant = true; }
  }
  m.fini = true; dire(m, { k: "fin", s: rang[0]?.id });
}
