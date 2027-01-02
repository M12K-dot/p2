/**
 * Photographie les scènes de L'Atelier d'Or, sans navigateur :
 *   npx tsx dev/atelier/scenes.mts <dossier> <mode,mode|tous> [390x330] [manches jouées] [joueurs]
 * Chaque image vient d'une vraie partie du moteur et de vraies leçons. RATE=1 : le premier joueur rate tout.
 * RECIT=1 : le récit de la manche suivante, en vues. VARIANTE, GRAINE, NOM, LANGUE=en.
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { Rng, atelier, botScore, botSkill, engineOf, fighterOf, holdBack, shortName } from "@p2/pedagogy";
import { MODES_ATELIER, mountAtelier, type AtelierModel } from "../../src/atelier-d-or";
import { CLASSES } from "../../../pedagogy/tests/atelier-matiere";
import { matiere } from "../../../pedagogy/tests/univers-sim";
import { MOTS } from "./mots.mjs";
process.on("unhandledRejection", (e) => { console.error("ERREUR", e); });
const [dir = "/tmp", only = "tous", size = "390x330", played = "2", count = ""] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number], NOMS: Record<string, string> = { MATH: "Maths", PHYSICS: "Physique", CHEMISTRY: "Chimie", ANGLAIS: "Anglais", LANGUE_FRANCAISE: "Français", HISTORY: "Histoire", GEOGRAPHY: "Géographie", ECM: "Éducation civique", SCIENCE: "Sciences", COMPUTER_SCIENCE: "Informatique", SVT: "SVT", PCT: "PCT" }; void CLASSES;
for (const mode of only === "tous" ? MODES_ATELIER : only.split(",")) {
  const e = engineOf(atelier.ATELIER, mode)!, n = Number(count) || Math.max(e.seats.fill, e.seats.min), seed = Number(process.env.GRAINE ?? 8), r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), skill: i ? botSkill(r) : 0.85 })), m = matiere(e, { seed, seats: n });
  let s = e.setup({ seed, seats: people.map((p, i) => ({ bot: i > 0, skill: p.skill, team: 0 })), ...m, rules: e.rules.parse({}), difficulty: 1, variant: process.env.VARIANTE ?? e.variants[0]!, short: false, week: 0, saison: { no: 3, semaine: 2, semaines: 4, points: people.map((_, i) => [11, 26, 3, 47, 9, 0, 5, 18][i % 8]!), titre: 1 } });
  const model = (can: boolean): AtelierModel => { const act = can && e.active(s, 0), view = JSON.parse(JSON.stringify(e.view(s, 0))) as unknown; return { mode, world: view, seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, ready: false })), me: 0, can: act, pick: act ? (JSON.parse(JSON.stringify(e.check(s, 0, e.bot(s, 0, new Rng(3))))) as Record<string, unknown>) : null, subjects: new Proxy({}, { get: (_, k) => NOMS[String(k)] ?? String(k) }), mots: MOTS }; };
  const round = () => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d && process.env.RATE && i === 0 ? 0 : d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }); const kept = holdBack(e, s, moves, people.map((_, i) => ({ student: i === 0, real: i === 0, team: 0 }))), o = e.resolve(s, kept.moves, r); s = o.state; return { ...o, events: [...kept.events, ...o.events].filter((x) => !x.to || x.to.includes(0)) }; };
  let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!round().outcome;
  const parent = box(w, h); (globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2;
  const scene = await mountAtelier(parent, model(!over), { reduced: false, onPick: () => {}, sound: () => {} });
  await new Promise((x) => setTimeout(x, Number(process.env.POSE ?? 1300))); const tag = process.env.NOM ?? "";
  writeFileSync(`${dir}/${mode}${tag}.png`, png(parent.canvas));
  if (process.env.RECIT && !over) { const o = round(), t = Date.now(), done = scene.play(o.events, model(!o.outcome)); let end = false; void done.then(() => { end = true; }); for (let i = 0; i < 8 && !end; i++) { await new Promise((x) => setTimeout(x, 480)); writeFileSync(`${dir}/${mode}${tag}-r${i}.png`, png(parent.canvas)); } await done; console.log(mode, "récit", Date.now() - t, "ms", o.events.map((x) => x.k).join(" ")); }
  scene.destroy(); console.log(mode, "ok");
}
process.exit(0);
