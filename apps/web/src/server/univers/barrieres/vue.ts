import "server-only";
import { z } from "zod";
import { fighterOf, generate, localeOfGenerator, sceaux, shortName, type Look } from "@p2/pedagogy";
import { system } from "../../db";
import { viewOf, type ExerciseView } from "../../learning/service";
import { poolFor, studentOf, subjectName } from "../service";
import { topicsOf } from "../basket";
import { introuvable } from "./campagnes";
import { charger, essai, questionsOf } from "./monde";
import { sync } from "./jeu";

/**
 * La campagne, telle qu'un élève a le droit de la voir. Ne sortent jamais d'ici : l'objectif et le
 * profil des autres, les points qu'on ne doit pas connaître, la place d'un piège, le fait qu'un
 * joueur soit un guerrier, le vrai nom de quelqu'un.
 */
const L = sceaux.loi;
type Lang = "fr" | "en";
export type Personne = { id: string; nom: string; look: Look; moi: boolean; allie: boolean; /** null : on ne sait pas où. */ zone: number | null; points: number | null; valeur: number | null; alliance: string | null; etat: "repos" | "captif" | null; relique: boolean; bloque: boolean };
export type AllianceVue = { id: string; graine: number; membres: string[]; mienne: boolean };
export type Rang = { rang: number; id: string; points: number | null };
export type FilVue = { id: number; jour: number; k: string; s: string | null; o: string | null; z: number | null; n: number | null; x: string | null; prive: boolean };
export type CampagneVue = {
  id: string; name: string; format: sceaux.loi.Format; version: number; status: "PREPAREE" | "OUVERTE" | "FINIE" | "ANNULEE"; jour: number; jours: number; fin: string; now: string; code: string | null; hote: boolean;
  zones: { code: sceaux.loi.Colonie; difficulte: number; seuil: number; fermee: boolean; passage: boolean; relique: boolean; treve: boolean; tenue: { alliance: string | null; joueur: string | null } | null; monde: number; missions: number; matieres: string[]; marque: number; meilleure: number }[];
  gens: Personne[]; alliances: AllianceVue[]; ouverts: sceaux.loi.Affrontement[]; lois: { id: string; code: sceaux.loi.Loi; v: sceaux.loi.Valeurs; par: string; reste: number | null; relecture: boolean }[]; missions: { id: string; sorte: sceaux.loi.Mission; zone: number; reste: number; besoin: number; faits: number; moi: boolean }[];
  evenement: { sorte: sceaux.loi.Evenement; zone: number } | null; annonce: { sorte: sceaux.loi.Evenement; zone: number; dans: number } | null; roi: { vie: number; max: number } | null;
  defis: { id: string; sorte: "duel" | "equipe"; de: string; contre: string; zone: number; fin: string; /** 1 : on me défie ou l'on défie les miens. */ cote: 0 | 1; ajouer: boolean }[]; recues: { id: string; sorte: sceaux.loi.Accord; de: string; fin: string }[]; envoyees: { sorte: sceaux.loi.Accord; a: string }[]; accords: { id: string; sorte: "treve" | "partage"; avec: string; fin: string }[];
  classements: { general: Rang[]; colonie: Rang[]; alliances: { rang: number; id: string; points: number; membres: number }[]; ecoles: { rang: number; nom: string; points: number; membres: number; mienne: boolean }[]; classes: { rang: number; nom: string; points: number; membres: number; mienne: boolean }[] }; joueurs: number;
  fil: FilVue[]; subjects: Record<string, string>; matieres: string[]; couts: Record<sceaux.loi.Epreuve, number>;
  moi: { id: string; profil: sceaux.loi.Profil; objectif: sceaux.loi.Objectif; fait: number; cible: number; atteint: boolean; zone: number | null; points: number; dispo: number; elan: number; elanMax: number; prochain: string | null; captif: string | null; abri: string | null; relique: boolean; statut: sceaux.loi.Statut; titres: sceaux.loi.Titre[]; stats: sceaux.loi.Stats; rang: number | null; prix: Record<sceaux.loi.Loi, number>; don: number; piege: number | null; rupture: number; membres: number; xp: number | null; gagnant: boolean; journal: { jour: number; delta: number; motif: string; avec: string | null; apres: number }[] };
  essai: { id: string; sorte: sceaux.loi.Epreuve; rang: number; total: number; zone: number; cfg: sceaux.loi.Essai["cfg"]; justes: boolean[]; question: ExerciseView } | null;
};

/** `since` : la version déjà connue ; null si rien n'a bougé. */
export async function voir(userId: string, id: string, o: { since?: number; now?: Date; lang?: Lang } = {}): Promise<CampagneVue | null> {
  const now = o.now ?? new Date(), t = now.getTime(), lang = o.lang ?? "fr", db = system("vue d'une campagne : inscription vérifiée ici, secrets filtrés ici");
  const p = z.uuid().safeParse(id).success ? await db.barrierParticipant.findUnique({ where: { campaignId_studentId: { campaignId: id, studentId: userId } } }) : null; if (!p || p.state === "EXCLU") throw introuvable(lang);
  await sync(id, now); const c = await db.barrierCampaign.findUniqueOrThrow({ where: { id } }), paye = await db.barrierParticipant.findUniqueOrThrow({ where: { id: p.id }, select: { xp: true } }); if (o.since !== undefined && c.version === o.since) return null;
  const { m, basket } = await db.$transaction((tx) => charger(tx, id, now)), moi = m.gens.get(p.id)!, tous = [...m.gens.values()], la = tous.filter((j) => j.statut === "ACTIF"), alls = L.enJeu(m), mine = L.allianceDe(alls, moi.id), lois = L.loisEnCours(m), registre = L.actives(lois, "registre").length > 0 || m.fini, allie = (k: string) => L.sontAllies(m, moi.id, k);
  const sait = (j: sceaux.loi.Joueur) => registre || j.id === moi.id || allie(j.id) || (moi.zone !== null && j.zone === moi.zone && j.statut === "ACTIF");
  const feed = await db.barrierFeed.findMany({ where: { campaignId: id, OR: [{ audience: { isEmpty: true } }, { audience: { has: moi.id } }] }, orderBy: { seq: "desc" }, take: 40 }), ledger = await db.barrierPoint.findMany({ where: { participantId: moi.id }, orderBy: { seq: "desc" }, take: 30 });
  const trial = await db.barrierTrial.findFirst({ where: { participantId: moi.id, state: "ENCOURS" } }), sent = m.propositions.filter((x) => x.statut === "ATTENTE" && x.jusqua > t), dfs = m.defis.filter((d) => d.sorte !== "embuscade" && d.statut === "OUVERT" && d.fin > t && [d.par, d.contre!].some((k) => k === moi.id || (d.sorte === "equipe" && allie(k))));
  // qui faut-il montrer : ceux d'ici, les miens, les premiers, et ceux dont le fil parle
  const general = L.classer(m.fini ? tous.filter((j) => j.statut !== "EXCLU") : la, (j) => j.points), rang = general.find((x) => x.id === moi.id)?.rang ?? null, ici = moi.zone === null ? [] : L.classer(L.presents(m, moi.zone), (j) => j.points), top = general.slice(0, 12), used = new Set<string>([moi.id, ...top.map((x) => x.id), ...ici.slice(0, 60).map((x) => x.id), ...(mine?.membres ?? []), ...alls.flatMap((a) => a.membres), ...sent.flatMap((x) => [x.de, x.a]), ...dfs.flatMap((d) => [d.par, d.contre!]), ...m.accords.flatMap((a) => [a.a, a.b]), ...lois.map((l) => l.par), ...feed.flatMap((f) => [f.actorId, f.targetId]), ...ledger.map((l) => l.otherId), ...moi.bloques].filter((x): x is string => !!x && m.gens.has(x)));
  const pool = await db.$transaction(async (tx) => topicsOf(await poolFor(tx, userId, await studentOf(userId)), basket, { whole: false, withShapes: false })), codes = [...new Set([...pool.map((x) => x.subject), ...m.zones.flatMap((x) => x.matieres)])], names = await db.subject.findMany({ where: { code: { in: codes } }, select: { code: true, name: true, nameEn: true } });
  const groupes = async (key: "ecole" | "classe", nom: (ids: string[]) => Promise<Map<string, string>>, min: number) => { const l = L.parGroupe(tous.filter((j) => !j.guerrier && j.statut !== "EXCLU").map((j) => ({ groupe: j[key], points: j.points })), min); if (l.length < 2) return []; const n = await nom(l.map((x) => x.groupe)); return l.slice(0, 20).map((x) => ({ rang: x.rang, nom: n.get(x.groupe) ?? "", points: x.points, membres: x.membres, mienne: x.groupe === moi[key] })); };
  const e = trial ? essai(trial) : null, q = trial ? questionsOf(trial)[e!.rep.length] : undefined, ev = L.evenement(m), an = L.annonce(m), elan = L.elanA(m, moi, t), pas = L.JOUR / m.g.elan.jour, me = (k: string | null) => (k && m.gens.has(k) ? k : null);
  // deux participants peuvent porter le même prénom : leur titre les distingue
  const portes = new Map<string, number>(); for (const j of m.gens.values()) { const n = shortName(fighterOf(j.graine, lang).name); portes.set(n, (portes.get(n) ?? 0) + 1); }
  return {
    id, name: c.name, format: c.format, version: c.version, status: c.status, jour: Math.max(1, Math.min(m.jours, m.jour)), jours: m.jours, fin: c.endsAt.toISOString(), now: now.toISOString(), code: c.hostUserId === userId ? c.code : null, hote: c.hostUserId === userId,
    zones: m.zones.map((x, i) => { const s = Object.entries(x.marques).sort((a, b) => b[1] - a[1])[0]; return { code: x.code, difficulte: x.difficulte, seuil: L.seuilC(m, i), fermee: L.fermee(x, t), passage: L.peutAller(m, moi, i, t), relique: x.relique, treve: L.treve(m, i), tenue: x.tenue ? { alliance: x.tenue.startsWith("a:") ? x.tenue.slice(2) : null, joueur: x.tenue.startsWith("j:") ? x.tenue.slice(2) : null } : null, monde: L.presents(m, i).length, missions: m.missions.filter((y) => y.zone === i && y.statut === "OUVERTE").length, matieres: x.matieres.length ? x.matieres : [], marque: x.marques[L.camp(m, moi.id)] ?? 0, meilleure: s?.[1] ?? 0 }; }),
    gens: [...used].map((k) => { const j = m.gens.get(k)!, f = fighterOf(j.graine, lang), s = sait(j); return { id: k, nom: (portes.get(shortName(f.name)) ?? 0) > 1 ? f.name : shortName(f.name), look: f.look, moi: k === moi.id, allie: allie(k), zone: s ? j.zone : null, points: s ? j.points : null, valeur: s ? L.vautC(m, j) : null, alliance: L.allianceDe(alls, k)?.id ?? null, etat: !s ? null : L.captif(j, t) ? "captif" : L.auRepos(m, j, t) ? "repos" : null, relique: s && j.relique, bloque: moi.bloques.includes(k) }; }),
    alliances: alls.map((a) => ({ id: a.id, graine: a.graine, membres: a.membres, mienne: a.id === mine?.id })), ouverts: L.AFFRONTEMENTS.filter((k) => L.ouvert(m, k)), lois: m.lois.filter((l) => l.statut === "ACTIVE" || (l.statut === "RELECTURE" && l.par === moi.id)).map((l) => ({ id: l.id, code: l.code, v: l.v, par: l.par, reste: l.fin === null ? null : Math.max(1, l.fin - m.jour + 1), relecture: l.statut === "RELECTURE" })),
    missions: m.missions.filter((x) => x.statut === "OUVERTE").map((x) => ({ id: x.id, sorte: x.sorte, zone: x.zone, reste: Math.max(1, x.finJour - m.jour + 1), besoin: x.besoin, faits: x.faits.length, moi: x.faits.includes(moi.id) })), evenement: ev ? { sorte: ev.sorte, zone: ev.zone } : null, annonce: an ? { sorte: an.sorte, zone: an.zone, dans: Math.max(1, an.jour - m.jour) } : null, roi: m.roi,
    defis: dfs.map((d) => { const cote: 0 | 1 = d.contre === moi.id || allie(d.contre!) ? 1 : 0; return { id: d.id, sorte: d.sorte as "duel" | "equipe", de: d.par, contre: d.contre!, zone: d.zone, fin: new Date(d.fin).toISOString(), cote, ajouer: !(cote ? d.defense : d.attaque).includes(moi.id) && (d.contre === moi.id || moi.zone === d.zone) }; }),
    recues: sent.filter((x) => x.a === moi.id).map((x) => ({ id: x.id, sorte: x.sorte, de: x.de, fin: new Date(x.jusqua).toISOString() })), envoyees: sent.filter((x) => x.de === moi.id).map((x) => ({ sorte: x.sorte, a: x.a })), accords: m.accords.filter((a) => !a.rompu && a.fin > t && (a.a === moi.id || a.b === moi.id)).map((a) => ({ id: a.id, sorte: a.sorte, avec: a.a === moi.id ? a.b : a.a, fin: new Date(a.fin).toISOString() })),
    classements: {
      general: [...top, ...(rang !== null && !top.some((x) => x.id === moi.id) ? general.filter((x) => x.id === moi.id) : [])].map((x) => ({ rang: x.rang, id: x.id, points: sait(x) ? x.points : null })), colonie: ici.slice(0, 12).map((x) => ({ rang: x.rang, id: x.id, points: x.points })),
      alliances: L.parGroupe(la.map((j) => ({ groupe: L.allianceDe(alls, j.id)?.id ?? null, points: j.points })), 2).slice(0, 12).map((x) => ({ rang: x.rang, id: x.groupe, points: x.points, membres: x.membres })),
      // une école n'apparaît qu'à cinq inscrits : personne ne s'y reconnaît seul
      ecoles: await groupes("ecole", async (ids) => new Map((await db.school.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((s) => [s.id, s.name])), 5), classes: c.format === "INTERCLASSES" ? await groupes("classe", async (ids) => new Map((await db.class.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((s) => [s.id, s.name])), 2) : [],
    }, joueurs: la.length,
    fil: feed.map((f) => ({ id: f.seq, jour: f.day, k: f.kind, s: me(f.actorId), o: me(f.targetId), z: f.colony, n: f.amount, x: f.detail, prive: f.audience.length > 0 })), subjects: Object.fromEntries(names.map((n) => [n.code, subjectName(n, lang)])), matieres: [...new Set(pool.map((x) => x.subject))], couts: m.g.couts,
    moi: {
      id: moi.id, profil: moi.profil, objectif: moi.objectif, fait: L.avanceeC(moi.objectif, moi.c, m.zones.length), cible: L.cibleC(moi.objectif, m.zones.length), atteint: moi.objectifFait, zone: moi.zone, points: moi.points, dispo: L.dispoC(moi), elan, elanMax: m.g.elan.max, prochain: elan >= m.g.elan.max ? null : new Date(moi.elanLe + (Math.floor((t - moi.elanLe) / pas) + 1) * pas).toISOString(), captif: L.captif(moi, t) ? new Date(moi.captif!).toISOString() : null, abri: L.abrite(moi, t) ? new Date(moi.abri!).toISOString() : null,
      relique: moi.relique, statut: moi.statut, titres: moi.titres, stats: moi.stats, rang, prix: Object.fromEntries(L.LOIS.map((k) => [k, L.cout(L.contexteC(m, moi), k)])) as Record<sceaux.loi.Loi, number>, don: L.actives(lois, "transfert")[0]?.v.n ?? 0, piege: m.defis.find((d) => d.sorte === "embuscade" && d.par === moi.id && d.statut === "OUVERT" && d.fin > t)?.zone ?? null, rupture: m.g.alliances.rupture, membres: m.g.alliances.membres, xp: paye.xp, gagnant: moi.gagnant,
      journal: ledger.map((l) => ({ jour: l.day, delta: l.kind === "DEPENSE" ? -Number(l.reason.split(":")[2] ?? 0) * (l.reason.startsWith("loi-rendue") ? -1 : 1) : l.delta, motif: l.reason.split(":").slice(0, 2).join(":"), avec: me(l.otherId), apres: l.balance })),
    },
    essai: trial && e && q ? { id: trial.id, sorte: e.sorte, rang: e.rep.length, total: e.difficultes.length, zone: e.zone, cfg: e.cfg, justes: e.rep.map((x) => x.score >= 0.6), question: viewOf("", { ...generate(q.generator, q.seed, q.difficulty), lang: localeOfGenerator(q.generator) }) } : null,
  };
}
