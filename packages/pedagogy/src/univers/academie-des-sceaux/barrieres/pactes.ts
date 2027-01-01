/** Accords et lois d'une campagne : ce qu'on propose, ce qu'on signe, ce qu'on rompt, ce qu'on écrit. Sans question, et sans une ligne de texte libre. */
import { RuleError } from "../../moteur";
import { allianceDe, peutInviter } from "./alliances";
import { JOUR, accord, camp, contexteC, dire, enJeu, loisEnCours, points, qui, titre, type LoiC, type Monde } from "./campagne";
import { actives, controler } from "./lois";
import { ACCORDS, type Accord } from "./noms";
import { objectif } from "./epreuves";

/** Le nom et l'emblème d'une alliance viennent d'un tirage : personne ne l'écrit. */
export const graineDe = (id: string) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return 1 + ((h >>> 0) % 2_000_000_000); };
const actif = (m: Monde, id: string, t: number) => { const j = qui(m, id); if (m.fini) throw new RuleError("campagne-finie"); if (j.statut !== "ACTIF") throw new RuleError("pas-inscrit"); j.vuLe = t; return j; };

export function proposer(m: Monde, de: string, a: string, sorte: unknown, t: number): void {
  const j = actif(m, de, t), o = qui(m, a); if (!ACCORDS.includes(sorte as Accord)) throw new RuleError("invalide"); if (o.statut !== "ACTIF") throw new RuleError("pas-inscrit"); if (o.bloques.includes(de) || j.bloques.includes(a)) throw new RuleError("bloque");
  if (de === a) throw new RuleError("soi-meme"); if (m.propositions.some((p) => p.statut === "ATTENTE" && p.de === de && p.a === a && p.sorte === sorte && p.jusqua > t)) throw new RuleError("deja-propose");
  // pas de harcèlement : trois propositions par jour, et une seule à la même personne
  const jour = m.propositions.filter((p) => p.de === de && t - p.le < JOUR); if (jour.length >= 5 || jour.filter((p) => p.a === a).length >= 2) throw new RuleError("trop-propose");
  if (sorte === "alliance") { const no = peutInviter(enJeu(m), de, a, m.g.alliances.membres); if (no) throw new RuleError(no); } else if (accord(m, sorte as "treve" | "partage", de, a, t)) throw new RuleError("deja-accord");
  m.propositions.push({ id: m.uid(), sorte: sorte as Accord, de, a, jusqua: t + 3 * JOUR, le: t, statut: "ATTENTE" }); dire(m, { k: "propose", s: de, o: a, x: sorte as string, to: [de, a] });
}
export function repondre(m: Monde, id: string, prop: string, oui: boolean, t: number): void {
  const p = m.propositions.find((x) => x.id === prop && x.a === id); if (!p) throw new RuleError("offre-absente"); if (p.statut !== "ATTENTE" || p.jusqua <= t || qui(m, p.de).statut !== "ACTIF") throw new RuleError("offre-absente"); actif(m, id, t);
  if (!oui) { p.statut = "REFUSEE"; dire(m, { k: "refuse", s: id, o: p.de, x: p.sorte, to: [id, p.de] }); return; }
  if (p.sorte !== "alliance") { if (accord(m, p.sorte, p.de, id, t)) throw new RuleError("deja-accord"); m.accords.push({ id: m.uid(), sorte: p.sorte, a: p.de, b: id, fin: t + m.g.alliances.accord * JOUR, rompu: false }); p.statut = "ACCEPTEE"; dire(m, { k: "accord", s: p.de, o: id, x: p.sorte, to: [p.de, id] }); return; }
  const all = enJeu(m), no = peutInviter(all, p.de, id, m.g.alliances.membres); if (no) throw new RuleError(no); const home = allianceDe(all, p.de) ?? allianceDe(all, id), seuls = [camp(m, p.de), camp(m, id)].filter((c) => c.startsWith("j:")); p.statut = "ACCEPTEE";
  const neuf = m.uid(), x = home ?? { id: neuf, graine: graineDe(neuf), membres: [] as string[], depuis: m.jour, finJour: m.g.alliances.duree ? m.jour + m.g.alliances.duree : null, dissoute: false }; if (!home) m.alliances.push(x); for (const k of [p.de, id]) if (!x.membres.includes(k)) x.membres.push(k);
  // les marques posées seul rejoignent celles de l'alliance
  for (const z of m.zones) for (const c of seuls) if (z.marques[c]) { z.marques[`a:${x.id}`] = (z.marques[`a:${x.id}`] ?? 0) + z.marques[c]!; delete z.marques[c]; if (z.tenue === c) z.tenue = `a:${x.id}`; }
  for (const k of [p.de, id]) qui(m, k).c.allie = true; dire(m, { k: "alliance", s: p.de, o: id });
}
/** Quitter son alliance : quelques points, et l'histoire s'en souvient. Une alliance d'une seule personne n'existe plus. */
export function quitter(m: Monde, id: string, t: number, o: { libre?: boolean } = {}): void {
  const j = qui(m, id), a = allianceDe(enJeu(m), id); if (!a) throw new RuleError("sans-alliance"); a.membres = a.membres.filter((k) => k !== id);
  if (!o.libre) { actif(m, id, t); j.c.trahi = true; points(m, id, -m.g.alliances.rupture, "rupture"); dire(m, { k: "rupture", s: id, n: m.g.alliances.rupture }); }
  if (a.membres.length < 2) dissoudre(m, a.id);
}
export function dissoudre(m: Monde, id: string): void { const a = m.alliances.find((x) => x.id === id && !x.dissoute); if (!a) throw new RuleError("sans-alliance"); a.dissoute = true; for (const z of m.zones) { delete z.marques[`a:${id}`]; if (z.tenue === `a:${id}`) z.tenue = null; } }
export function rompreAccord(m: Monde, id: string, acc: string, t: number): void {
  const x = m.accords.find((k) => k.id === acc && !k.rompu && k.fin > t && (k.a === id || k.b === id)); if (!x) throw new RuleError("offre-absente"); actif(m, id, t); x.rompu = true; const o = x.a === id ? x.b : x.a; qui(m, id).c.trahi = true; points(m, id, -m.g.alliances.rupture, "rupture", o); dire(m, { k: "accord-rompu", s: id, o, x: x.sorte });
}
/** Ne plus rien recevoir de quelqu'un. Personne ne le sait, sauf soi. */
export function bloquer(m: Monde, id: string, o: string, oui: boolean): void { const j = qui(m, id); if (id === o) throw new RuleError("soi-meme"); qui(m, o); j.bloques = oui ? [...new Set([...j.bloques, o])] : j.bloques.filter((k) => k !== o); if (oui) for (const p of m.propositions) if (p.statut === "ATTENTE" && p.de === o && p.a === id) p.statut = "REFUSEE"; }

/** Donner des points : seulement si une loi le permet, sous son plafond, et une fois par jour à la même personne. */
export function donner(m: Monde, de: string, a: string, n: unknown, t: number, deja: number): void {
  const j = actif(m, de, t), max = actives(loisEnCours(m), "transfert")[0]?.v.n ?? 0; if (!max) throw new RuleError("don-ferme"); if (de === a) throw new RuleError("soi-meme"); const o = qui(m, a); if (o.statut !== "ACTIF" || o.bloques.includes(de)) throw new RuleError("bloque");
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || deja + n > max || n > Math.max(0, j.points - j.depense)) throw new RuleError("don-trop-grand"); points(m, de, -n, "don", a, "DON"); points(m, a, n, "don", de, "DON"); dire(m, { k: "don", s: de, o: a, n });
}

/** Écrire une loi : payée tout de suite, contrôlée, puis relue par un adulte si le réglage le demande. */
export function ecrire(m: Monde, id: string, code: unknown, v: unknown, t: number): LoiC {
  const j = actif(m, id, t), c = contexteC(m, j), attente = m.lois.filter((l) => l.statut === "RELECTURE"), x = controler(code, v, { ...c, actives: [...c.actives, ...attente] }); if (!x.ok) throw new RuleError(x.refus);
  const jours = m.g.lois[x.code].jours, l: LoiC = { id: m.uid(), code: x.code, v: x.v, par: id, cout: x.cout, statut: x.relire ? "RELECTURE" : "ACTIVE", fin: jours ? m.jour + jours : null, le: t }; j.depense += x.cout; m.journal.push({ joueur: id, delta: 0, genre: "DEPENSE", motif: `loi:${x.code}:${x.cout}`, avec: null, apres: j.points }); m.lois.push(l);
  if (x.relire) dire(m, { k: "loi-relecture", s: id, x: x.code, to: [id] }); else enVigueur(m, l, t); return l;
}
function enVigueur(m: Monde, l: LoiC, t: number): void { l.statut = "ACTIVE"; const j = qui(m, l.par); j.c.lois++; titre(m, j, "plume-de-la-loi"); dire(m, { k: "loi", s: l.par, x: l.code, n: l.cout, ...(l.v.a !== undefined ? { z: l.v.a } : {}) }); objectif(m, j, t); }
/** La relecture d'un adulte. Refusée, la loi est remboursée. Acceptée, elle est contrôlée une dernière fois : le jeu a pu bouger. */
export function relire(m: Monde, id: string, oui: boolean, t: number): void {
  const l = m.lois.find((x) => x.id === id && x.statut === "RELECTURE"); if (!l) throw new RuleError("offre-absente"); const j = qui(m, l.par), rendre = () => { l.statut = "REFUSEE"; j.depense -= l.cout; m.journal.push({ joueur: j.id, delta: 0, genre: "DEPENSE", motif: `loi-rendue:${l.code}:${l.cout}`, avec: null, apres: j.points }); dire(m, { k: "loi-refusee", s: j.id, x: l.code, to: [j.id] }); };
  if (!oui) { rendre(); return; } j.depense -= l.cout; const x = controler(l.code, l.v, contexteC(m, j)); j.depense += l.cout; if (!x.ok) { rendre(); return; } const jours = m.g.lois[l.code].jours; l.fin = jours ? m.jour + jours : null; enVigueur(m, l, t);
}
