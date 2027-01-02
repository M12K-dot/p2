/**
 * Photographie les scènes de Six sur le Terrain, sans navigateur :
 *   npx tsx dev/six-sur-le-terrain/scenes.mts <dossier> <mode,mode|tous> [390x330] [échanges joués] [joueurs]
 * Chaque image vient d'une vraie partie du moteur. RECIT=1 : l'échange suivant, en vues. VARIANTE=… LANGUE=en GRAINE=… RATE=1 SIEGE=…
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { Rng, botScore, botSkill, engineOf, fighterOf, shortName, six, type Enonce, type Topic } from "@p2/pedagogy";
import { mountSix, type SceneModel, type SixMode } from "../../src/six-sur-le-terrain";
import { MOTS_SCENE } from "../../src/six-sur-le-terrain/mots";
process.on("unhandledRejection", (e) => { console.error("ERREUR", e); });

const [dir = "/tmp", only = "tous", size = "390x330", played = "2", count = ""] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number], moi = Number(process.env.SIEGE ?? 0);
const subjects = { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme" }, codes = Object.keys(subjects), tous = Object.keys(six.SIX_ENGINES).map((k) => k.split("/")[1] as SixMode);
const titres: Record<string, [string, string]> = { MATH: ["Les fractions", "Les périmètres"], FRENCH: ["L'accord du participe", "Les homonymes"], SCIENCE: ["La germination", "La digestion"], HISTORY: ["La réunification", "Les royaumes"], ENGLISH: ["Opposites", "The family"], CIVICS: ["Les droits", "Les élections"] };
const topics: Topic[] = codes.flatMap((s) => [0, 1].map((k) => ({ id: `c:${s}${k}`, subject: s, label: titres[s]![k]!, shapes: ["calculer", "ranger", "ordonner", "regler", "construire"] })));
const enonces: Enonce[] = Array.from({ length: 200 }, (_, k) => { const t = topics[k % topics.length]!; return { topic: t.id, subject: t.subject, texte: ["Quel fleuve traverse Édéa ?", "Combien font 7 × 8 ?"][k % 2]!, reponses: k % 2 ? ["56", "54", "63", "48,5"] : ["La Sanaga", "Le Wouri", "Nyong", "Ntem"], bon: 0 }; });
for (const mode of only === "tous" ? tous : (only.split(",") as SixMode[])) {
  const e = engineOf("six-sur-le-terrain", mode)!, n = Number(count) || Math.max(e.seats.fill, 1), seed = Number(process.env.GRAINE ?? 7), r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), skill: botSkill(r), team: e.teams ? i % 2 : 0 }));
  let s = e.setup({ seed, seats: people.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant: process.env.VARIANTE ?? e.variants[0]!, short: false, week: 0, enonces });
  const model = (can: boolean): SceneModel => { const act = can && e.active(s, moi); return { mode, world: JSON.parse(JSON.stringify(e.view(s, moi))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === moi, team: p.team, ready: false })), me: moi, can: act, pick: act ? e.check(s, moi, e.bot(s, moi, new Rng(3))) : null, picks: [], subjects, words: MOTS_SCENE[process.env.LANGUE === "en" ? "en" : "fr"] }; };
  const round = () => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? (i === moi ? (process.env.RATE ? 0 : 1) : botScore(p.skill, d.difficulty, r)) : 1; return { seat: i, choice, score, strength: score }; }); const o = e.resolve(s, moves, r); s = o.state; return o; };
  let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!round().outcome;
  const parent = box(w, h); (globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2;
  const scene = await mountSix(parent, model(!over), { reduced: false, onPick: () => {}, sound: () => {} });
  await new Promise((x) => setTimeout(x, Number(process.env.POSE ?? 1500))); const tag = process.env.NOM ?? "";
  writeFileSync(`${dir}/${mode}${tag}.png`, png(parent.canvas));
  if (process.env.RECIT && !over) { const o = round(), t = Date.now(), done = scene.play(o.events.filter((x) => !x.to || x.to.includes(moi)), model(!o.outcome)); let end = false; void done.then(() => { end = true; }); for (let i = 0; i < 8 && !end; i++) { await new Promise((x) => setTimeout(x, 520)); writeFileSync(`${dir}/${mode}${tag}-r${i}.png`, png(parent.canvas)); } await done; console.log(mode, "récit", Date.now() - t, "ms", o.events.map((x) => x.k).join(" ")); }
  scene.destroy(); console.log(mode, "ok");
}
process.exit(0);
