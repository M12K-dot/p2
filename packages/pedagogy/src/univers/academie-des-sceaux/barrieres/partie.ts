/**
 * La Loi des Barrières, partie rapide (survie stratégique, chacun pour soi, alliances permises).
 *
 * Quatre colonies fermées par des barrières. À chaque manche on agit là où l'on est : duel, mission,
 * territoire, défense… ou l'on passe une barrière. À côté de l'action, sans question : inviter,
 * accepter, rompre, donner, et, à cent points, écrire une règle qui vaut pour tout le monde.
 * Dépenser ses points n'efface pas son rang : la loi se paie sur ce qu'on a gagné, pas sur sa place.
 */
import { z } from "zod";
import { Rng, type Difficulty } from "../../../rng";
import { RuleError, asIndex, clone, drawTopics, field, levelOf, type Engine, type Ev, type Move, type Outcome, type Topic } from "../../moteur";
import { alone } from "../souffle";
import { allianceDe, allies, conclure, partage, peutInviter, rompre, type Alliance, type Offre } from "./alliances";
import { parGroupe } from "./classements";
import { controler, actives, proposer, type LoiActive, type Contexte, type Valeurs } from "./lois";
import { AFFRONTEMENTS, COLONIES, EVENEMENTS, HANDICAPS, LOIS, OBJECTIFS, PROFILS, type Acte, type Affrontement, type Colonie, type Evenement, type Handicap, type Loi, type Objectif, type Profil } from "./noms";
import { CIBLE, atteint, avancee, compteurs, noter, type Compteurs } from "./objectifs";
import { HANDICAP, conditions, duel, gain, part, reussi, valeur, type Reponse } from "./points";
import { Reglages } from "./reglages";

export const BarrieresRules = z.object({
  rounds: z.int().min(8).max(20).default(13), shortRounds: z.int().min(6).max(14).default(9), colonies: z.int().min(3).max(6).default(4), /** Multiplie les gains de la campagne. */ rythme: z.number().min(0.5).max(4).default(1.7), /** Prix d'une règle, par rapport à la campagne. */ prix: z.number().min(0.3).max(3).default(1),
  objectif: z.int().min(0).max(100).default(25), relique: z.int().min(0).max(20).default(4), territoire: z.int().min(0).max(20).default(3), evenement: z.int().min(2).max(8).default(3),
});
type R = z.infer<typeof BarrieresRules>;
type Zone = { code: Colonie; difficulte: Difficulty; seuil: number; topics: Topic[]; fermee: boolean; relique: boolean; /** Réussites de territoire, par camp : `a3` une alliance, `j2` un joueur. */ prises: Record<string, number>; tenue: string | null };
type Joueur = { profil: Profil; objectif: Objectif; colonie: number; points: number; depense: number; serie: number; cagnotte: number; relique: boolean; c: Compteurs; ecrites: number };
type Alerte = { k: Evenement; colonie: number };
export type BarrieresState = { r: R; g: Reglages; variant: string; base: Difficulty; round: number; rounds: number; zones: Zone[]; /** Places tenues par un guerrier de l'arène. */ guerriers: boolean[]; joueurs: Joueur[]; alliances: Alliance[]; offres: Offre[]; lois: LoiActive[]; pieges: { par: number; colonie: number }[]; evenement: Alerte | null; annonce: Alerte | null };
export type Politique = { k: "inviter" | "accepter"; on: number } | { k: "rompre" };
export type BarrieresChoice = { act: Acte; on?: number; to?: number; handicap?: Handicap; pol?: Politique; loi?: { code: Loi; v: Valeurs }; don?: { to: number; n: number } };
export type BarrieresView = {
  round: number; rounds: number;
  zones: { code: Colonie; difficulte: number; seuil: number; topic: string; subject: string; fermee: boolean; relique: boolean; tenue: { alliance: number | null; joueur: number | null } | null; forces: number; /** Peut-on y aller maintenant ? */ passage: boolean; piege: boolean; mission: boolean; treve: boolean }[];
  joueurs: { colonie: number; /** null : on ne le sait pas. */ points: number | null; valeur: number | null; profil: Profil | null; alliance: number | null; relique: boolean }[];
  ouverts: Affrontement[]; lois: { code: Loi; v: Valeurs; par: number; reste: number | null }[]; offres: { de: number; a: number }[]; membres: number; /** Points perdus par qui rompt. */ rupture: number;
  evenement: Alerte | null; annonce: Alerte | null;
  moi: { colonie: number; points: number; dispo: number; profil: Profil; objectif: Objectif; fait: number; cible: number; serie: number; cagnotte: number; relique: boolean; prix: Record<Loi, number>; don: number } | null;
};

const cercle = (n: number, a: number, b: number) => a !== b && ((a + 1) % n === b || (b + 1) % n === a);
const relie = (s: BarrieresState, a: number, b: number) => cercle(s.zones.length, a, b) || actives(s.lois, "passage").some((l) => (l.v.a === a && l.v.b === b) || (l.v.a === b && l.v.b === a));
const seuilDe = (s: BarrieresState, z: number) => actives(s.lois, "seuil").find((l) => l.v.a === z)?.v.n ?? s.zones[z]!.seuil;
const ouvert = (s: BarrieresState, k: Affrontement) => s.g.ouverts.includes(k) || actives(s.lois, "epreuves").some((l) => l.v.epreuve === k);
const treve = (s: BarrieresState, z: number) => s.evenement?.k === "calme" || actives(s.lois, "treve").some((l) => l.v.a === z);
const camp = (s: BarrieresState, i: number) => { const a = allianceDe(s.alliances, i); return a ? `a${a.id}` : `j${i}`; };
const duCamp = (s: BarrieresState, c: string) => (c[0] === "a" ? s.alliances.find((x) => x.id === Number(c.slice(1)))?.membres ?? [] : [Number(c.slice(1))]);
const meneur = (s: BarrieresState) => { const top = Math.max(...s.joueurs.map((j) => j.points)); return top > 0 ? s.joueurs.findIndex((j) => j.points === top) : -1; };
/** Le rang monte avec les points : battre celui qui mène rapporte plus. */
const vaut = (s: BarrieresState, i: number) => { const j = s.joueurs[i]!, first = i === meneur(s) && (s.evenement?.k === "chasse" || actives(s.lois, "prime").length > 0); return valeur(s.g, { rang: Math.floor(j.points / 30), profil: j.profil }, first); };
const dispo = (j: Joueur) => Math.max(0, j.points - j.depense);
const diff = (s: BarrieresState, z: number): Difficulty => levelOf(Math.round((s.base + s.zones[z]!.difficulte) / 2));
const sujet = (s: BarrieresState, z: number) => { const t = s.zones[z]!.topics; return t[(s.round - 1) % t.length]!; };
const contexte = (s: BarrieresState, i: number): Contexte => ({ reglages: s.g, actives: s.lois, colonies: s.zones.length, relie: (a, b) => relie(s, a, b), dispo: dispo(s.joueurs[i]!), sommet: Math.max(...s.joueurs.map((j) => j.points)), reste: s.rounds - s.round, tard: 2, remise: s.joueurs[i]!.profil === "negociateur" ? 20 : 0 });
const passe = (s: BarrieresState, i: number, to: number) => relie(s, s.joueurs[i]!.colonie, to) && !s.zones[to]!.fermee && s.joueurs[i]!.points >= seuilDe(s, to);

function verifier(s: BarrieresState, i: number, raw: unknown): BarrieresChoice {
  const j = s.joueurs[i]!, act = field(raw, "act") as Acte, out: BarrieresChoice = { act }, n = s.joueurs.length;
  if (act !== "mission" && act !== "aller" && !AFFRONTEMENTS.includes(act)) throw new RuleError("invalide");
  const pol = field(raw, "pol"); let rompt = false;
  if (pol) {
    const k = field(pol, "k");
    if (k === "rompre") { if (!allianceDe(s.alliances, i)) throw new RuleError("sans-alliance"); out.pol = { k }; rompt = true; }
    else if (k === "inviter" || k === "accepter") {
      const on = asIndex(field(pol, "on"), n), no = peutInviter(s.alliances, i, on, s.g.alliances.membres); if (no) throw new RuleError(no);
      if (k === "accepter" && !s.offres.some((o) => o.de === on && o.a === i)) throw new RuleError("offre-absente"); out.pol = { k, on };
    } else throw new RuleError("invalide");
  }
  if (act === "aller") {
    const to = asIndex(field(raw, "to"), s.zones.length); if (!relie(s, j.colonie, to) || s.zones[to]!.fermee) throw new RuleError("barriere-fermee"); if (j.points < seuilDe(s, to)) throw new RuleError("seuil-colonie"); out.to = to;
  } else if (act !== "mission" && !ouvert(s, act)) throw new RuleError("epreuve-fermee");
  if (act === "duel" || act === "equipe") {
    const on = asIndex(field(raw, "on"), n); if (on === i) throw new RuleError("soi-meme"); if (s.joueurs[on]!.colonie !== j.colonie) throw new RuleError("autre-colonie"); if (treve(s, j.colonie)) throw new RuleError("treve");
    if (allies(s.alliances, i, on) && !rompt) throw new RuleError("allie-protege"); if (act === "equipe" && (rompt || !allianceDe(s.alliances, i))) throw new RuleError("sans-allie"); out.on = on;
  }
  if (act === "capture" && (!s.zones[j.colonie]!.relique || j.relique)) throw new RuleError("relique-prise");
  if (act === "conditions") { const h = field(raw, "handicap"); if (!HANDICAPS.includes(h as Handicap)) throw new RuleError("invalide"); out.handicap = h as Handicap; }
  const loi = field(raw, "loi"), don = field(raw, "don");
  if (loi) { const c = controler(field(loi, "code"), field(loi, "v"), contexte(s, i)); if (!c.ok) throw new RuleError(c.refus); out.loi = { code: c.code, v: c.v }; }
  if (don) { const max = actives(s.lois, "transfert")[0]?.v.n ?? 0, to = asIndex(field(don, "to"), n), q = field(don, "n"); if (!max) throw new RuleError("don-ferme"); if (to === i) throw new RuleError("soi-meme"); if (typeof q !== "number" || !Number.isInteger(q) || q < 1 || q > max || q > dispo(j) - (out.loi ? contexteCout(s, i, out.loi.code) : 0)) throw new RuleError("don-trop-grand"); out.don = { to, n: q }; }
  return out;
}
const contexteCout = (s: BarrieresState, i: number, code: Loi) => Math.max(0, s.g.lois[code].cout - (contexte(s, i).remise ?? 0));

export const barrieres: Engine<BarrieresState, BarrieresChoice, BarrieresView, R> = {
  rules: BarrieresRules, variants: ["barrieres", "brouillard"], seats: { min: 2, max: 40, fill: 9 }, teams: 0,
  setup(o) {
    const r = new Rng(o.seed), n = o.seats.length, k = Math.min(6, Math.max(o.rules.colonies, Math.round(n / 2.5))), g = Reglages.parse({ objectif: o.rules.objectif });
    for (const x of Object.keys(g.gains) as (keyof typeof g.gains)[]) g.gains[x] = Math.round(g.gains[x] * o.rules.rythme); for (const x of ["base", "rang", "max"] as const) g.valeur[x] = Math.round(g.valeur[x] * o.rules.rythme);
    // deux affrontements restent fermés, jamais les mêmes : une règle peut les ouvrir
    const fermes = r.shuffle(["embuscade", "survie", "conditions", "mosaique", "equipe"] as const).slice(0, 2); g.ouverts = AFFRONTEMENTS.filter((x) => !(fermes as readonly string[]).includes(x));
    for (const x of LOIS) g.lois[x].cout = Math.round(g.lois[x].cout * o.rules.prix);
    const topics = drawTopics(o.topics, k * 3, r), codes = r.shuffle(COLONIES).slice(0, k), hard = r.int(0, k - 1), rounds = o.short ? o.rules.shortRounds : o.rules.rounds;
    const s: BarrieresState = {
      r: o.rules, g, variant: o.variant, base: o.difficulty, round: 1, rounds, alliances: [], offres: [], lois: [], pieges: [], evenement: null, annonce: null, guerriers: o.seats.map((x) => x.bot),
      zones: codes.map((code, i) => ({ code, difficulte: i === hard ? 3 : ((1 + (i % 2)) as Difficulty), seuil: i === hard ? 40 : 0, topics: [0, 1, 2].map((q) => topics[i + q * k]!), fermee: false, relique: true, prises: {}, tenue: null })), joueurs: [],
    };
    const profils = r.shuffle(PROFILS), objectifs = r.shuffle(OBJECTIFS.filter((x) => x !== "polymathe" || new Set(topics.map((t) => t.subject)).size >= CIBLE.polymathe)), start = codes.map((_, i) => i).filter((i) => i !== hard);
    // on entre à plusieurs dans chaque colonie : personne ne commence seul face à rien
    const order = r.shuffle(o.seats.map((_, i) => i)); s.joueurs = o.seats.map((_, i) => { const c = start[order.indexOf(i) % start.length]!; return { profil: profils[i % profils.length]!, objectif: objectifs[(i * 5 + 2) % objectifs.length]!, colonie: c, points: 0, depense: 0, serie: 0, cagnotte: 0, relique: false, c: compteurs(c), ecrites: 0 }; });
    s.annonce = alerte(s, r); return s;
  },
  clock: (s) => ({ round: s.round, rounds: s.rounds }),
  // chacun marque pour soi ; dans une alliance, `porte` retient le guerrier dont aucun allié élève n'a réussi
  camp: () => null,
  active: () => true,
  check: verifier,
  demand(s, i, c) {
    const z = s.joueurs[i]!.colonie, d = diff(s, z);
    if (c.act === "aller") return { topic: null, difficulty: levelOf(s.base - 1) };
    if (c.act === "mosaique") return { topic: null, difficulty: d };
    return { topic: sujet(s, z).id, difficulty: c.act === "defense" || (c.act === "conditions" && HANDICAP[c.handicap!].dur) ? levelOf(d + 1) : c.act === "survie" ? levelOf(d + (s.joueurs[i]!.serie > 1 ? 1 : 0)) : d };
  },
  bot(s, i, r) {
    const j = s.joueurs[i]!, z = j.colonie, here = s.joueurs.map((_, k) => k).filter((k) => k !== i && s.joueurs[k]!.colonie === z && !allies(s.alliances, i, k)), mates = s.joueurs.map((_, k) => k).filter((k) => s.joueurs[k]!.colonie === z && allies(s.alliances, i, k)), out: BarrieresChoice = { act: "mission" };
    const offer = s.offres.find((o) => o.a === i && !peutInviter(s.alliances, i, o.de, s.g.alliances.membres));
    if (offer && r.next() < 0.6) out.pol = { k: "accepter", on: offer.de };
    else if (!allianceDe(s.alliances, i) && here.length && r.next() < 0.2) { const on = r.pick(here); if (!peutInviter(s.alliances, i, on, s.g.alliances.membres)) out.pol = { k: "inviter", on }; }
    else if (allianceDe(s.alliances, i) && s.round > s.rounds * 0.6 && r.next() < 0.06) out.pol = { k: "rompre" };
    if (dispo(j) >= 80 && r.next() < 0.55) { const l = proposer(contexte(s, i), s.joueurs[i]!.colonie, r); if (l) out.loi = l; }
    const alone_ = !here.length && !mates.length, go = s.zones.map((_, k) => k).filter((k) => k !== z && passe(s, i, k)), rich = [...here].sort((a, b) => vaut(s, b) - vaut(s, a))[0], calm = treve(s, z), x = r.next();
    if (go.length && (s.zones[z]!.fermee || (s.annonce?.k === "maree" && s.annonce.colonie === z) || (alone_ && x < 0.35) || x < 0.1)) return { ...out, act: "aller", to: r.pick(go) };
    if (s.zones[z]!.relique && !j.relique && x < 0.3) return { ...out, act: "capture" };
    if (j.serie > 0 && ouvert(s, "survie") && x < 0.75 && j.cagnotte < 40) return { ...out, act: "survie" };
    if (rich !== undefined && !calm && x < 0.55 && out.pol?.k !== "rompre") return mates.length && ouvert(s, "equipe") && r.next() < 0.5 ? { ...out, act: "equipe", on: rich } : { ...out, act: "duel", on: rich };
    const rest = (["territoire", "defense", "mosaique", "conditions", "embuscade", "survie"] as const).filter((k) => ouvert(s, k)); const act = r.next() < 0.3 ? "mission" : r.pick(rest);
    return act === "conditions" ? { ...out, act, handicap: r.pick(HANDICAPS) } : { ...out, act };
  },
  shares: (s, viewer, seat) => allies(s.alliances, viewer, seat),
  resolve: resoudre,
  view(s, seat) {
    const me = seat === null ? null : s.joueurs[seat]!, all = seat === null, reg = all || actives(s.lois, "registre").length > 0, fog = s.variant === "brouillard";
    const sees = (k: number) => reg || k === seat || (seat !== null && (allies(s.alliances, seat, k) || (!fog && s.joueurs[k]!.colonie === me!.colonie)));
    return {
      round: s.round, rounds: s.rounds, membres: s.g.alliances.membres, rupture: s.g.alliances.rupture,
      zones: s.zones.map((z, i) => { const t = sujet(s, i), h = z.tenue; return { code: z.code, difficulte: z.difficulte, seuil: seuilDe(s, i), topic: t.label, subject: t.subject, fermee: z.fermee, relique: z.relique, tenue: h ? { alliance: h[0] === "a" ? Number(h.slice(1)) : null, joueur: h[0] === "j" ? Number(h.slice(1)) : null } : null, forces: h ? z.prises[h] ?? 0 : 0, passage: seat !== null && i !== me!.colonie && passe(s, seat, i), piege: seat !== null && s.pieges.some((p) => p.colonie === i && (p.par === seat || allies(s.alliances, seat, p.par) || me!.profil === "eclaireur")), mission: actives(s.lois, "mission").some((l) => l.v.a === i), treve: treve(s, i) }; }),
      joueurs: s.joueurs.map((j, k) => ({ colonie: j.colonie, points: sees(k) ? j.points : null, valeur: sees(k) ? vaut(s, k) : null, profil: sees(k) ? j.profil : null, alliance: allianceDe(s.alliances, k)?.id ?? null, relique: j.relique })),
      ouverts: AFFRONTEMENTS.filter((k) => ouvert(s, k)), lois: s.lois.map((l) => ({ code: l.code, v: l.v, par: l.par, reste: l.fin === null ? null : l.fin - s.round + 1 })), offres: s.offres.filter((o) => all || o.a === seat || o.de === seat).map((o) => ({ de: o.de, a: o.a })), evenement: s.evenement, annonce: s.annonce,
      moi: me ? { colonie: me.colonie, points: me.points, dispo: dispo(me), profil: me.profil, objectif: me.objectif, fait: avancee(me.objectif, me.c), cible: CIBLE[me.objectif], serie: me.serie, cagnotte: me.cagnotte, relique: me.relique, prix: Object.fromEntries(LOIS.map((c) => [c, contexteCout(s, seat!, c)])) as Record<Loi, number>, don: actives(s.lois, "transfert")[0]?.v.n ?? 0 } : null,
    };
  },
};

function alerte(s: BarrieresState, r: Rng): Alerte {
  const k = r.pick(EVENEMENTS.filter((e) => e !== s.evenement?.k && (e !== "maree" || s.zones.length > 3))); return { k, colonie: r.int(0, s.zones.length - 1) };
}

function resoudre(prev: BarrieresState, moves: Move<BarrieresChoice>[], r: Rng): { state: BarrieresState; events: Ev[]; outcome: Outcome | null } {
  const s = clone(prev), ev: Ev[] = [], J = s.joueurs, rep = new Map<number, Reponse>(), choix = new Map<number, BarrieresChoice>();
  for (const m of moves) if (m.choice) { choix.set(m.seat, m.choice); rep.set(m.seat, { score: m.score, force: m.strength }); }
  const ok = (i: number) => { const x = rep.get(i); return !!x && reussi(x); };
  /** Un guerrier allié n'apporte rien à son camp tant qu'aucun vrai élève du camp n'a réussi cette manche. */
  const porte = (i: number, l: readonly number[] = allianceDe(s.alliances, i)?.membres ?? []) => { const vrais = l.filter((k) => !s.guerriers[k]); return !s.guerriers[i] || !vrais.length || vrais.some(ok); };
  const plus = (i: number, n: number) => { const j = J[i]!; j.points = Math.max(0, j.points + n); if (n > 0 && porte(i) && actives(s.lois, "pacte").length) { const a = allianceDe(s.alliances, i), q = partage(n, s.g.alliances.partage, a?.membres.length ?? 1); if (a && q) for (const k of a.membres) if (k !== i) J[k]!.points += q; } };

  // ── accords : ruptures d'abord, puis acceptations, puis invitations nouvelles
  for (const [i, c] of choix) if (c.pol?.k === "rompre") { const a = allianceDe(s.alliances, i); if (!a) continue; const x = rompre(s.alliances, i); if (typeof x === "string") continue; s.alliances = x; J[i]!.c.trahi = true; J[i]!.points = Math.max(0, J[i]!.points - s.g.alliances.rupture); ev.push({ k: c.on !== undefined && a.membres.includes(c.on) ? "trahison" : "rupture", s: i, n: s.g.alliances.rupture }); }
  const seal = (a: number, b: number) => { const x = conclure(s.alliances, a, b, s.round, s.g.alliances.membres); if (typeof x === "string") return false; s.alliances = x; for (const k of [a, b]) J[k]!.c.allie = true; ev.push({ k: "alliance", s: a, o: b }); return true; };
  for (const [i, c] of choix) if (c.pol?.k === "accepter") { const from = c.pol.on; if (s.offres.some((o) => o.de === from && o.a === i)) { seal(from, i); s.offres = s.offres.filter((o) => !(o.de === from && o.a === i)); } }
  for (const [i, c] of choix) if (c.pol?.k === "inviter") {
    const on = c.pol.on, back = choix.get(on)?.pol; if (allies(s.alliances, i, on)) continue;
    if (back?.k === "inviter" && back.on === i) { seal(i, on); continue; }
    if (!s.offres.some((o) => o.de === i && o.a === on)) { s.offres.push({ de: i, a: on, jusqua: s.round + 2 }); ev.push({ k: "invite", s: i, o: on, to: [i, on] }); }
  }
  s.offres = s.offres.filter((o) => o.jusqua > s.round && !allies(s.alliances, o.de, o.a));

  // ── lois : contrôlées une seconde fois, car deux joueurs peuvent écrire la même
  for (const [i, c] of [...choix].sort((a, b) => J[b[0]]!.points - J[a[0]]!.points || a[0] - b[0])) if (c.loi) {
    const l = controler(c.loi.code, c.loi.v, contexte(s, i)); if (!l.ok) { ev.push({ k: "loi-refusee", s: i, x: c.loi.code, to: [i] }); continue; }
    const jours = s.g.lois[l.code].jours; J[i]!.depense += l.cout; J[i]!.c.lois++; J[i]!.ecrites++; s.lois.push({ code: l.code, v: l.v, par: i, fin: jours ? s.round + Math.max(2, Math.round(jours / 2)) : null }); ev.push({ k: "loi", s: i, x: l.code, ...(l.v.a !== undefined ? { t: l.v.a } : {}), n: l.cout });
  }
  for (const [i, c] of choix) if (c.don && c.don.n <= dispo(J[i]!)) { J[i]!.points -= c.don.n; J[c.don.to]!.points += c.don.n; ev.push({ k: "don", s: i, o: c.don.to, n: c.don.n }); }

  // ── ce qu'une embuscade fait à celui qui y tombe
  const piege = (i: number, z: number) => {
    const p = s.pieges.find((x) => x.colonie === z && x.par !== i && !allies(s.alliances, x.par, i)); if (!p || J[i]!.profil === "eclaireur") return;
    s.pieges = s.pieges.filter((x) => x !== p); const n = Math.min(J[i]!.points, Math.round(vaut(s, i) / 2)); J[i]!.points -= n; plus(p.par, s.g.gains.embuscade); noter(J[p.par]!.c.gagnes, "embuscade"); ev.push({ k: "embuscade", s: p.par, o: i, t: z, n: s.g.gains.embuscade });
  };
  // la cagnotte de survie se touche dès qu'on fait autre chose
  for (const [i, c] of choix) if (c.act !== "survie" && J[i]!.cagnotte) { plus(i, J[i]!.cagnotte); ev.push({ k: "encaisse", s: i, n: J[i]!.cagnotte }); noter(J[i]!.c.gagnes, "survie"); J[i]!.cagnotte = 0; J[i]!.serie = 0; }

  // ── duels : tous lus sur la même photo de la manche
  const garde = new Set([...choix].filter(([i, c]) => c.act === "defense" && ok(i)).map(([i]) => i)), fois = s.evenement?.k === "eclipse" ? 1.5 : 1, values = J.map((_, i) => vaut(s, i)), seen = new Set<string>(), subis = new Map<number, number>();
  const camps = new Map<string, number[]>(); for (const [i, c] of choix) if ((c.act === "duel" || c.act === "equipe") && c.on !== undefined) { const key = c.act === "equipe" ? `${camp(s, i)}>${c.on}` : `s${i}>${c.on}`; camps.set(key, [...(camps.get(key) ?? []), i]); }
  for (const key of camps.keys()) {
    const on = Number(key.split(">")[1]), z = J[on]!.colonie, tous = camps.get(key)!; if (treve(s, z)) continue;
    // qui rate n'attaque pas : seuls ceux qui ont réussi portent le coup
    const team = tous.filter((i) => ok(i) && porte(i, tous)), first = team[0]; for (const i of tous) if (!team.includes(i)) ev.push({ k: "rate", s: i, t: z }); if (first === undefined) continue; for (const i of team) piege(i, z);
    if (!rep.has(on)) { ev.push({ k: "absent", s: first, o: on }); for (const i of team) plus(i, Math.round(s.g.gains.duel / 4)); continue; }
    const back = choix.get(on); if (back?.act === "duel" && back.on === first && team.length === 1 && ok(on)) { const pair = [first, on].sort((a, b) => a - b).join(); if (seen.has(pair)) continue; seen.add(pair); }
    // assailli de partout, on ne tient tête qu'à deux : les suivants ne font que passer
    subis.set(on, (subis.get(on) ?? 0) + 1); if (subis.get(on)! > 2) { ev.push({ k: "melee", s: first, o: on }); for (const i of team) plus(i, Math.round(s.g.gains.duel / 4)); continue; }
    if (garde.has(on)) { for (const i of team) { J[i]!.c.duelsJoues++; ev.push({ k: "pare", s: on, o: i }); } continue; }
    const help = team.length > 1 ? J.map((_, k) => k).filter((k) => k !== on && allies(s.alliances, k, on) && J[k]!.colonie === z && ok(k)).filter((k, _, l) => porte(k, [on, ...l])) : [], power = (l: number[]) => l.reduce((a, k) => a + part(rep.get(k)!), 0) / Math.sqrt(l.length);
    const tient = [on, ...help].filter(ok), A: Reponse = team.length > 1 ? { score: 1, force: Math.min(1, power(team)) } : rep.get(first)!, B: Reponse = help.length ? { score: 1, force: Math.min(1, power(tient)) } : rep.get(on)!;
    const d = duel(s.g, { rep: A, valeur: Math.max(...team.map((i) => values[i]!)), points: J[first]!.points, profil: J[first]!.profil }, { rep: B, valeur: values[on]!, points: J[on]!.points, profil: J[on]!.profil }), got = Math.round(d.points[0] * (d.points[0] > 0 ? fois / Math.sqrt(team.length) : 1));
    for (const i of team) { plus(i, got); J[i]!.c.duelsJoues++; if (d.gagne === 1) J[i]!.c.duelsPerdus++; if (d.gagne === 0) noter(J[i]!.c.gagnes, team.length > 1 ? "equipe" : "duel"); }
    if (d.points[1] > 0) for (const i of tient) plus(i, Math.round((d.points[1] * fois) / Math.sqrt(tient.length))); else plus(on, d.points[1]); J[on]!.c.duelsJoues++; if (d.gagne === 0) J[on]!.c.duelsPerdus++; if (d.gagne === 1) noter(J[on]!.c.gagnes, "duel");
    ev.push(d.gagne === null ? { k: "egalite", s: first, o: on } : { k: team.length > 1 && d.gagne === 0 ? "duel-equipe" : "duel", s: d.gagne === 0 ? first : on, o: d.gagne === 0 ? on : first, n: Math.round(Math.max(...d.points) * (d.gagne === 0 ? fois / Math.sqrt(team.length) : fois)) });
    const win = d.gagne === 0 ? first : on, lose = d.gagne === 0 ? on : first; if (d.gagne !== null && J[lose]!.relique && !J[win]!.relique) { J[lose]!.relique = false; J[win]!.relique = true; ev.push({ k: "relique-volee", s: win, o: lose }); }
  }

  // ── le reste des actions
  const prise = new Map<number, number[]>(); let offert = false;
  for (const [i, c] of choix) {
    const j = J[i]!, z = j.colonie, a = rep.get(i)!, d = diff(prev, z), good = ok(i), won = (k: Affrontement, n: number, e = k as string) => { plus(i, n); noter(j.c.gagnes, k); ev.push({ k: e, s: i, t: z, n }); };
    if (good && c.act !== "aller" && c.act !== "mosaique") noter(j.c.matieres, sujet(prev, z).subject);
    if (["duel", "equipe", "aller"].includes(c.act)) continue;
    if (c.act === "conditions") { const n = conditions(s.g, c.handicap!, HANDICAP[c.handicap!].dur ? levelOf(d + 1) : d, a, j.profil); if (n > 0) won("conditions", n); else ev.push({ k: "conditions-ratees", s: i, t: z }); continue; }
    if (c.act === "survie") { if (good) { j.serie++; j.cagnotte += gain(s.g, "survie", d, a) * j.serie; ev.push({ k: "survit", s: i, n: j.cagnotte }); } else { ev.push({ k: "chute", s: i, n: j.cagnotte }); j.serie = 0; } continue; }
    if (!good) { ev.push({ k: "rate", s: i, t: z }); continue; }
    if (c.act === "mission") { let n = gain(s.g, "mission", d, a) * (actives(s.lois, "mission").some((l) => l.v.a === z) ? 1.5 : 1); if (s.evenement?.k === "offrande" && s.evenement.colonie === z && !offert) { offert = true; n += 15; ev.push({ k: "offrande", s: i, t: z, n: 15 }); } n = Math.round(n); plus(i, n); ev.push({ k: "mission", s: i, t: z, n }); }
    if (c.act === "territoire") { const zone = s.zones[z]!, key = porte(i) ? camp(s, i) : `j${i}`; zone.prises[key] = (zone.prises[key] ?? 0) + (j.profil === "batisseur" ? 2 : 1); won("territoire", gain(s.g, "territoire", d, a, { profil: j.profil })); }
    if (c.act === "defense") won("defense", gain(s.g, "defense", levelOf(d + 1), a));
    if (c.act === "mosaique") won("mosaique", gain(s.g, "mosaique", d, a, { profil: j.profil }));
    if (c.act === "embuscade") { s.pieges = s.pieges.filter((p) => p.par !== i); s.pieges.push({ par: i, colonie: z }); plus(i, 3); ev.push({ k: "piege", s: i, t: z, to: [i, ...(allianceDe(s.alliances, i)?.membres ?? [])] }); }
    if (c.act === "capture") prise.set(z, [...(prise.get(z) ?? []), i]);
  }
  for (const [z, l] of prise) { const best = r.shuffle(l).sort((a, b) => rep.get(b)!.force - rep.get(a)!.force)[0]!; s.zones[z]!.relique = false; J[best]!.relique = true; noter(J[best]!.c.gagnes, "capture"); plus(best, s.g.gains.capture); ev.push({ k: "capture", s: best, t: z, n: s.g.gains.capture }); for (const i of l) if (i !== best) ev.push({ k: "trop-tard", s: i, t: z }); }

  // ── déplacements : la barrière se juge à l'arrivée
  for (const [i, c] of choix) if (c.act === "aller") { const to = c.to!; if (!ok(i)) { ev.push({ k: "barriere", s: i, t: to }); continue; } if (!passe(prev, i, to)) continue; J[i]!.colonie = to; noter(J[i]!.c.colonies, to); ev.push({ k: "franchit", s: i, t: to }); piege(i, to); }

  // ── territoires et reliques rapportent à la fin de la manche, à qui l'a réussie
  s.zones.forEach((z, t) => {
    for (const k of Object.keys(z.prises)) if (!duCamp(s, k).length) delete z.prises[k];
    const top = Object.entries(z.prises).sort((a, b) => b[1] - a[1]), now = top.length && (top.length < 2 || top[0]![1] > top[1]![1]) ? top[0]![0] : z.tenue && z.prises[z.tenue] !== undefined ? z.tenue : null;
    if (now && now !== z.tenue) ev.push({ k: "tenue", s: duCamp(s, now)[0]!, t }); z.tenue = now; if (now) for (const i of duCamp(s, now)) if (ok(i)) J[i]!.points += s.r.territoire;
  });
  for (const [i, j] of J.entries()) if (j.relique && ok(i)) j.points += s.r.relique;

  // ── fin, ou manche suivante
  if (s.round >= s.rounds) {
    for (const [i, j] of J.entries()) { if (j.cagnotte) { j.points += j.cagnotte; j.cagnotte = 0; } if (atteint(j.objectif, j.c)) { j.points += s.g.objectif; ev.push({ k: "objectif", s: i, n: s.g.objectif, x: j.objectif }); } }
    ev.push({ k: "levee" }); return { state: s, events: ev, outcome: fin(s) };
  }
  s.round++;
  for (const l of s.lois.filter((l) => l.fin !== null && l.fin < s.round)) ev.push({ k: "loi-finie", x: l.code }); s.lois = s.lois.filter((l) => l.fin === null || l.fin >= s.round);
  if (s.evenement?.k === "maree") s.zones[s.evenement.colonie]!.fermee = false; s.evenement = null;
  if ((s.round - 1) % s.r.evenement === 0 && s.annonce) {
    const e = s.annonce; s.evenement = e; s.annonce = null; ev.push({ k: "evenement", x: e.k, t: e.colonie });
    // la marée ne prend personne au piège : ceux qui restent sont portés chez le voisin
    if (e.k === "maree") { const z = s.zones[e.colonie]!; z.fermee = true; const next = [1, s.zones.length - 1].map((q) => (e.colonie + q) % s.zones.length); J.forEach((j, i) => { if (j.colonie === e.colonie) { j.colonie = next[i % 2]!; ev.push({ k: "emporte", s: i, t: j.colonie }); } }); }
  } else if (!s.annonce && s.round % s.r.evenement === 0) s.annonce = alerte(s, r);
  if (!s.annonce && !s.evenement && s.rounds - s.round > s.r.evenement) s.annonce = alerte(s, r);
  for (const z of s.zones) if (!z.relique && !z.fermee && r.next() < 0.12) z.relique = true;
  return { state: s, events: ev, outcome: null };
}

/** Le premier gagne ; une règle de victoire peut en faire gagner d'autres avec lui. */
function fin(s: BarrieresState): Outcome {
  const pts = s.joueurs.map((j) => j.points), out = alone(pts, "barrieres-levees", (i) => Number(atteint(s.joueurs[i]!.objectif, s.joueurs[i]!.c)) + Number(s.joueurs[i]!.ecrites > 0)), also = new Set<number>();
  for (const l of actives(s.lois, "victoire")) {
    if (l.v.victoire === "territoires") { const n = new Map<string, number>(); for (const z of s.zones) if (z.tenue) n.set(z.tenue, (n.get(z.tenue) ?? 0) + 1); const t = [...n].sort((a, b) => b[1] - a[1]); if (t.length && (t.length < 2 || t[0]![1] > t[1]![1])) for (const i of duCamp(s, t[0]![0])) also.add(i); }
    if (l.v.victoire === "alliance") { const g = parGroupe(pts.map((points, i) => ({ groupe: allianceDe(s.alliances, i)?.id ?? null, points })), 2); for (const x of g) if (x.rang === 1) for (const i of s.alliances.find((a) => a.id === x.groupe)!.membres) also.add(i); }
    if (l.v.victoire === "savoir") { const m = Math.max(...s.joueurs.map((j) => j.c.matieres.length)); s.joueurs.forEach((j, i) => { if (m > 1 && j.c.matieres.length === m) also.add(i); }); }
  }
  return { ...out, won: out.won, results: out.results.map((x) => (also.has(x.seat) && out.won ? { ...x, won: true, stars: Math.max(x.stars, 1) as typeof x.stars } : x)) };
}

