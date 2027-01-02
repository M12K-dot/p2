/**
 * Photographie une vraie partie en volume :
 *   banc3d/lance.sh partie.mts <univers> <mode> <dossier> [LxH] [niveau] [scénario]
 * scénario : choix | vise | question | entree:n | recit:n (n images) | tout (choix, question, puis le récit).
 * Réglages : N joueurs, SEED, VARIANTE, SEMAINE, MANCHES déjà jouées (JUSTE=1 : toutes réussies, 0 : toutes ratées), CHOIX (JSON) du joueur, RATE=1, CHERCHE=<fait> à voir,
 * LIEUX=1 écrit les points à toucher à côté de l'image,
 * PAS secondes entre deux images, DEBUT, SONS=1, PLACES=1, REDUIT=1, VISE=<point>, DUREE=1, MOI=<siège>.
 */
import { mkdirSync, writeFileSync } from "node:fs"; import { E, UNIVERS, monteAuBanc, partie, taille } from "./outils.mts";
const [u = "furtive", mode = "la-cible", dir = "/tmp/banc3d/images", size = "390x844", niv = "haute", scen = "choix"] = process.argv.slice(2), T = taille(size); mkdirSync(dir, { recursive: true });
const p = partie(UNIVERS[u]?.code ?? u, mode, { N: E.N ? Number(E.N) : undefined, graine: Number(E.SEED ?? 7), variante: E.VARIANTE, semaine: Number(E.SEMAINE ?? 1), court: E.COURT === "1" }); for (let i = 0; i < Number(E.MANCHES ?? 0); i++) if (p.manche(E.JUSTE ? Number(E.JUSTE) : undefined).fin) break;
const b = await monteAuBanc(u, mode, p.modele(true), T, niv as "haute", dir), vise = Number(E.VISE ?? 0), choix = E.CHOIX ? JSON.parse(E.CHOIX) : undefined, haut = T[0] < T[1]; b.s.set(p.modele(true)); const nom = (x: string) => (E.NOM ? `${E.NOM}-${x}` : x);
const questionne = async () => { b.s.set(p.modele(false, choix ?? { at: vise })); b.s.cadre(haut ? 0.6 : 0, haut ? 0 : 0.4); b.s.phase("question"); await b.tic(1.6); b.photo(nom("question")); };
if (scen.startsWith("entree")) { void b.s.entree(); for (let i = 0; i < Number(scen.split(":")[1] ?? 6); i++) { await b.tic(Number(E.PAS ?? 0.45)); b.photo(nom(`e${i}`)); } process.exit(0); }
b.s.cadre(0, 0, haut ? 0.25 : 0.21, haut ? 1 : 0.52); b.s.phase("choix"); await b.tic(1.5); if (scen === "choix" || scen === "tout") b.photo(nom("choix")); if (E.LIEUX) writeFileSync(`${dir}/${nom("choix")}.json`, JSON.stringify(b.places().map((q) => ({ ...q, x: q.x / T[0], y: q.y / T[1], r: q.r / T[1] }))));
if (scen === "vise") { for (let q = 0; q < 24; q++) { const c = b.places()[vise]!; b.s.vise({ x: c.x, y: c.y, force: Math.min(1, q / 10), x0: T[0] / 2, y0: T[1] * 0.8 }); await b.tic(1 / 30); } b.photo(nom("vise")); }
if (scen === "question" || scen === "tout") await questionne();
if (scen.startsWith("recit") || scen === "tout") {
  let avant = p.modele(false), o = null as ReturnType<typeof p.manche> | null; for (let i = 0; i < 40; i++) { avant = p.modele(false); o = p.manche(E.RATE ? 0 : 1, i || !E.CHERCHE ? choix : undefined, E.TOUS ? Number(E.TOUS) : undefined); if (!E.CHERCHE || o.faits.some((x) => x.k === E.CHERCHE) || o.fin) break; }
  console.log("faits", o!.faits.map((x) => `${x.k}${x.s ?? ""}${x.o !== undefined ? `>${x.o}` : ""}${x.t !== undefined ? `@${x.t}` : ""}${x.n !== undefined ? `=${x.n}` : ""}`).join(" "), o!.fin ? `fin ${o!.fin.reason}` : ""); b.s.cadre(0, 0); b.s.set({ ...avant, pick: o!.moi }); await b.tic(0.3);
  let fini = false, t = 0; void b.s.play(o!.faits, p.modele(!o!.fin)).then(() => { fini = true; }); if (E.DEBUT) { await b.tic(Number(E.DEBUT)); t = Number(E.DEBUT); } const pas = Number(E.PAS ?? 0.35), n = Number(scen.split(":")[1] ?? 12);
  for (let i = 0; i < n && !fini; i++) { await b.tic(pas); t += pas; b.photo(nom(`r${String(i).padStart(2, "0")}`)); } if (E.DUREE) { while (!fini && t < 30) { await b.tic(0.1); t += 0.1; } console.log("durée", t.toFixed(1)); } if (E.APRES) { await b.tic(Number(E.APRES)); b.photo(nom("apres")); }
}
process.exit(0);
