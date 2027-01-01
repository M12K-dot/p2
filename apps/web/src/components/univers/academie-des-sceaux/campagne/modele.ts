import { sceaux } from "@p2/pedagogy/client";
import type { CampagneScene } from "@p2/game/src/academie-des-sceaux/scenes/barrieres";
import type { SceneEvent, SceneModel } from "@p2/game/src/academie-des-sceaux/types";
import type { AcademieText } from "@/i18n/univers-academie";
import { shortSubject } from "@/lib/matieres-courtes";
import type { CampagneVue, FilVue } from "@/server/univers/barrieres/vue";
import { alerte } from "../narration";

/** De la campagne à la scène, et du fil aux phrases. Rien ici ne décide : le serveur a déjà tranché. */
export type Choix = { sorte: string; on?: string; to?: number; handicap?: string; matiere?: string; mission?: string } | null;
export const personne = (v: CampagneVue, id: string | null) => (id === null ? null : (v.gens.find((g) => g.id === id) ?? null));

/** Ceux que la scène montre : moi, mes alliés d'ici, puis ceux d'en face par points. L'ordre donne leur place. */
export const places = (v: CampagneVue) => { const z = v.moi.zone, l = v.gens.filter((g) => !g.moi && g.zone === z); return [v.gens.find((g) => g.moi)!, ...l.filter((g) => g.allie), ...l.filter((g) => !g.allie).sort((a, b) => Number(b.relique) - Number(a.relique) || (b.points ?? 0) - (a.points ?? 0))].slice(0, 24); };

export function modele(v: CampagneVue, pick: Choix, can: boolean, t: AcademieText, lang: "fr" | "en"): SceneModel {
  const l = places(v), at = (id: string | null) => (id === null ? -1 : l.findIndex((g) => g.id === id)), camp = (id: string | null) => { const k = v.alliances.findIndex((a) => a.id === id); return k < 0 ? null : k + 1; }, here = v.moi.zone ?? 0, on = pick?.on ? at(pick.on) : -1;
  const campagne: CampagneScene = { captif: v.moi.captif !== null, roi: v.roi, monde: v.zones.map((z) => z.monde), captifs: l.flatMap((g, i) => (g.etat === "captif" ? [i] : [])), repos: l.flatMap((g, i) => (g.etat === "repos" ? [i] : [])) };
  const world = {
    round: v.jour, rounds: v.jours, ouverts: v.ouverts, lois: [], offres: [], membres: v.moi.membres, rupture: v.moi.rupture, annonce: null, evenement: v.evenement ? { k: v.evenement.sorte, colonie: v.evenement.zone } : null, campagne,
    zones: v.zones.map((z, i) => ({ code: z.code, difficulte: z.difficulte, seuil: z.seuil, topic: "", subject: "", fermee: z.fermee, relique: z.relique, tenue: z.tenue ? { alliance: camp(z.tenue.alliance), joueur: z.tenue.joueur ? Math.max(0, at(z.tenue.joueur)) : null } : null, forces: 0, passage: z.passage && v.moi.captif === null, piege: v.moi.piege === i, mission: z.missions > 0, treve: z.treve })),
    joueurs: l.map((g) => ({ colonie: g.zone ?? here, points: g.points, valeur: g.valeur, profil: null, alliance: camp(g.alliance), relique: g.relique })),
    moi: { colonie: here, points: v.moi.points, dispo: v.moi.dispo, profil: v.moi.profil, objectif: v.moi.objectif, fait: v.moi.fait, cible: v.moi.cible, serie: 0, cagnotte: 0, relique: v.moi.relique, prix: v.moi.prix, don: v.moi.don },
  } satisfies sceaux.BarrieresView & { campagne: CampagneScene };
  return {
    mode: "la-loi-des-barrieres", world, seats: l.map((g, i) => ({ i, short: g.nom, look: g.look, me: g.moi, team: 0, ready: false })), me: 0, can, picks: [], subjects: Object.fromEntries(Object.entries(v.subjects).map(([k, n]) => [k, shortSubject(k, n, lang)])),
    pick: pick ? { act: pick.sorte, ...(on >= 0 ? { on } : {}), ...(pick.to !== undefined ? { to: pick.to } : {}) } : null, words: { you: t.play.you, calm: t.play.calm, colonies: Object.fromEntries(Object.entries(t.loi.colonies).map(([k, x]) => [k, x[0]])) },
  };
}
/** Le fil, dans les mots de la scène. Ce qui concerne des absents se passe hors de l'image. */
export const evenements = (v: CampagneVue, l: FilVue[]): SceneEvent[] => { const p = places(v), at = (id: string | null) => { const k = p.findIndex((g) => g.id === id); return k < 0 ? undefined : k; }; return [...l].reverse().slice(-14).map((f) => ({ k: f.k, s: at(f.s), o: at(f.o), t: f.z ?? undefined, n: f.n ?? undefined, x: f.x ?? undefined })); };

const signe = (n: number) => (n > 0 ? `+${n}` : String(n));
/** Une ligne du fil, en phrase. Vide si l'on n'a rien à en dire. */
export function phrase(v: CampagneVue, f: FilVue, t: AcademieText): string {
  const l = t.loi, c = l.campagne, brut = c.ev[f.k] ?? l.ev[f.k]; if (!brut) return "";
  const who = (id: string | null) => `${personne(v, id)?.nom ?? ""}${id !== null && id === v.moi.id ? ` (${t.play.you.toLowerCase()})` : ""}`, ou = f.z === null ? "" : (l.colonies[v.zones[f.z]?.code ?? ""]?.[1] ?? ""), x = f.x ?? "";
  const quoi = f.k === "evenement" || f.k === "annonce" ? (f.k === "evenement" ? alerte(t, x, ou) : `${l.evenements[x]?.[0] ?? ""}${x === "maree" || x === "offrande" ? `, ${ou}` : ""}`) : f.k === "titre" ? (c.titresNoms[x]?.[0] ?? "") : f.k === "propose" || f.k === "accord" || f.k === "refuse" || f.k === "accord-rompu" ? (c.accords.noms[x]?.[0] ?? "").toLowerCase() : f.k === "rate" || f.k === "nouvelle-mission" ? (c.epreuves[x]?.[0] ?? "").toLowerCase() : (l.lois[x]?.[0] ?? "").toLowerCase();
  const n = f.n ?? 0; return brut.replace(/\{(\w)\}/g, (_, k: string) => ({ a: who(f.s), b: who(f.o), n: ["don", "chantier-fini", "coup-au-roi"].includes(f.k) ? (f.k === "coup-au-roi" ? `-${n}` : String(n)) : signe(n), t: ou, x: quoi, j: c.jours(n) })[k] ?? "").replace(/^\S/, (y) => y.toUpperCase());
}
/** Pourquoi une ligne du journal des points. */
export const motif = (m: string, t: AcademieText) => { const [k, x] = m.split(":"), c = t.loi.campagne; return `${c.motifs[k!] ?? k}${x ? `${t.colon}${(t.loi.lois[x]?.[0] ?? x).toLowerCase()}` : ""}`; };

/** Une heure dite simplement, à l'heure de Douala : aujourd'hui, demain, ou un jour. */
export function quand(iso: string, now: string, t: AcademieText, lang: "fr" | "en"): string {
  const d = new Date(iso), tz = { timeZone: "Africa/Douala" }, jour = (x: Date) => x.toLocaleDateString("en-CA", tz), h = d.toLocaleTimeString(lang === "en" ? "en-GB" : "fr-FR", { ...tz, hour: "numeric", minute: "2-digit" }).replace(/^0(?=\d)/, "").replace(":", lang === "en" ? ":" : " h "), q = t.loi.campagne.quand, today = new Date(now);
  return jour(d) === jour(today) ? q.aujourdhui(h) : jour(d) === jour(new Date(today.getTime() + 86_400_000)) ? q.demain(h) : q.jour(d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", { ...tz, weekday: "long", day: "numeric", month: "long" }), h);
}
