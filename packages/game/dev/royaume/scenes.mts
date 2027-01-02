/**
 * Photographie les scènes du Royaume des Règles, sans navigateur :
 *   npx tsx dev/royaume/scenes.mts <dossier> [mode,mode] [largeur x hauteur] [manches jouées] [joueurs]
 * Chaque image vient d'une vraie partie du moteur. BANC_RECIT=1 : le récit d'une manche, en six vues. BANC_VIDE=1 : avant tout choix.
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { Rng, botScore, botSkill, engineOf, fighterOf, shortName, type Fact, type Topic } from "@p2/pedagogy";
import { ROYAUME_ENGINES } from "../../../pedagogy/src/univers/royaume-des-regles";
import { mountRegle, type RegleModel } from "../../src/royaume-des-regles";
import { MOTS } from "./mots.mjs";

const [dir = "/tmp", only = "tous", size = "390x330", played = "2", count = "0"] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number], EN = process.env;
const subjects = { MATH: "Maths", LANGUE_FRANCAISE: "Français", PHYSICS: "Physique", HISTORY: "Histoire", ANGLAIS: "Anglais", SVTEEHB: "SVT" };
const topics: Topic[] = Object.keys(subjects).flatMap((s) => ["Les fractions", "Les mélanges", "Le mouvement", "Les grandes dates"].map((k, i) => ({ id: `c:${s}${i}`, subject: s, label: k, shapes: ["calculer"] })));
const VILLES = [["le Gabon", "Libreville"], ["le Tchad", "N'Djamena"], ["le Congo", "Brazzaville"], ["le Kenya", "Nairobi"], ["le Ghana", "Accra"], ["le Mali", "Bamako"], ["la Zambie", "Lusaka"], ["l'Angola", "Luanda"], ["le Bénin", "Porto-Novo"], ["le Togo", "Lomé"], ["le Rwanda", "Kigali"], ["le Sénégal", "Dakar"], ["le Niger", "Niamey"], ["la Gambie", "Banjul"], ["l'Égypte", "Le Caire"], ["la Tunisie", "Tunis"]];
const facts: Fact[] = VILLES.map(([l, r], i) => ({ subject: "HISTORY", topic: "Les grandes dates", ask: "Quelle est la capitale de ce pays :", left: l!, right: r!, wrong: [1, 2, 3].map((k) => VILLES[(i + k) % 16]![1]!), others: [1, 2, 3].map((k) => VILLES[(i + k) % 16]![0]!) }));
const modes = only === "tous" ? Object.keys(ROYAUME_ENGINES).map((k) => k.split("/")[1]!) : only.split(",");
for (const mode of modes) {
  const e = engineOf("royaume-des-regles", mode)!, n = Number(count) || Math.max(e.seats.min, e.seats.fill), seed = Number(EN.BANC_SEED ?? 7), r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
  let s = e.setup({ seed, seats: people.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant: EN.BANC_VARIANTE ?? e.variants[0]!, short: false, week: 0, facts });
  const model = (can: boolean): RegleModel => { const act = can && e.active(s, 0); return { mode, world: JSON.parse(JSON.stringify(e.view(s, 0))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: false })), me: 0, can: act, pick: act && !EN.BANC_VIDE ? e.check(s, 0, e.bot(s, 0, new Rng(3))) : null, picks: can && e.shares ? people.flatMap((_, i) => (i && e.active(s, i) && e.shares!(s, 0, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(i + 5))) }] : [])) : [], subjects, words: MOTS }; };
  const round = () => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }); const o = e.resolve(s, moves, r); s = o.state; return o; };
  let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!round().outcome;
  const parent = box(w, h); (globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2;
  const scene = await mountRegle(parent, model(!over), { reduced: false, onPick: () => {}, sound: () => {} });
  await new Promise((x) => setTimeout(x, 1400)); writeFileSync(`${dir}/${mode}.png`, png(parent.canvas));
  if (EN.BANC_RECIT && !over) { const o = round(), t = Date.now(); let end = false; const done = scene.play([o.events.filter((v) => !v.to || v.to.includes(0))], model(!o.outcome)).then(() => { end = true; }); for (let i = 0; i < 6; i++) { await new Promise((x) => setTimeout(x, Number(EN.BANC_PAS ?? 600))); writeFileSync(`${dir}/${mode}-recit-${i}.png`, png(parent.canvas)); } await done; console.log(mode, "récit", Date.now() - t, "ms", end, o.events.map((x) => x.k).join(" ")); }
  scene.destroy(); console.log(mode, "ok");
}
process.exit(0);
