/**
 * Photographie les scènes de La Classe Furtive, sans navigateur :
 *   npx tsx dev/banc/furtif.mts <dossier> [modes] [largeur x hauteur] [manches jouées] [joueurs]
 * Chaque image vient d'une vraie partie du moteur, jouée toute seule. BANC_RECIT=1 : le récit d'une manche, en huit vues.
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { Rng, botScore, botSkill, engineOf, fighterOf, shortName, type Topic } from "@p2/pedagogy";
import { mountFurtive, type FurtiveMode, type SceneModel } from "../../src/furtive";
import { neufFr } from "../../../../apps/web/src/i18n/furtif-neuf";

const NEUF = ["la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites", "vol-des-notes", "bataille-generale"];
const [dir = "/tmp", only = "tous", size = "390x330", played = "2", count = ""] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number], E = process.env;
const subjects = { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme" };
const topics: Topic[] = Object.keys(subjects).flatMap((s) => [1, 2, 3, 4].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["calculer"] })));
let bad = 0; process.on("unhandledRejection", (e) => { bad++; console.error(e); });
for (const mode of only === "tous" ? NEUF : only.split(",")) {
  const e = engineOf("classe-furtive", mode)!, n = Number(count) || Math.max(e.seats.min, e.seats.fill), seed = Number(E.BANC_SEED ?? 7), r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) }));
  let s = e.setup({ seed, seats: people.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant: E.BANC_VARIANTE ?? e.variants[0]!, short: false, week: Number(E.BANC_SEMAINE ?? 0) });
  const model = (can: boolean): SceneModel => { const act = can && e.active(s, 0); return { mode: mode as FurtiveMode, world: JSON.parse(JSON.stringify(e.view(s, 0))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: false })), me: 0, can: act, pick: act && !E.BANC_VIDE ? (E.BANC_CHOIX ? JSON.parse(E.BANC_CHOIX) : e.check(s, 0, e.bot(s, 0, new Rng(3)))) : null, picks: can && e.shares ? people.flatMap((_, i) => (i && e.active(s, i) && e.shares!(s, 0, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(i + 5))) }] : [])) : [], subjects, words: { you: "Toi", unknown: "?", exit: "Sortie", miss: "Raté", held: "Pas de bonne réponse cette fois : ton camp n'avance pas.", more: neufFr.scene } }; };
  const round = () => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }); const o = e.resolve(s, moves, r); s = o.state; return { ...o, events: o.events.filter((x) => !x.to || x.to.includes(0)) }; };
  let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!round().outcome;
  const parent = box(w, h); (globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2;
  const scene = await mountFurtive(parent, model(!over), { reduced: false, onPick: () => {}, sound: () => {} });
  await new Promise((x) => setTimeout(x, 1300));
  writeFileSync(`${dir}/${mode}.png`, png(parent.canvas));
  if (E.BANC_RECIT && !over) { const o = round(), t = Date.now(); let end = false; const done = scene.play(o.events, model(!o.outcome)).then(() => { end = true; }); for (let i = 0; i < 8; i++) { await new Promise((x) => setTimeout(x, Number(E.BANC_PAS ?? 480))); writeFileSync(`${dir}/${mode}-recit-${i}.png`, png(parent.canvas)); } await done; console.log(mode, "récit", Date.now() - t, "ms", end, o.events.map((x) => `${x.k}:${x.s ?? ""}`).join(" ")); }
  scene.destroy(); console.log(mode, "ok");
}
process.exit(bad ? 1 : 0);
