/**
 * Les épreuves d'une campagne : ce qu'on a le droit de commencer, combien de questions, et ce
 * que le résultat change. Un duel attend la réponse de l'autre ; le reste se règle tout de suite.
 */
import type { Difficulty, Rng } from "../../../rng";
import { RuleError, botScore, levelOf } from "../../moteur";
import { allianceDe } from "./alliances";
import { HEURE, abrite, accord, auRepos, camp, capturer, captif, depenser, difficulteC, dire, duCamp, enJeu, evenement, fermee, gagner, loisEnCours, ouvert, peutAller, points, porte, presents, qui, relieC, seuilC, sontAllies, titre, treve, vautC, type Defi, type Essai, type Joueur, type Monde, type Reponses, type Zone } from "./campagne";
import { actives } from "./lois";
import { AFFRONTEMENTS, EPREUVES, HANDICAPS, type Affrontement, type Epreuve, type Handicap } from "./noms";
import { atteintC, noter } from "./objectifs";
import { HANDICAP, duel, gain, reussi, tenue, type Reponse } from "./points";

export type Demande = { sorte: Epreuve; contre?: string; vers?: number; handicap?: Handicap; matiere?: string; mission?: string; /** Répondre à un duel reçu, ou rejoindre celui de son alliance. */ defi?: string };
/** Ce que le joueur a sous la main : matières de sa classe, et difficulté choisie pour la campagne. */
export type Moyens = { matieres: string[]; base: Difficulty };
export type Plan = { sorte: Epreuve; zone: number; defi: string | null; cote: 0 | 1; cfg: Essai["cfg"]; difficultes: Difficulty[]; matieres: (string | null)[]; cout: number };

const moyenne = (l: Reponses[]): Reponse => ({ score: l.reduce((a, x) => a + x.score, 0) / Math.max(1, l.length), force: l.reduce((a, x) => a + x.force, 0) / Math.max(1, l.length) });
const temps = (l: Reponses[]) => l.reduce((a, x) => a + x.ms, 0);
const juste = (x: Reponses) => x.score >= 0.6;
const de = (raw: unknown, k: string): unknown => (typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>)[k] : undefined);

/** Peut-on défier cette personne ? Lève un refus nommé sinon. */
export function peutDefier(m: Monde, j: Joueur, o: Joueur, t: number): void {
  if (o.id === j.id) throw new RuleError("soi-meme"); if (o.statut !== "ACTIF" || o.zone !== j.zone) throw new RuleError("autre-colonie");
  if (treve(m, j.zone!)) throw new RuleError("treve"); if (sontAllies(m, j.id, o.id)) throw new RuleError("allie-protege"); if (accord(m, "treve", j.id, o.id, t)) throw new RuleError("accord-treve");
  if (auRepos(m, o, t)) throw new RuleError("au-repos"); if (captif(o, t)) throw new RuleError("deja-captif");
  const jour = m.defis.filter((d) => d.sorte !== "embuscade" && t - d.le < 24 * HEURE);
  if (jour.filter((d) => d.par === j.id && d.contre === o.id).length >= m.g.protection.memes) throw new RuleError("deja-defie");
  if (jour.filter((d) => d.contre === o.id).length >= m.g.protection.subis) throw new RuleError("trop-defie");
}

/** Contrôle une demande et dit les questions à tirer. N'enlève l'élan qu'à la fin : un refus ne coûte rien. */
export function commencer(m: Monde, id: string, raw: unknown, mo: Moyens, t: number, r: Rng): Plan {
  const j = qui(m, id), sorte = de(raw, "sorte") as Epreuve; if (m.fini) throw new RuleError("campagne-finie"); if (j.statut !== "ACTIF") throw new RuleError("pas-inscrit"); if (!EPREUVES.includes(sorte)) throw new RuleError("invalide");
  const pris = captif(j, t); if (sorte === "evasion" ? !pris : pris) throw new RuleError(pris ? "captif" : "pas-captif");
  const plan: Plan = { sorte, zone: j.zone ?? 0, defi: null, cote: 0, cfg: {}, difficultes: [], matieres: [], cout: m.g.couts[sorte] };
  if (sorte === "aller") {
    const to = de(raw, "vers"); if (typeof to !== "number" || !m.zones[to] || to === j.zone) throw new RuleError("invalide");
    if (fermee(m.zones[to]!, t) || (j.zone !== null && !relieC(m, j.zone, to))) throw new RuleError("barriere-fermee"); if (!peutAller(m, j, to, t)) throw new RuleError("seuil-colonie"); plan.cfg.vers = to; plan.zone = to; if (j.zone === null) plan.cout = 0;
  } else if (j.zone === null) throw new RuleError("sans-colonie");
  const z = m.zones[plan.zone]!; if (sorte !== "aller" && sorte !== "evasion" && fermee(z, t)) throw new RuleError("barriere-fermee");
  if ((AFFRONTEMENTS as readonly string[]).includes(sorte) && !ouvert(m, sorte as Affrontement)) throw new RuleError("epreuve-fermee");
  if (sorte === "duel" || sorte === "equipe") {
    const defi = de(raw, "defi");
    if (defi !== undefined) {
      const d = m.defis.find((x) => x.id === defi && x.statut === "OUVERT" && x.fin > t && x.sorte === sorte); if (!d) throw new RuleError("defi-fini");
      if (d.contre === id || (sorte === "equipe" && sontAllies(m, d.contre!, id) && d.zone === j.zone)) { plan.cote = 1; if (d.defense.includes(id)) throw new RuleError("deja-repondu"); plan.cout = 0; }
      else if (sorte === "equipe" && sontAllies(m, d.par, id) && d.zone === j.zone) { if (d.attaque.includes(id)) throw new RuleError("deja-repondu"); } else throw new RuleError("invalide");
      plan.defi = d.id; plan.cfg.contre = plan.cote ? d.par : d.contre!; plan.zone = d.zone;
    } else {
      const on = de(raw, "contre"); if (typeof on !== "string" || !m.gens.has(on)) throw new RuleError("invalide"); peutDefier(m, j, qui(m, on), t);
      if (sorte === "equipe" && !allianceDe(enJeu(m), id)?.membres.some((k) => k !== id && qui(m, k).zone === j.zone && qui(m, k).statut === "ACTIF")) throw new RuleError("sans-allie"); plan.cfg.contre = on;
    }
  }
  if (sorte === "capture" && (!z.relique || j.relique)) throw new RuleError("relique-prise");
  if (sorte === "embuscade" && m.defis.some((d) => d.sorte === "embuscade" && d.par === id && d.statut === "OUVERT")) throw new RuleError("deja-un-piege");
  if (sorte === "conditions") { const h = de(raw, "handicap"); if (!HANDICAPS.includes(h as Handicap)) throw new RuleError("invalide"); plan.cfg.handicap = h as string; }
  if (sorte === "roi" && (!m.roi || m.roi.vie <= 0)) throw new RuleError("finale-fermee");
  if (sorte === "chantier" || sorte === "enquete" || sorte === "sauvetage") {
    const x = m.missions.find((k) => k.id === de(raw, "mission") && k.sorte === sorte); if (!x || x.statut !== "OUVERTE" || x.zone !== j.zone) throw new RuleError("mission-finie");
    if (sorte === "enquete" && x.faits.includes(id)) throw new RuleError("deja-repondu"); if (sorte === "sauvetage" && !presents(m, x.zone).some((k) => captif(k, t))) throw new RuleError("personne-a-sauver"); plan.cfg.mission = x.id;
  }
  // matières : celles de la colonie d'abord, si la classe en a ; le joueur peut en choisir une
  const ici = z.matieres.filter((x) => mo.matieres.includes(x)), all = ici.length ? ici : mo.matieres, want = de(raw, "matiere"); if (!all.length) throw new RuleError("sans-matiere");
  if (want !== undefined && want !== null) { if (typeof want !== "string" || !all.includes(want)) throw new RuleError("matiere-absente"); plan.cfg.matiere = want; }
  const mix = r.shuffle(all), melange = sorte === "mosaique" || sorte === "enquete" || sorte === "chantier" || sorte === "roi" || sorte === "survie", n = sorte === "mosaique" ? Math.max(2, Math.min(m.g.questions.mosaique, all.length)) : m.g.questions[sorte], d = difficulteC(m, plan.zone, mo.base);
  plan.matieres = Array.from({ length: n }, (_, i) => (melange ? mix[i % mix.length]! : plan.cfg.matiere ?? mix[0]!)); if (sorte === "aller" || sorte === "evasion") plan.matieres = plan.matieres.map(() => null);
  plan.difficultes = Array.from({ length: n }, (_, i): Difficulty => (sorte === "aller" || sorte === "evasion" ? levelOf(mo.base - 1) : sorte === "defense" ? levelOf(i + 1) : sorte === "survie" ? levelOf(d - 1 + Math.floor(i / 3)) : plan.cfg.handicap && HANDICAP[plan.cfg.handicap as Handicap].dur ? levelOf(d + 1) : d));
  depenser(m, j, plan.cout, t); j.vuLe = t; j.stats.actions++; if (sorte === "duel" || sorte === "equipe" || sorte === "embuscade") j.abri = null; // qui attaque sort de son abri
  titre(m, j, "premier-pas"); return plan;
}

/** Faut-il une question de plus ? La survie s'arrête à deux erreurs, ou quand on le décide. */
export const encore = (e: Essai): boolean => (e.sorte === "survie" ? e.rep.filter((x) => !juste(x)).length < 2 && e.rep.length < e.difficultes.length : e.rep.length < e.difficultes.length);

/** L'essai est fini : ses effets. `t` : maintenant. */
export function finir(m: Monde, e: Essai, t: number, r: Rng): void {
  const j = qui(m, e.par), z = m.zones[e.zone]!, rep = moyenne(e.rep), ok = e.statut !== "ABANDON" && reussi(rep), d = e.difficultes[0] ?? 1; if (e.statut === "ENCOURS") e.statut = "FINI";
  if (e.rep.some(juste)) j.stats.bon = Math.max(1, m.jour); j.vuLe = t; j.stats.reponses += e.rep.length; j.stats.justes += e.rep.filter(juste).length; e.rep.forEach((x, i) => { if (juste(x) && e.matieres[i]) noter(j.c.matieres, e.matieres[i]!); });
  const won = (k: Affrontement, n: number) => { const got = gagner(m, j.id, n, k, t); noter(j.c.gagnes, k); dire(m, { k, s: j.id, z: e.zone, n: got }); }, rate = () => dire(m, { k: "rate", s: j.id, z: e.zone, x: e.sorte, to: [j.id] });
  switch (e.sorte) {
    // qui rate n'attaque pas : le défi ne part même pas
    case "duel": case "equipe": if (!e.cote && !ok) { rate(); if (e.defi) m.defis.find((x) => x.id === e.defi)?.attaque.push(j.id); break; } jouerDefi(m, e, t); break;
    case "mission": {
      if (!ok) { rate(); break; } let n = gain(m.g, "mission", d, rep) * (actives(loisEnCours(m), "mission").some((l) => l.v.a === e.zone) ? 1.5 : 1); const ev = evenement(m); if (ev?.sorte === "offrande" && ev.zone === e.zone && !ev.pris) { ev.pris = true; n += 15; dire(m, { k: "offrande", s: j.id, z: e.zone, n: 15 }); }
      j.stats.missions++; dire(m, { k: "mission", s: j.id, z: e.zone, n: gagner(m, j.id, Math.round(n), "mission", t) }); break;
    }
    case "territoire": { if (!ok) { rate(); break; } const c = porte(m, j.id) ? camp(m, j.id) : `j:${j.id}`; z.marques[c] = (z.marques[c] ?? 0) + (j.profil === "batisseur" ? 2 : 1); won("territoire", gain(m.g, "territoire", d, rep, { profil: j.profil })); tenir(m, e.zone); break; }
    case "defense": if (ok) { j.abri = t + m.g.protection.abri * HEURE; won("defense", gain(m.g, "defense", levelOf(d + 1), rep)); } else rate(); break;
    case "mosaique": if (ok) won("mosaique", gain(m.g, "mosaique", d, rep, { profil: j.profil })); else rate(); break;
    case "survie": {
      // chaque réussite de suite vaut plus que la précédente ; une erreur ramène au début, sans rien reprendre
      let n = 0, k = 0; e.rep.forEach((x, i) => { if (juste(x)) n += gain(m.g, "survie", e.difficultes[i]!, x) * 0.4 * Math.min(2, 1 + 0.2 * k++); else k = 0; }); n = Math.round(n);
      if (n) won("survie", n); else rate(); break;
    }
    case "conditions": {
      const h = e.cfg.handicap as Handicap, tenu = tenue(h, rep) && (!HANDICAP[h].net || e.rep.every((x) => x.force >= x.score)); if (tenu) won("conditions", gain(m.g, "conditions", d, rep, { profil: j.profil, fois: HANDICAP[h].fois }));
      else dire(m, { k: "conditions-ratees", s: j.id, z: e.zone, to: [j.id] }); break;
    }
    case "embuscade": if (ok) { m.defis.push({ id: m.uid(), sorte: "embuscade", zone: e.zone, par: j.id, contre: null, fin: t + 7 * 24 * HEURE, statut: "OUVERT", attaque: [j.id], defense: [], issue: null, le: t }); dire(m, { k: "piege", s: j.id, z: e.zone, to: [j.id, ...(allianceDe(enJeu(m), j.id)?.membres ?? [])] }); } else rate(); break;
    case "capture": if (!ok) { rate(); break; } if (!z.relique || j.relique) { dire(m, { k: "trop-tard", s: j.id, z: e.zone, to: [j.id] }); break; } z.relique = false; j.relique = true; won("capture", m.g.gains.capture); break;
    case "aller": {
      const to = e.cfg.vers!; if (!ok) { dire(m, { k: "barriere", s: j.id, z: to, to: [j.id] }); break; } if (fermee(m.zones[to]!, t) || (j.zone !== null && j.points < seuilC(m, to))) { dire(m, { k: "barriere", s: j.id, z: to, to: [j.id] }); break; }
      j.zone = to; j.stats.passages++; noter(j.c.colonies, to); dire(m, { k: "franchit", s: j.id, z: to }); piege(m, j, to, t); break;
    }
    case "evasion": if (ok) { j.captif = null; j.stats.evasions++; dire(m, { k: "evasion", s: j.id, z: e.zone }); } else rate(); break;
    case "roi": { if (!m.roi) break; const n = Math.min(m.roi.vie, Math.round(e.rep.reduce((a, x) => a + (juste(x) ? 10 * x.force : 0), 0))); m.roi.vie -= n; j.stats.roi += n; if (n) dire(m, { k: "coup-au-roi", s: j.id, n }); if (ok) gagner(m, j.id, gain(m.g, "mission", d, rep), "roi", t); if (!m.roi.vie && n) { dire(m, { k: "roi-tombe", s: j.id }); for (const x of m.gens.values()) if (x.stats.roi > 0) titre(m, x, "vainqueur-du-roi"); } break; }
    case "chantier": case "enquete": case "sauvetage": mission(m, j, e, rep, ok, t, r); break;
  }
  objectif(m, j, t);
}

function mission(m: Monde, j: Joueur, e: Essai, rep: Reponse, ok: boolean, t: number, r: Rng): void {
  const x = m.missions.find((k) => k.id === e.cfg.mission); if (!ok) { dire(m, { k: "rate", s: j.id, z: e.zone, x: e.sorte, to: [j.id] }); return; }
  const d = e.difficultes[0]!, base = gain(m.g, "mission", d, rep); j.stats.missions++;
  if (e.sorte === "enquete") { x?.faits.push(j.id); dire(m, { k: "enquete", s: j.id, z: e.zone, n: gagner(m, j.id, Math.round(base * 1.5), "enquete", t) }); return; }
  if (e.sorte === "sauvetage") {
    const pris = presents(m, e.zone).filter((k) => captif(k, t) && k.id !== j.id), qui_ = pris.find((k) => sontAllies(m, k.id, j.id)) ?? (pris.length ? r.pick(pris) : null); const n = gagner(m, j.id, base, "sauvetage", t);
    if (qui_) { qui_.captif = null; x?.faits.push(j.id); dire(m, { k: "sauvetage", s: j.id, o: qui_.id, z: e.zone, n }); } if (x && !presents(m, e.zone).some((k) => captif(k, t))) x.statut = "REUSSIE"; return;
  }
  dire(m, { k: "chantier", s: j.id, z: e.zone, n: gagner(m, j.id, base, "chantier", t) }); if (!x || x.statut !== "OUVERTE") return; x.faits.push(j.id);
  if (x.faits.length >= x.besoin) { x.statut = "REUSSIE"; for (const k of new Set(x.faits)) points(m, k, m.g.missions.prime, "chantier-fini"); dire(m, { k: "chantier-fini", z: e.zone, n: m.g.missions.prime }); }
}

/** Qui tient la colonie : la marque la plus forte. À égalité, celui qui tenait garde. */
export function tenir(m: Monde, i: number): void {
  const z: Zone = m.zones[i]!; for (const k of Object.keys(z.marques)) if (!duCamp(m, k).length || z.marques[k]! <= 0) delete z.marques[k];
  const top = Object.entries(z.marques).sort((a, b) => b[1] - a[1]), now = top.length && (top.length < 2 || top[0]![1] > top[1]![1]) ? top[0]![0] : z.tenue && z.marques[z.tenue] ? z.tenue : null; if (now === z.tenue) return; z.tenue = now;
  if (now) { const l = duCamp(m, now); dire(m, { k: "tenue", s: l[0], z: i }); for (const k of l) titre(m, qui(m, k), "maitre-de-colonie"); }
}
/** Un piège attend le premier passant qui n'est ni son auteur, ni un allié, ni un éclaireur. */
function piege(m: Monde, j: Joueur, zone: number, t: number): void {
  const d = m.defis.find((x) => x.sorte === "embuscade" && x.statut === "OUVERT" && x.zone === zone && x.fin > t && x.par !== j.id && !sontAllies(m, x.par, j.id)); if (!d || j.profil === "eclaireur") return;
  d.statut = "RESOLU"; d.contre = j.id; const perdu = -points(m, j.id, -Math.round(vautC(m, j) / 2), "embuscade", d.par), n = gagner(m, d.par, m.g.gains.embuscade, "embuscade", t, j.id); d.issue = { gagne: 0, points: n }; const a = qui(m, d.par); noter(a.c.gagnes, "embuscade"); a.stats.captures++; capturer(m, j, t); dire(m, { k: "embuscade", s: d.par, o: j.id, z: zone, n: perdu });
}

/** Une moitié de duel vient d'être jouée : on ouvre le défi, ou on le règle si l'autre a répondu. */
function jouerDefi(m: Monde, e: Essai, t: number): void {
  let d = m.defis.find((x) => x.id === e.defi);
  if (!d) {
    const o = qui(m, e.cfg.contre!); d = { id: e.defi ?? m.uid(), sorte: e.sorte as "duel" | "equipe", zone: e.zone, par: e.par, contre: o.id, fin: t + m.g.protection.reponse * HEURE, statut: "OUVERT", attaque: [], defense: [], issue: null, le: t }; e.defi = d.id; m.defis.push(d); piege(m, qui(m, e.par), e.zone, t);
    if (abrite(o, t)) { d.statut = "RESOLU"; d.attaque.push(e.par); d.issue = { gagne: null, points: 0 }; o.c.duelsJoues++; dire(m, { k: "pare", s: o.id, o: e.par, z: e.zone }); return; }
    dire(m, { k: "defi", s: e.par, o: o.id, z: e.zone, x: e.sorte, to: [e.par, o.id, ...(e.sorte === "equipe" ? [...duCamp(m, camp(m, e.par)), ...duCamp(m, camp(m, o.id))] : [])] });
  }
  if (d.statut === "OUVERT") (e.cote ? d.defense : d.attaque).push(e.par);
}
/** Tous ceux qui pouvaient jouer l'ont fait : on peut comparer. */
export function complet(m: Monde, d: Defi, t: number): boolean {
  if (d.sorte === "duel") return d.attaque.length > 0 && d.defense.length > 0; const peut = (c: string) => duCamp(m, camp(m, c)).filter((k) => { const j = qui(m, k); return j.zone === d.zone && j.statut === "ACTIF" && !auRepos(m, j, t); });
  return peut(d.par).every((k) => d.attaque.includes(k)) && d.contre !== null && d.defense.includes(d.contre) && peut(d.contre).every((k) => d.defense.includes(k));
}
/** Règle un duel. `essais` : tous ceux de ce défi. Un absent ne perd rien : l'attaquant a juste de quoi ne pas être venu pour rien. */
export function regler(m: Monde, d: Defi, essais: Essai[], t: number): void {
  if (d.statut !== "OUVERT" || d.sorte === "embuscade") return; const of = (c: 0 | 1) => essais.filter((e) => e.defi === d.id && e.cote === c && e.statut === "FINI"), de_ = (l: Essai[]) => l.filter((e) => reussi(moyenne(e.rep)) && (!qui(m, e.par).guerrier || !l.some((x) => !qui(m, x.par).guerrier) || l.some((x) => !qui(m, x.par).guerrier && reussi(moyenne(x.rep))))), tousA = of(0), tousB = of(1), A = de_(tousA), B = de_(tousB), a = qui(m, d.par), b = qui(m, d.contre!); d.statut = "RESOLU";
  if (!A.length) { d.statut = "EXPIRE"; return; }
  if (!tousB.length) { d.statut = "EXPIRE"; for (const e of A) gagner(m, e.par, Math.round(m.g.gains.duel / 2), "absent", t, b.id); d.issue = { gagne: null, points: 0 }; dire(m, { k: "absent", s: a.id, o: b.id, z: d.zone, to: [a.id, b.id] }); return; }
  // une équipe se compare à une autre : la moyenne des siens, un peu relevée par le nombre
  const force = (l: Essai[]) => { if (!l.length) return { score: 0, force: 0 }; const x = l.map((e) => moyenne(e.rep)), n = x.length, c = (k: "score" | "force") => Math.min(1, (x.reduce((s, y) => s + y[k], 0) / n) * (1 + 0.08 * (n - 1))); return { score: c("score"), force: c("force") }; }, vite = (l: Essai[]) => l.reduce((s, e) => s + temps(e.rep), 0) / Math.max(1, l.length);
  const x = duel(m.g, { rep: force(A), valeur: vautC(m, a), points: a.points, profil: a.profil, vite: vite(A) }, { rep: force(B), valeur: vautC(m, b), points: b.points, profil: b.profil, vite: vite(B) }), fois = evenement(m)?.sorte === "eclipse" ? 1.5 : 1;
  for (const e of [...tousA, ...tousB]) { const k = qui(m, e.par); k.stats.duels++; k.c.duelsJoues++; }
  if (x.gagne === null) { d.issue = { gagne: null, points: 0 }; for (const e of [...A, ...B]) if (x.points[0]) gagner(m, e.par, x.points[0], "egalite", t); dire(m, { k: "egalite", s: a.id, o: b.id, z: d.zone }); for (const e of [...A, ...B]) objectif(m, qui(m, e.par), t); return; }
  const W = x.gagne ? B : A, L = x.gagne ? tousA : tousB, win = x.gagne ? b : a, lose = x.gagne ? a : b, pris = Math.round((Math.max(...x.points) * fois) / Math.sqrt(W.length)); let n = 0;
  for (const e of W) { const k = qui(m, e.par), got = gagner(m, k.id, pris, d.sorte, t, lose.id); if (k.id === win.id) n = got; k.stats.gagnes++; noter(k.c.gagnes, d.sorte); if (d.sorte === "equipe" && k.id !== win.id) titre(m, k, "bras-droit"); }
  for (const e of L) qui(m, e.par).c.duelsPerdus++; points(m, lose.id, Math.min(...x.points), d.sorte, win.id); d.issue = { gagne: x.gagne, points: n };
  if (lose.relique && !win.relique) { lose.relique = false; win.relique = true; dire(m, { k: "relique-volee", s: win.id, o: lose.id, z: d.zone }); }
  dire(m, { k: d.sorte === "equipe" ? "duel-equipe" : "duel", s: win.id, o: lose.id, z: d.zone, n });
  if (d.sorte === "equipe" && x.gagne === 0) { capturer(m, lose, t); win.stats.captures++; dire(m, { k: "capture-joueur", s: win.id, o: lose.id, z: d.zone }); }
  for (const e of [...A, ...B]) objectif(m, qui(m, e.par), t); if (win.stats.gagnes >= 10 && !win.c.duelsPerdus) titre(m, win, "insaisissable");
}
/** L'objectif secret se paie dès qu'il est atteint, sauf ceux qu'on peut encore perdre : ils attendent la fin. */
export function objectif(m: Monde, j: Joueur, t: number, fin = false): void {
  if (j.objectifFait || (!fin && (j.objectif === "fidele" || j.objectif === "invaincu")) || !atteintC(j.objectif, j.c, m.zones.length)) return; j.objectifFait = true; dire(m, { k: "objectif", s: j.id, n: points(m, j.id, m.g.objectif, "objectif"), to: [j.id] });
}

// ───────── les guerriers de l'arène ─────────

/** Un essai joué par un guerrier, d'un coup : la même loi que pour tous, avec son niveau. */
export function jouerGuerrier(m: Monde, j: Joueur, raw: Demande, base: Difficulty, t: number, r: Rng): Essai | null {
  let p: Plan; try { p = commencer(m, j.id, raw, { matieres: ["ARENE"], base }, t, r); } catch (e) { if (e instanceof RuleError) return null; throw e; }
  const e: Essai = { id: m.uid(), par: j.id, sorte: p.sorte, zone: p.zone, defi: p.defi, cote: p.cote, cfg: p.cfg, difficultes: p.difficultes, matieres: p.matieres.map(() => null), rep: [], statut: "ENCOURS", le: t };
  while (encore(e)) { const s = botScore(j.niveau, e.difficultes[e.rep.length]!, r); e.rep.push({ score: s, force: s, ms: 20_000 + r.int(0, 40_000) }); if (e.sorte === "survie" && e.rep.filter((x) => !juste(x)).length === 1 && r.next() < 0.7) break; }
  finir(m, e, t, r); return e;
}
