/**
 * Le monde qui dure : une carte, six cités, des semaines de vraies dates.
 *
 * Tout est pur. Trois verbes seulement : `deposer` ajoute ce qu'une partie a laissé, `troquer` et `verser`
 * bougent les biens d'un élève, `tourner` ferme une semaine. Le serveur garde l'état en base et appelle
 * `tourner` une fois par semaine passée, à la première visite.
 *
 * Des règles tenues partout : une absence ne coûte jamais plus d'une île par semaine, jamais la capitale ni
 * l'île d'à côté ; les votes visent une loi, une figure inventée, une cité ou une île, jamais un élève ;
 * une cité sans élève est tenue par des guerriers, à un rythme qu'un seul élève peut dépasser.
 */
import { z } from "zod";
import { Rng } from "../../rng";
import { RuleError, clamp, sum } from "../moteur";
import { CAPITALES, COLS, ILES, RANGS, voisines } from "./carte";
import { BIENS, CITES, FORMES, METIERS, MOTIFS, NOMS, SPECS, TEINTES, enseigneAu, type Apport, type Enseigne, type Regard } from "./commun";
import { BATIMENTS } from "./construction";
import { DUREES } from "./diplomatie";
import { EVENEMENTS } from "./conseil";
import { FIGURES, LOIS, domaine } from "./gouvernement";

export const MondeRules = z.object({
  /** Parties par jour dont l'apport compte en entier, par élève : au-delà, on joue pour le plaisir. */
  perDay: z.int().min(1).max(20).default(4),
  /** Places d'une guilde, et monde plein. */
  members: z.int().min(3).max(40).default(12), season: z.int().min(2).max(12).default(4),
  keep: z.int().min(2).max(12).default(5), hold: z.int().min(0).max(30).default(6), warriors: z.int().min(0).max(40).default(7), trades: z.int().min(0).max(30).default(6),
  mission: z.int().min(4).max(200).default(9), missionEach: z.int().min(0).max(60).default(4), threat: z.int().min(4).max(200).default(12), threatEach: z.int().min(0).max(60).default(4), petition: z.int().min(3).max(200).default(10), petitionEach: z.int().min(0).max(40).default(4),
});
export type MondeRules = z.infer<typeof MondeRules>;
export const DEVISES = 10;
/** Réserves d'une cité : vivres, savoir, trésor, entente. */
export const RESERVE_MAX = 30;
export type Guilde = { ens: Enseigne; spec: number; devise: number; /** Métier que la guilde cherche ; null : tout le monde est bienvenu. */ appel: number | null; /** Fondée par des élèves ; sinon, des guerriers la tiennent. */ fondee: boolean; jauges: number[]; /** Pierres posées par bâtiment. */ bat: number[]; figure: number | null; loi: number | null; confiance: number[]; elan: number; prestige: number; vide: number };
export type Ile = { a: number; poids: number[]; /** Forêts, canaux, champs, villages laissés par les parties. */ trace: number[]; /** Semaines de brume restantes. */ brume: number };
export type Pacte = { a: number; b: number; genre: number; fin: number; rompu: number | null };
export type Bataille = { ile: number; a: number; b: number; semaine: number; efforts: [number, number] };
export type Fait = { s: number; k: string; g?: number; o?: number; i?: number; n?: number };
export type Monde = { v: 1; graine: number; debut: number; /** Semaine en cours. */ semaine: number; iles: Ile[]; guildes: Guilde[]; pactes: Pacte[]; batailles: Bataille[]; marche: number[]; menace: { vie: number; max: number; chemin: number[]; fin: number } | null; mission: { genre: number; fait: number; but: number }; conseil: { choix: number[]; voix: number[] }; evenement: number; gene: number | null; signatures: number; petition: number; journal: Fait[] };

const near = voisines(COLS, RANGS), JOURNAL = 90;
export const GENES_MONDE = 4;
/** L'étage d'un bâtiment selon les pierres posées : 5, 20, 45, 80, 125. */
export const etageDe = (pierres: number) => Math.min(5, Math.floor(Math.sqrt(Math.max(0, pierres) / 5)));
export const saisonDe = (m: Pick<Monde, "debut" | "semaine">, r: Pick<MondeRules, "season">) => Math.floor((m.semaine - m.debut) / r.season) % 4;
/** Îles qui dorment cette saison : on n'y envoie personne, et personne ne les perd. */
export function endormies(m: Pick<Monde, "graine" | "debut" | "semaine">, r: Pick<MondeRules, "season">): number[] { const k = Math.floor((m.semaine - m.debut) / r.season); return new Rng(m.graine * 31 + k * 977 + 5).shuffle(Array.from({ length: ILES }, (_, i) => i).filter((i) => !(CAPITALES as readonly number[]).includes(i) && !near[i]!.some((j) => (CAPITALES as readonly number[]).includes(j)))).slice(0, 2); }
export const possede = (m: Monde, g: number) => m.iles.flatMap((x, i) => (x.a === g ? [i] : []));
/** Les îles que cette cité touche : par ses ponts, et par ceux d'une cité qui lui ouvre le passage. */
export function touche(m: Monde, g: number): number[] { const ok = new Set([g, ...m.pactes.filter((p) => p.genre === 1 && p.rompu === null && (p.a === g || p.b === g)).map((p) => (p.a === g ? p.b : p.a))]); return m.iles.flatMap((x, i) => (x.a !== g && near[i]!.some((j) => ok.has(m.iles[j]!.a)) ? [i] : [])); }
/** L'éclat d'une cité : ses îles, ses étages, ses hauts faits. */
export const eclat = (m: Monde, g: number) => possede(m, g).length * 3 + sum(m.guildes[g]!.bat.map(etageDe)) * 2 + m.guildes[g]!.prestige;
const noter = (m: Monde, f: Omit<Fait, "s">) => { m.journal.push({ s: m.semaine, ...f }); if (m.journal.length > JOURNAL) m.journal.splice(0, m.journal.length - JOURNAL); };

export function naitre(graine: number, semaine: number, r: MondeRules): Monde {
  const d = new Rng(graine), a = d.shuffle(Array.from({ length: NOMS.a }, (_, i) => i)), mo = d.shuffle(Array.from({ length: MOTIFS }, (_, i) => i)), sp = d.shuffle([0, 1, 2, 3, 4, d.int(0, 4)]);
  const m: Monde = { v: 1, graine, debut: semaine, semaine, iles: Array.from({ length: ILES }, () => ({ a: -1, poids: Array.from({ length: CITES }, () => 0), trace: [0, 0, 0, 0], brume: 0 })), guildes: Array.from({ length: CITES }, (_, g): Guilde => ({ ens: { ...enseigneAu(d, g), nom: [a[g]!, d.int(0, NOMS.b - 1)], motif: mo[g]! }, spec: sp[g]!, devise: d.int(0, DEVISES - 1), appel: null, fondee: false, jauges: [8, 8, 8, 8], bat: Array.from({ length: BATIMENTS }, (_, b) => (b === g % BATIMENTS ? 5 : 0)), figure: null, loi: null, confiance: Array.from({ length: CITES }, () => 0), elan: 0, prestige: 0, vide: 0 })), pactes: [], batailles: [], marche: [20, 20, 20, 20], menace: null, mission: { genre: d.int(0, 5), fait: 0, but: r.mission }, conseil: { choix: [], voix: [0, 0, 0] }, evenement: 0, gene: d.int(0, GENES_MONDE - 1), signatures: 0, petition: r.petition, journal: [] };
  CAPITALES.forEach((i, g) => { m.iles[i]!.a = g; const j = d.pick(near[i]!.filter((x) => m.iles[x]!.a === -1)); m.iles[j]!.a = g; });
  m.conseil.choix = d.shuffle(Array.from({ length: EVENEMENTS }, (_, i) => i)).slice(0, 3); m.evenement = m.conseil.choix[0]!; noter(m, { k: "naissance" }); return m;
}

// ───────── ce que les parties apportent ─────────

/** Ajoute l'apport d'un élève à sa cité. `i` d'une île ou d'un bien est vérifié : un apport mal visé va au fonds commun. */
export function deposer(m: Monde, g: number, a: Apport, r: MondeRules): void {
  const q = m.guildes[g]!, ev = m.evenement, s = saisonDe(m, r), n = clamp(Math.round(a.n), 0, 12), jauge = (k: number, x: number) => { q.jauges[k] = clamp(q.jauges[k]! + x, 0, RESERVE_MAX); }; if (!n) return;
  switch (a.k) {
    case "influence": { const w = n * (ev === 3 ? 1.5 : 1) * (s === 1 ? 1.25 : 1) * (m.gene === 2 ? 0.5 : 1), sleep = endormies(m, r), ok = touche(m, g).filter((i) => !sleep.includes(i)), mine = m.iles[a.i]?.a === g && !(CAPITALES as readonly number[]).includes(a.i); const i = mine || ok.includes(a.i) ? a.i : ok.sort((x, y) => m.iles[x]!.poids[g]! - m.iles[y]!.poids[g]! || x - y).at(-1); if (i !== undefined) m.iles[i]!.poids[g] = Math.round((m.iles[i]!.poids[g]! + w) * 10) / 10; break; }
    case "effort": { const b = m.batailles.filter((x) => x.a === g || x.b === g).sort((x, y) => x.semaine - y.semaine)[0]; if (b) b.efforts[b.a === g ? 0 : 1] += n; else q.elan = clamp(q.elan + n, 0, 20); break; }
    case "chantier": q.bat[clamp(a.i, 0, BATIMENTS - 1)]! += Math.max(1, Math.round(n * (ev === 4 ? 2 : 1) * (s === 2 ? 1.5 : 1) * (m.gene === 1 ? 0.5 : 1))); break;
    case "mission": m.mission.fait += n * (ev === 2 ? 2 : 1); jauge(1, 1); break;
    case "harpon": if (m.menace) m.menace.vie = Math.max(0, m.menace.vie - n); else jauge(3, 1); break;
    case "signature": m.signatures += n; break;
    case "argument": { const k = m.conseil.choix.indexOf(a.i); m.conseil.voix[k >= 0 ? k : 0]! += Math.ceil(n / 3); break; }
    case "confiance": if (a.i !== g && m.guildes[a.i]) { q.confiance[a.i] = clamp(q.confiance[a.i]! + n, 0, 30); m.guildes[a.i]!.confiance[g] = clamp(m.guildes[a.i]!.confiance[g]! + n, 0, 30); } break;
    case "entente": jauge(3, Math.ceil(n / 2)); break; case "tresor": jauge(2, Math.ceil(n / 2)); break;
    case "reserve": jauge(0, Math.ceil(n / 2) * (s === 0 ? 2 : 1)); break; case "renfort": q.elan = clamp(q.elan + Math.ceil(n / 2), 0, 20); jauge(3, 1); break;
    case "trace": { const land = possede(m, g), i = land[m.iles.reduce((t, x) => t + sum(x.trace), 0) % Math.max(1, land.length)]; if (i !== undefined) { m.iles[i]!.trace[clamp(a.i, 0, 3)]!++; const t = sum(m.iles[i]!.trace); if (t === 3 || t === 8 || t === 15) noter(m, { k: "trace", g, i, n: a.i }); } break; }
    default: break; // « biens » et « metier » vont à l'élève
  }
}

/** Tout ce qu'une partie laisse. Quel que soit le mode, une bonne partie fait avancer d'un pas le but commun. */
export function deposerPartie(m: Monde, g: number, apports: readonly Apport[], r: MondeRules): void { for (const a of apports) deposer(m, g, a, r); if (apports.some((a) => a.n > 0 && a.k !== "mission")) m.mission.fait += m.evenement === 2 ? 2 : 1; }

// ───────── les biens d'un élève ─────────

/** Ce qu'on reçoit à la halle du monde contre deux unités : de une à trois, selon ce qu'il y a en réserve. */
export const taux = (m: Pick<Monde, "marche" | "evenement" | "gene">, donne: number, prend: number) => { const n = clamp(Math.round((2 * m.marche[prend]!) / Math.max(1, m.marche[donne]!)) + (m.evenement === 0 ? 1 : 0), 1, 3); return Math.max(1, m.gene === 0 ? n - 1 : n); };
export function troquer(m: Monde, stock: readonly number[], donne: number, prend: number): number[] {
  if (![donne, prend].every((x) => Number.isInteger(x) && x >= 0 && x < BIENS)) throw new RuleError("invalide"); if (donne === prend) throw new RuleError("meme-bien"); if (stock[donne]! < 2) throw new RuleError("stock-insuffisant"); const n = taux(m, donne, prend); if (m.marche[prend]! < n) throw new RuleError("halle-vide");
  m.marche[donne]! += 2; m.marche[prend]! -= n; return stock.map((x, b) => (b === donne ? x - 2 : b === prend ? Math.min(99, x + n) : x));
}
/** Donne des biens à un bâtiment de sa cité : chaque bien vaut une pierre, deux si le bien convient à l'ouvrage. */
export function verser(m: Monde, g: number, stock: readonly number[], bien: number, n: number, bat: number): number[] {
  if (![bien, n, bat].every(Number.isInteger) || bien < 0 || bien >= BIENS || bat < 0 || bat >= BATIMENTS || n < 1 || n > 10) throw new RuleError("invalide"); if (stock[bien]! < n) throw new RuleError("stock-insuffisant");
  m.guildes[g]!.bat[bat]! += n * (bat % BIENS === bien ? 2 : 1); return stock.map((x, b) => (b === bien ? x - n : x));
}

// ───────── les décisions ─────────

/** Ce qu'on peut décider : la loi de sa cité, sa figure, un traité, un défi ; pour tous, l'événement et la pétition. */
export const SUJETS = ["loi", "figure", "traite", "defi", "evenement", "petition"] as const;
export type SujetVote = (typeof SUJETS)[number];
/** Codes d'un traité : cité × 3 + genre ; rompre : 18 + cité. */
export const codeTraite = (cite: number, genre: number) => cite * 3 + genre, ROMPRE = 18;
export const entre = (m: Monde, a: number, b: number) => m.pactes.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
/** Les choix ouverts cette semaine à une cité. Vide : rien à décider sur ce sujet. */
export function options(m: Monde, g: number, sujet: SujetVote, r: MondeRules): number[] {
  const d = new Rng(m.graine + m.semaine * 131 + g * 17);
  switch (sujet) {
    case "loi": return d.shuffle(LOIS.map((_, i) => i).filter((i) => i !== m.guildes[g]!.loi)).slice(0, 3).sort((a, b) => a - b);
    case "figure": return (m.semaine - m.debut) % r.season === 0 ? d.shuffle(Array.from({ length: FIGURES }, (_, i) => i)).slice(0, 3).sort((a, b) => a - b) : [];
    case "traite": return Array.from({ length: CITES }, (_, c) => c).filter((c) => c !== g).flatMap((c) => { const p = entre(m, g, c); return p ? (p.rompu === null && p.fin > m.semaine + 1 ? [ROMPRE + c] : []) : [0, 1, 2].map((k) => codeTraite(c, k)); });
    case "defi": { const sleep = endormies(m, r); return m.batailles.some((b) => b.a === g) ? [] : touche(m, g).filter((i) => m.iles[i]!.a >= 0 && !sleep.includes(i) && !(CAPITALES as readonly number[]).includes(i) && possede(m, m.iles[i]!.a).length > 2 && !m.batailles.some((b) => b.ile === i) && entre(m, g, m.iles[i]!.a)?.genre !== 2); }
    case "evenement": return [...m.conseil.choix]; case "petition": return m.gene === null ? [] : [1];
  }
}
export type Urne = { g: number; sujet: SujetVote; choix: number; n: number };

// ───────── une semaine se ferme ─────────

/** Ferme la semaine en cours. `urnes` : les votes comptés ; `actifs` : élèves venus cette semaine, par cité. */
export function tourner(m: Monde, urnes: readonly Urne[], actifs: readonly number[], r: MondeRules): void {
  const d = new Rng(m.graine * 13 + m.semaine * 7919), caps = CAPITALES as readonly number[], s = saisonDe(m, r), total = sum(actifs), sleep = endormies(m, r);
  /** Le choix le plus voté d'une cité ; à égalité, le premier de la liste. Une cité sans élève suit ses guerriers. */
  const voix = (g: number, sujet: SujetVote): number | null => { const ok = options(m, g, sujet, r), by = ok.map((c) => sum(urnes.filter((u) => u.g === g && u.sujet === sujet && u.choix === c).map((u) => u.n))), top = Math.max(0, ...by); if (top > 0) return ok[by.indexOf(top)]!; return !actifs[g] && ok.length && d.next() < 0.5 ? d.pick(ok) : null; };
  const vote = m.guildes.map((_, g) => ({ loi: voix(g, "loi"), figure: voix(g, "figure"), traite: voix(g, "traite"), defi: voix(g, "defi") }));

  // les guerriers tiennent les places libres : un peu de tout, partout
  m.guildes.forEach((q, g) => {
    const n = actifs[g] ? Math.max(0, 3 - actifs[g]!) * 2 : r.warriors, kinds: Apport["k"][] = ["influence", "chantier", "effort", "mission", "reserve", "harpon"]; q.vide = actifs[g] ? 0 : q.vide + 1; if (q.vide >= r.season && q.fondee) { q.fondee = false; noter(m, { k: "guerriers", g }); }
    const aim = touche(m, g).filter((i) => !sleep.includes(i)); for (let k = 0; k < n; k += 2) { const kind = d.pick(kinds); deposer(m, g, { k: kind, i: kind === "influence" ? (aim.length ? d.pick(aim) : 0) : d.int(0, 7), n: 2 }, { ...r }); }
  });

  // les lois et les figures des cités
  m.guildes.forEach((q, g) => {
    const v = vote[g]!; if (v.figure !== null) { q.figure = v.figure; noter(m, { k: "figure", g, n: v.figure }); } if (v.loi !== null) { q.loi = v.loi; if (q.fondee) noter(m, { k: "loi", g, n: v.loi }); }
    const land = possede(m, g).filter((i) => !m.iles[i]!.brume).length, eff = q.loi === null ? [0, 0, 0, 0] : LOIS[q.loi]!; q.jauges = q.jauges.map((x, k) => clamp(x + eff[k]! + (q.figure !== null && domaine(q.figure) === k ? 1 : 0) + (k === 0 ? Math.min(2, Math.ceil(land / 2)) : 0) - 1 - (k === 2 && m.gene === 3 ? 1 : 0), 0, RESERVE_MAX));
    if (q.jauges.every((x) => x >= 10)) { q.prestige += 1; noter(m, { k: "prospere", g }); }
  });

  // les îles : la cité qui y pèse le plus
  const lost = Array.from({ length: CITES }, () => 0), cede = (g: number) => lost[g]! < (actifs[g] ? 2 : 1) && possede(m, g).length > 2;
  if (m.evenement !== 5) {
    const moves = m.iles.flatMap((x, i) => { if (caps.includes(i) || sleep.includes(i)) return []; const own = x.a >= 0 ? r.hold + Math.min(4, x.trace[3]!) + x.poids[x.a]! : 2, w = x.poids.map((p, g) => (g === x.a || !touche(m, g).includes(i) ? 0 : p)), top = Math.max(...w), g = w.indexOf(top); return top > own ? [{ i, g, gap: top - own }] : []; }).sort((a, b) => b.gap - a.gap || a.i - b.i);
    for (const { i, g } of moves) { const was = m.iles[i]!.a; if (was >= 0) { if (!cede(was)) continue; lost[was]!++; } m.iles[i]!.a = g; m.iles[i]!.poids = m.iles[i]!.poids.map(() => 0); noter(m, { k: was < 0 ? "ile" : "ile-passee", g, i, ...(was < 0 ? {} : { o: was }) }); }
  }
  for (const x of m.iles) { x.poids = x.poids.map((p) => Math.round(p * 5) / 10); if (x.brume) x.brume--; }

  // les batailles arrivées à leur date
  for (const b of m.batailles.filter((x) => x.semaine <= m.semaine)) {
    const help = (g: number, other: number) => sum(m.pactes.filter((p) => p.genre === 2 && p.rompu === null && (p.a === g || p.b === g)).map((p) => (p.a === g ? p.b : p.a)).filter((x) => x !== other).map((x) => Math.min(4, 1 + m.guildes[x]!.elan / 5))), a = b.efforts[0] + help(b.a, b.b), c = b.efforts[1] + 2 + help(b.b, b.a), ok = m.evenement !== 5 && a > c && m.iles[b.ile]!.a === b.b && cede(b.b);
    if (ok) { lost[b.b]!++; m.iles[b.ile]!.a = b.a; m.iles[b.ile]!.poids = m.iles[b.ile]!.poids.map(() => 0); } m.guildes[ok ? b.a : b.b]!.prestige += 2; noter(m, { k: ok ? "bataille-gagnee" : "bataille-tenue", g: ok ? b.a : b.b, o: ok ? b.b : b.a, i: b.ile });
  }
  m.batailles = m.batailles.filter((x) => x.semaine > m.semaine);
  // les défis lancés cette semaine : la date est fixée à la semaine d'après la prochaine, pour que chacun s'y prépare
  vote.forEach((v, g) => { if (v.defi === null || m.batailles.length >= 4) return; const foe = m.iles[v.defi]!.a; if (foe < 0 || foe === g || m.batailles.some((b) => b.ile === v.defi)) return; const q = m.guildes[g]!; m.batailles.push({ ile: v.defi, a: g, b: foe, semaine: m.semaine + 2, efforts: [q.elan, Math.ceil(m.guildes[foe]!.elan / 2)] }); q.elan = 0; noter(m, { k: "defi", g, o: foe, i: v.defi, n: m.semaine + 2 }); });

  // les traités
  for (const p of m.pactes) if (p.genre === 0 && p.rompu === null) for (const g of [p.a, p.b]) m.guildes[g]!.jauges[2] = clamp(m.guildes[g]!.jauges[2]! + 2, 0, RESERVE_MAX);
  for (const p of m.pactes.filter((x) => x.fin <= m.semaine)) { if (p.rompu === null) { for (const g of [p.a, p.b]) m.guildes[g]!.prestige += 1; noter(m, { k: "pacte-tenu", g: p.a, o: p.b, n: p.genre }); } else { const o = p.rompu === p.a ? p.b : p.a; m.guildes[o]!.jauges[3] = clamp(m.guildes[o]!.jauges[3]! + 2, 0, RESERVE_MAX); noter(m, { k: "pacte-rompu", g: p.rompu, o, n: p.genre }); } }
  m.pactes = m.pactes.filter((x) => x.fin > m.semaine);
  vote.forEach((v, g) => {
    if (v.traite === null) return; if (v.traite >= ROMPRE) { const p = entre(m, g, v.traite - ROMPRE); if (p && p.rompu === null) { p.rompu = g; p.fin = m.semaine + 1; noter(m, { k: "preavis", g, o: v.traite - ROMPRE, n: p.genre }); } return; }
    const o = Math.floor(v.traite / 3), genre = v.traite % 3; if (entre(m, g, o)) return; const same = vote[o]!.traite === codeTraite(g, genre), trust = m.guildes[g]!.confiance[o]!, yes = same || (!actifs[o] && d.next() < 0.45 + trust / 20); if (!yes) { m.guildes[g]!.confiance[o] = clamp(trust + 2, 0, 30); m.guildes[o]!.confiance[g] = clamp(m.guildes[o]!.confiance[g]! + 2, 0, 30); if (actifs[g]) noter(m, { k: "offre", g, o, n: genre }); return; }
    m.pactes.push({ a: Math.min(g, o), b: Math.max(g, o), genre, fin: m.semaine + DUREES[genre]!, rompu: null }); noter(m, { k: "pacte", g, o, n: genre });
  });

  // le but commun, la menace, la pétition
  if (m.mission.fait >= m.mission.but) { m.guildes.forEach((q) => { q.jauges[1] = clamp(q.jauges[1]! + 3, 0, RESERVE_MAX); q.prestige += 1; }); noter(m, { k: "mission", n: m.mission.genre }); } else noter(m, { k: "mission-suite", n: m.mission.genre });
  m.mission = { genre: (m.mission.genre + d.int(1, 5)) % 6, fait: 0, but: r.mission + r.missionEach * total };
  if (m.menace) {
    if (m.menace.vie <= 0) { m.guildes.forEach((q) => { q.prestige += 2; }); noter(m, { k: "menace-chassee" }); m.menace = null; }
    else { for (const i of m.menace.chemin.splice(0, 2)) if (!caps.includes(i)) { m.iles[i]!.brume = 2; noter(m, { k: "brume", i }); } if (m.menace.fin <= m.semaine) { noter(m, { k: "menace-partie" }); m.menace = null; } }
  }
  if (m.gene !== null && m.signatures + 2 * sum(urnes.filter((u) => u.sujet === "petition").map((u) => u.n)) >= m.petition) { noter(m, { k: "loi-tombee", n: m.gene }); m.gene = null; m.signatures = 0; }

  // le conseil : les arguments des parties comptent, mais jamais plus que les voix
  const base = m.conseil.choix.map((e) => sum(urnes.filter((u) => u.sujet === "evenement" && u.choix === e).map((u) => u.n))), cap = Math.max(2, sum(base)), score = base.map((x, k) => x + Math.min(cap, m.conseil.voix[k]!) + d.next() * 0.5); m.evenement = m.conseil.choix[score.indexOf(Math.max(...score))]!; noter(m, { k: "evenement", n: m.evenement });
  m.marche = m.marche.map((x) => Math.round(x + (20 - x) * 0.4) + d.int(-3, 3));

  // la semaine suivante commence
  m.semaine++; m.conseil = { choix: d.shuffle(Array.from({ length: EVENEMENTS }, (_, i) => i).filter((e) => e !== m.evenement)).slice(0, 3), voix: [0, 0, 0] }; const at = (m.semaine - m.debut) % r.season;
  if (m.evenement === 1 || m.evenement === 6 || m.evenement === 7) for (const q of m.guildes) { const k = m.evenement === 1 ? 3 : m.evenement === 6 ? 1 : 2; q.jauges[k] = clamp(q.jauges[k]! + 2, 0, RESERVE_MAX); }
  // chaque saison, la marée rend au large les îles d'une cité trop étendue : la carte reste ouverte à tous
  if (at === 0) for (let g = 0; g < CITES; g++) for (const i of possede(m, g).filter((x) => !caps.includes(x)).sort((a, b) => sum(m.iles[a]!.trace) - sum(m.iles[b]!.trace) || b - a).slice(0, Math.max(0, possede(m, g).length - r.keep))) { m.iles[i]!.a = -1; noter(m, { k: "maree", o: g, i }); }
  if (at === 0) { noter(m, { k: "saison", n: saisonDe(m, r) }); if (m.gene === null) { m.gene = (s + d.int(0, 3)) % GENES_MONDE; m.petition = r.petition + r.petitionEach * total; m.signatures = 0; noter(m, { k: "gene", n: m.gene }); } }
  // la menace vient à la moitié de la saison, annoncée une semaine avant par le calendrier
  if (at === Math.floor(r.season / 2)) { const max = r.threat + r.threatEach * total, path = d.shuffle(Array.from({ length: ILES }, (_, i) => i).filter((i) => !caps.includes(i))).slice(0, 4); m.menace = { vie: max, max, chemin: path, fin: m.semaine + 1 }; noter(m, { k: "menace" }); }
}

/** Le monde a dormi : toutes ses dates glissent, rien ne s'est passé. Vacances, ou personne depuis longtemps. */
export function decaler(m: Monde, n: number): void { if (n <= 0) return; m.debut += n; m.semaine += n; for (const b of m.batailles) b.semaine += n; for (const p of m.pactes) p.fin += n; if (m.menace) m.menace.fin += n; for (const f of m.journal) { f.s += n; if (f.k === "defi" && f.n !== undefined) f.n += n; } }

/** Les dates à venir, dans l'ordre : batailles, menace, saison, fins de traités. */
export function calendrier(m: Monde, r: MondeRules): { k: "bataille" | "menace" | "saison" | "pacte"; semaine: number; g?: number; o?: number; i?: number; n?: number }[] {
  const left = (x: number) => { const at = (m.semaine - m.debut) % r.season; return m.semaine + ((x - at + r.season) % r.season || r.season); };
  return [...m.batailles.map((b) => ({ k: "bataille" as const, semaine: b.semaine, g: b.a, o: b.b, i: b.ile })), ...(m.menace ? [] : [{ k: "menace" as const, semaine: left(Math.floor(r.season / 2)) }]), { k: "saison" as const, semaine: left(0), n: (saisonDe(m, r) + 1) % 4 }, ...m.pactes.map((p) => ({ k: "pacte" as const, semaine: p.fin, g: p.a, o: p.b, n: p.genre }))].sort((a, b) => a.semaine - b.semaine);
}

// ───────── fonder, et ce qu'une partie lit ─────────

export const Fondation = z.object({ nom: z.tuple([z.int().min(0).max(NOMS.a - 1), z.int().min(0).max(NOMS.b - 1)]), forme: z.int().min(0).max(FORMES - 1), motif: z.int().min(0).max(MOTIFS - 1), teinte: z.int().min(0).max(TEINTES - 1), spec: z.int().min(0).max(SPECS - 1), devise: z.int().min(0).max(DEVISES - 1), appel: z.int().min(0).max(METIERS - 1).nullable() });
export type Fondation = z.infer<typeof Fondation>;
/** Une guilde prend la place des guerriers d'une cité, ou change son enseigne. Deux guildes n'ont jamais le même nom. */
export function fonder(m: Monde, g: number, f: Fondation, neuve: boolean): void {
  const q = m.guildes[g]; if (!q) throw new RuleError("invalide"); if (neuve && q.fondee) throw new RuleError("cite-prise"); if (m.guildes.some((x, k) => k !== g && x.ens.nom[0] === f.nom[0] && x.ens.nom[1] === f.nom[1])) throw new RuleError("nom-pris");
  // la couleur voulue appartient peut-être à une autre cité : on échange les deux
  const other = m.guildes.find((x, k) => k !== g && x.ens.teinte === f.teinte); if (other) other.ens = { ...other.ens, teinte: q.ens.teinte };
  q.ens = { nom: f.nom, forme: f.forme, motif: f.motif, teinte: f.teinte }; q.spec = f.spec; q.devise = f.devise; q.appel = f.appel; q.fondee = true; q.vide = 0; noter(m, { k: neuve ? "fondation" : "enseigne", g });
}
export const regardDe = (m: Monde, sieges: Regard["sieges"], r: MondeRules): Regard => ({ cites: m.guildes.map((q) => ({ ens: q.ens, spec: q.spec })), sieges, iles: m.iles.map((x) => x.a), saison: saisonDe(m, r) });
