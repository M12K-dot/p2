/**
 * La grande campagne : le monde qu'une base garde, et ce qu'on en lit.
 *
 * Tout est pur. Le serveur charge un `Monde`, appelle une action, puis enregistre ce qui a
 * changé, l'écriture du journal des points et le fil. Aucune fonction d'ici ne lit l'heure :
 * on la lui donne. `points` est la seule porte par laquelle un total bouge.
 */
import { levelOf, RuleError } from "../../moteur";
import type { Difficulty } from "../../../rng";
import { allianceDe, allies, partage } from "./alliances";
import { actives, type Contexte, type Valeurs } from "./lois";
import type { Accord, Affrontement, Colonie, Epreuve, Evenement, Loi, Mission, Objectif, Profil, Titre } from "./noms";
import type { Compteurs } from "./objectifs";
import { valeur } from "./points";
import type { Reglages } from "./reglages";

export const HEURE = 3_600_000, JOUR = 24 * HEURE;
export type Statut = "ACTIF" | "PARTI" | "EXCLU";
export type Stats = { actions: number; reponses: number; justes: number; duels: number; gagnes: number; missions: number; passages: number; captures: number; evasions: number; roi: number; meilleur: number; jours: number; /** Dernier jour où une réponse a été juste. */ bon: number };
export const STATS: Stats = { actions: 0, reponses: 0, justes: 0, duels: 0, gagnes: 0, missions: 0, passages: 0, captures: 0, evasions: 0, roi: 0, meilleur: 0, jours: 0, bon: 0 };
export type Joueur = {
  id: string; /** Un guerrier de l'arène : il joue tout seul, une fois par jour. */ guerrier: boolean; niveau: number; graine: number; profil: Profil; objectif: Objectif; c: Compteurs; zone: number | null; points: number; depense: number;
  elan: number; elanLe: number; captif: number | null; abri: number | null; relique: boolean; vuLe: number; statut: Statut; stats: Stats; titres: Titre[]; bloques: string[]; ecole: string | null; classe: string | null; /** Rang de l'Académie à l'inscription. */ rang: number; objectifFait: boolean; gagnant: boolean; place: number | null;
};
export type Zone = { id: string; code: Colonie; difficulte: Difficulty; seuil: number; matieres: string[]; fermeeJusqua: number | null; relique: boolean; /** Réussites de territoire par camp. */ marques: Record<string, number>; tenue: string | null };
export type AllianceC = { id: string; graine: number; membres: string[]; depuis: number; finJour: number | null; dissoute: boolean };
export type AccordC = { id: string; sorte: Exclude<Accord, "alliance">; a: string; b: string; fin: number; rompu: boolean };
export type Proposition = { id: string; sorte: Accord; de: string; a: string; jusqua: number; le: number; statut: "ATTENTE" | "ACCEPTEE" | "REFUSEE" | "EXPIREE" };
export type LoiC = { id: string; code: Loi; v: Valeurs; par: string; cout: number; statut: "RELECTURE" | "ACTIVE" | "REFUSEE" | "FINIE"; /** Dernier jour ; null : jusqu'à la fin. */ fin: number | null; le: number };
export type Reponses = { score: number; force: number; ms: number };
/** Un affrontement qui attend quelqu'un d'autre : duel, duel d'équipe, piège posé. */
export type Defi = { id: string; sorte: "duel" | "equipe" | "embuscade"; zone: number; par: string; contre: string | null; fin: number; statut: "OUVERT" | "RESOLU" | "EXPIRE"; attaque: string[]; defense: string[]; issue: { gagne: 0 | 1 | null; points: number } | null; le: number };
/** Une série de questions d'un joueur. Les énoncés restent côté serveur. */
export type Essai = { id: string; par: string; sorte: Epreuve; zone: number; defi: string | null; cote: 0 | 1; cfg: { contre?: string; vers?: number; handicap?: string; matiere?: string; mission?: string }; difficultes: Difficulty[]; matieres: (string | null)[]; rep: Reponses[]; statut: "ENCOURS" | "FINI" | "ABANDON"; le: number };
export type MissionC = { id: string; sorte: Mission; zone: number; finJour: number; besoin: number; faits: string[]; statut: "OUVERTE" | "REUSSIE" | "FINIE" };
export type EvenementC = { id: string; sorte: Evenement; zone: number; jour: number; statut: "ANNONCE" | "ENCOURS" | "FINI"; pris: boolean };
export type Ecriture = { joueur: string; delta: number; genre: "GAIN" | "PERTE" | "DON" | "DEPENSE"; motif: string; avec: string | null; apres: number };
export type Fait = { k: string; s?: string; o?: string; z?: number; n?: number; x?: string; /** Seulement pour eux. */ to?: string[] };
export type Monde = {
  g: Reglages; debut: number; jour: number; jours: number; fini: boolean; roi: { vie: number; max: number } | null; zones: Zone[]; gens: Map<string, Joueur>; alliances: AllianceC[]; accords: AccordC[]; propositions: Proposition[]; lois: LoiC[]; defis: Defi[]; missions: MissionC[]; evenements: EvenementC[];
  /** Ce que l'action écrit, à enregistrer avec elle. */
  journal: Ecriture[]; fil: Fait[]; uid(): string;
};

// ───────── lire le monde ─────────

export const qui = (m: Monde, id: string): Joueur => { const j = m.gens.get(id); if (!j) throw new RuleError("invalide"); return j; };
export const enJeu = (m: Monde) => m.alliances.filter((a) => !a.dissoute);
export const loisEnCours = (m: Monde) => m.lois.filter((l) => l.statut === "ACTIVE");
export const evenement = (m: Monde) => m.evenements.find((e) => e.statut === "ENCOURS") ?? null;
export const annonce = (m: Monde) => m.evenements.find((e) => e.statut === "ANNONCE") ?? null;
export const jourDe = (m: Pick<Monde, "debut">, t: number) => Math.floor((t - m.debut) / JOUR) + 1;
/** Un élève absent depuis quelques jours se repose : on ne peut plus le défier, et il garde tout. */
export const auRepos = (m: Monde, j: Joueur, t: number) => !j.guerrier && t - j.vuLe > m.g.protection.repos * JOUR;
export const captif = (j: Joueur, t: number) => j.captif !== null && j.captif > t;
export const abrite = (j: Joueur, t: number) => j.abri !== null && j.abri > t;
export const presents = (m: Monde, z: number) => [...m.gens.values()].filter((j) => j.zone === z && j.statut === "ACTIF");
export const camp = (m: Monde, id: string) => { const a = allianceDe(enJeu(m), id); return a ? `a:${a.id}` : `j:${id}`; };
export const duCamp = (m: Monde, c: string): string[] => (c.startsWith("a:") ? enJeu(m).find((a) => a.id === c.slice(2))?.membres ?? [] : m.gens.has(c.slice(2)) ? [c.slice(2)] : []);
export const ouvert = (m: Monde, k: Affrontement) => m.g.ouverts.includes(k) || actives(loisEnCours(m), "epreuves").some((l) => l.v.epreuve === k);
export const treve = (m: Monde, z: number) => evenement(m)?.sorte === "calme" || actives(loisEnCours(m), "treve").some((l) => l.v.a === z);
export const accord = (m: Monde, sorte: AccordC["sorte"], a: string, b: string, t: number) => m.accords.find((x) => x.sorte === sorte && !x.rompu && x.fin > t && ((x.a === a && x.b === b) || (x.a === b && x.b === a))) ?? null;
export const meneur = (m: Monde): string | null => { const l = [...m.gens.values()].filter((j) => j.statut === "ACTIF"), top = Math.max(0, ...l.map((j) => j.points)); return top > 0 ? l.find((j) => j.points === top)!.id : null; };
export const vautC = (m: Monde, j: Joueur) => valeur(m.g, { rang: j.rang + Math.floor(j.points / 100), profil: j.profil }, j.id === meneur(m) && (evenement(m)?.sorte === "chasse" || actives(loisEnCours(m), "prime").length > 0));
export const dispoC = (j: Joueur) => Math.max(0, j.points - j.depense);
export const fermee = (z: Zone, t: number) => z.fermeeJusqua !== null && z.fermeeJusqua > t;
export const seuilC = (m: Monde, z: number) => actives(loisEnCours(m), "seuil").find((l) => l.v.a === z)?.v.n ?? m.zones[z]!.seuil;
const voisine = (n: number, a: number, b: number) => a !== b && ((a + 1) % n === b || (b + 1) % n === a);
export const relieC = (m: Monde, a: number, b: number) => voisine(m.zones.length, a, b) || actives(loisEnCours(m), "passage").some((l) => (l.v.a === a && l.v.b === b) || (l.v.a === b && l.v.b === a));
/** Peut-on entrer là ? On choisit librement sa première colonie, parmi celles dont on a le seuil. */
export const peutAller = (m: Monde, j: Joueur, to: number, t: number) => !!m.zones[to] && to !== j.zone && !fermee(m.zones[to]!, t) && j.points >= seuilC(m, to) && (j.zone === null || relieC(m, j.zone, to));
export const contexteC = (m: Monde, j: Joueur): Contexte => ({ reglages: m.g, actives: loisEnCours(m), colonies: m.zones.length, relie: (a, b) => relieC(m, a, b), dispo: dispoC(j), sommet: Math.max(0, ...[...m.gens.values()].map((x) => x.points)), reste: m.jours - m.jour, tard: 3, remise: j.profil === "negociateur" ? 20 : 0 });
export const difficulteC = (m: Monde, z: number, base: Difficulty): Difficulty => levelOf(Math.round((base + m.zones[z]!.difficulte) / 2));
/** L'élan revient tout seul, au fil des heures, et s'accumule pendant une absence. */
export const elanA = (m: Pick<Monde, "g">, j: Joueur, t: number) => Math.min(m.g.elan.max, j.elan + Math.max(0, Math.floor((t - j.elanLe) / (JOUR / m.g.elan.jour))));
export function depenser(m: Monde, j: Joueur, n: number, t: number): void {
  const have = elanA(m, j, t); if (have < n) throw new RuleError("sans-elan"); const pas = JOUR / m.g.elan.jour;
  // on garde l'heure du dernier point rendu : dépenser ne remet pas le compteur à zéro
  j.elanLe = have >= m.g.elan.max ? t : j.elanLe + Math.floor((t - j.elanLe) / pas) * pas; j.elan = have - n;
}

// ───────── écrire le monde ─────────

/** La seule porte des points : jamais sous zéro, toujours écrite au journal. Rend ce qui a vraiment bougé. */
export function points(m: Monde, id: string, n: number, motif: string, avec: string | null = null, genre?: Ecriture["genre"]): number {
  const j = qui(m, id), d = n < 0 ? -Math.min(j.points, -n) : n; if (!d) return 0;
  j.points += d; j.stats.meilleur = Math.max(j.stats.meilleur, j.points); m.journal.push({ joueur: id, delta: d, genre: genre ?? (d > 0 ? "GAIN" : "PERTE"), motif, avec, apres: j.points }); return d;
}
/** Un guerrier allié n'apporte rien à son camp tant qu'aucun vrai élève du camp n'a réussi, ce jour-là ou la veille. */
export const porte = (m: Monde, id: string, l: readonly string[] = allianceDe(enJeu(m), id)?.membres ?? []) => { if (!qui(m, id).guerrier) return true; const vrais = l.map((k) => qui(m, k)).filter((j) => !j.guerrier); return !vrais.length || vrais.some((j) => j.stats.bon >= m.jour - 1 && j.stats.bon > 0); };
/** Un gain d'épreuve : l'alliance et les partages en ont leur part. */
export function gagner(m: Monde, id: string, n: number, motif: string, t: number, avec: string | null = null): number {
  const got = points(m, id, n, motif, avec); if (got <= 0) return got;
  for (const x of m.accords) if (x.sorte === "partage" && !x.rompu && x.fin > t && (x.a === id || x.b === id)) { const part = Math.floor(got * (m.g.alliances.partage / 100)), o = x.a === id ? x.b : x.a; if (part && qui(m, o).statut === "ACTIF" && porte(m, id, [id, o])) { points(m, id, -part, "partage", o, "DON"); points(m, o, part, "partage", id, "DON"); } }
  if (actives(loisEnCours(m), "pacte").length && porte(m, id)) { const a = allianceDe(enJeu(m), id), q = partage(got, m.g.alliances.partage, a?.membres.length ?? 1); if (a && q) for (const k of a.membres) if (k !== id) points(m, k, q, "pacte", id); }
  return got;
}
export const dire = (m: Monde, f: Fait) => { m.fil.push(f); };
export const titre = (m: Monde, j: Joueur, x: Titre) => { if (!j.titres.includes(x)) { j.titres.push(x); dire(m, { k: "titre", s: j.id, x }); } };
export const sontAllies = (m: Monde, a: string, b: string) => allies(enJeu(m), a, b);
/** Capturé : on ne joue plus que son évasion, et la porte s'ouvre toute seule après quelques heures. */
export function capturer(m: Monde, j: Joueur, t: number): void { j.captif = t + m.g.protection.capture * HEURE; j.abri = null; }
