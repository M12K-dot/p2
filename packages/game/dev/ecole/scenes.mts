/**
 * Photographie les scènes du Lycée Sang-Froid, sans navigateur :
 *   npx tsx dev/ecole/scenes.mts <dossier> <mode,mode|tous> [390x330] [manches jouées] [joueurs]
 * Chaque image vient d'une vraie partie du moteur. RATE=1 : le premier joueur, un élève, rate tout. RECIT=1 : le récit de la manche suivante, en vues. VARIANTE=… : la variante.
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { Rng, botScore, botSkill, engineOf, fighterOf, holdBack, shortName, type Fact, type Topic } from "@p2/pedagogy";
import { MODES_ECOLE, mountEcole, type ModeEcole, type SceneModel } from "../../src/ecole-des-jeux";
import { MOTS } from "./mots.mjs";
process.on("unhandledRejection", (e) => { console.error("ERREUR", e); });

const [dir = "/tmp", only = "tous", size = "390x330", played = "2", count = ""] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number];
const subjects = { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme" }, codes = Object.keys(subjects);
const topics: Topic[] = codes.flatMap((s) => [1, 2, 3, 4].map((k) => ({ id: `c:${s}${k}`, subject: s, label: ["Les grands fleuves", "L'accord du participe", "Les fractions", "La germination"][k - 1]!, shapes: ["calculer"] })));
const facts: Fact[] = Array.from({ length: 160 }, (_, i) => ({ subject: codes[i % 6]!, topic: "Les grands fleuves", ask: "Où coule ce fleuve ?", left: ["le Wouri", "la Sanaga", "le Nyong", "la Bénoué"][i % 4]! + (i > 3 ? ` ${i}` : ""), right: "Littoral", wrong: ["Extrême-Nord", "Est"] }));
for (const mode of only === "tous" ? MODES_ECOLE : (only.split(",") as ModeEcole[])) {
  const e = engineOf("ecole-des-jeux", mode)!, n = Number(count) || Math.max(e.seats.fill, e.teams ? 2 : 1), seed = Number(process.env.GRAINE ?? 7), r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
  let s = e.setup({ seed, seats: people.map((p, i) => ({ bot: i > 0, skill: p.skill, team: p.team })), topics, facts, rules: e.rules.parse({}), difficulty: 1, variant: process.env.VARIANTE ?? e.variants[0]!, short: false, week: 0 });
  const model = (can: boolean): SceneModel => { const act = can && e.active(s, 0); return { mode, world: JSON.parse(JSON.stringify(e.view(s, 0))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: false })), me: 0, can: act, pick: act ? e.check(s, 0, e.bot(s, 0, new Rng(3))) : null, picks: can && e.shares ? people.flatMap((_, i) => (i && e.active(s, i) && e.shares!(s, 0, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(i + 5))) }] : [])) : [], subjects, mots: MOTS }; };
  const round = () => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d && process.env.RATE && i === 0 ? 0 : d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }); const kept = holdBack(e, s, moves, people.map((p, i) => ({ student: i === 0, real: i === 0, team: p.team }))), o = e.resolve(s, kept.moves, r); s = o.state; return { ...o, events: [...kept.events, ...o.events] }; };
  let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!round().outcome;
  const parent = box(w, h); (globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2;
  const scene = await mountEcole(parent, model(!over), { reduced: false, onPick: () => {}, sound: () => {} });
  await new Promise((x) => setTimeout(x, Number(process.env.POSE ?? 1300))); const tag = process.env.NOM ?? "";
  writeFileSync(`${dir}/${mode}${tag}.png`, png(parent.canvas));
  if (process.env.RECIT && !over) { const o = round(), t = Date.now(), done = scene.play(o.events, model(!o.outcome)); let end = false; void done.then(() => { end = true; }); for (let i = 0; i < 6 && !end; i++) { await new Promise((x) => setTimeout(x, 560)); writeFileSync(`${dir}/${mode}${tag}-r${i}.png`, png(parent.canvas)); } await done; console.log(mode, "récit", Date.now() - t, "ms", o.events.map((x) => x.k).join(" ")); }
  scene.destroy(); console.log(mode, "ok");
}
process.exit(0);
