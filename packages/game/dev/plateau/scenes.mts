/**
 * Photographie les scènes du Grand Plateau, sans navigateur :
 *   npx tsx dev/plateau/scenes.mts <dossier> [modes|tous] [largeur x hauteur] [manches jouées] [joueurs]
 * Chaque image vient d'une vraie partie du moteur. BANC_RECIT=1 : le récit d'une manche en images ; BANC_RATE=1 (ou tous) : le joueur y rate, les autres
 * réussissent ; BANC_LONG : les noms de matières les plus longs ; BANC_VARIANTE, BANC_SEED, BANC_VIDE (sans choix en cours). Emploie le module canvas de la machine, voir dom.mts.
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { Rng, botScore, botSkill, engineOf, fighterOf, shortName, type Topic } from "@p2/pedagogy";
import { mountPlateau, type PlateauModel } from "../../src/grand-plateau";
import { WORDS } from "./mots.mjs";

const [dir = "/tmp", only, size = "390x330", played = "3", count = "0"] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number];
const subjects = process.env.BANC_LONG ? { MATH: "Maths", FRENCH: "Littérature", SCIENCE: "Physique-chimie", HISTORY: "Histoire-géo", ENGLISH: "Informatique", CIVICS: "Citoyenneté" } : { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme" };
const topics: Topic[] = Object.keys(subjects).flatMap((s) => [1, 2, 3, 4].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["calculer"] })));
export const MODES = ["la-conquete", "l-encerclement", "le-territoire-conteste", "le-sacrifice-strategique", "le-plateau-mysterieux", "la-conquete-chronometree", "le-duel-des-strateges", "la-grande-carte", "les-zones-speciales", "la-reconstruction", "le-territoire-partage", "le-defi-du-maitre", "la-guerre-des-frontieres", "le-plateau-vivant", "le-grand-maitre-du-territoire"];
for (const mode of only && only !== "tous" ? only.split(",") : MODES) {
  const e = engineOf("grand-plateau", mode)!, n = Number(count) || Math.max(e.seats.min, e.seats.fill, e.teams ? 2 : 1), seed = Number(process.env.BANC_SEED ?? 7), r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
  let s = e.setup({ seed, seats: people.map((p, i) => ({ bot: i > 0, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant: process.env.BANC_VARIANTE ?? e.variants[0]!, short: false, week: 0 });
  const model = (can: boolean): PlateauModel => { const act = can && e.active(s, 0); return { mode, world: JSON.parse(JSON.stringify(e.view(s, 0))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: false })), me: 0, can: act, pick: act && !process.env.BANC_VIDE ? e.check(s, 0, e.bot(s, 0, new Rng(3))) : null, picks: can && e.shares ? people.flatMap((_, i) => (i && e.active(s, i) && e.shares!(s, 0, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(i + 5))) }] : [])) : [], subjects, words: WORDS }; };
  const round = (told = false) => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = told && d && process.env.BANC_RATE ? Number(i > 0 && process.env.BANC_RATE !== "tous") : d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }); const o = e.resolve(s, moves, r); s = o.state; return o; };
  let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!round().outcome;
  const parent = box(w, h); (globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2;
  const scene = await mountPlateau(parent, model(!over), { reduced: false, onPick: () => {}, sound: () => {} });
  await new Promise((x) => setTimeout(x, Number(process.env.BANC_ATTENTE ?? 1300))); writeFileSync(`${dir}/${mode}.png`, png(parent.canvas));
  if (process.env.BANC_RECIT && !over) { const o = round(true), t = Date.now(), done = scene.play(o.events, model(!o.outcome)); let end = false; void done.then(() => { end = true; }); for (let i = 0; i < 6; i++) { await new Promise((x) => setTimeout(x, 520)); writeFileSync(`${dir}/${mode}-recit-${i}.png`, png(parent.canvas)); } await done; console.log(mode, "récit", Date.now() - t, "ms", end, o.events.map((x) => x.k).join(" ")); }
  scene.destroy(); console.log(mode, "ok");
}
process.exit(0);
