/**
 * Une image d'un écran de choix, avec un choix déjà posé et la place du panneau : `partie.mts` montre l'histoire, `pose.mts` ce qu'on a sous le doigt.
 *   banc3d/lance.sh pose.mts <univers> <mode> <dossier> [LxH] [niveau]     SEED, MANCHES, N, VARIANTE, CHOIX (JSON), BAS et DROITE (part d'écran couverte), PANNEAU et LARGEUR (celle des commandes du choix), PHASE=question, NOM
 */
import { mkdirSync, writeFileSync } from "node:fs"; import { E, UNIVERS, monteAuBanc, partie, taille } from "./outils.mts";
const [u = "furtive", mode = "la-cible", dir = "/tmp/banc3d/images", size = "390x844", niv = "haute"] = process.argv.slice(2), T = taille(size), nom = E.NOM ?? "pose"; mkdirSync(dir, { recursive: true });
const p = partie(UNIVERS[u]?.code ?? u, mode, { N: E.N ? Number(E.N) : undefined, graine: Number(E.SEED ?? 7), variante: E.VARIANTE, semaine: Number(E.SEMAINE ?? 1), court: E.COURT === "1" }); for (let i = 0; i < Number(E.MANCHES ?? 0); i++) if (p.manche(E.JUSTE ? Number(E.JUSTE) : undefined).fin) break;
const b = await monteAuBanc(u, mode, p.modele(true), T, niv as "haute", dir), q = E.PHASE === "question"; b.s.set(p.modele(true)); b.s.phase("choix"); await b.tic(0.4); b.s.set(p.modele(!q, E.CHOIX ? JSON.parse(E.CHOIX) : undefined)); b.s.cadre(Number(E.BAS ?? 0), Number(E.DROITE ?? 0), q ? 0 : Number(E.PANNEAU ?? 0), Number(E.LARGEUR ?? 1)); b.s.phase(q ? "question" : "choix"); await b.tic(1.8); b.photo(nom);
writeFileSync(`${dir}/${nom}.json`, JSON.stringify(b.places().map((x) => ({ ...x, x: x.x / T[0], y: x.y / T[1], r: x.r / T[1] })))); process.exit(0);
