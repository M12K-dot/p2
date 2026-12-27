import "@fontsource-variable/archivo/wdth.css";
import { Rng, botSkill, botScore, engineOf, fighterOf, shortName, type Topic } from "@p2/pedagogy";
import { mountFurtive, type FurtiveMode, type SceneModel } from "../src/furtive";

/** Banc d'essai des scènes : une vraie partie du moteur, jouée toute seule. ?mode=&n=&w=&h=&tours=&anime=1&variant= */
const q = new URLSearchParams(location.search), mode = (q.get("mode") ?? "la-cible") as FurtiveMode, n = Number(q.get("n") ?? 4), seed = Number(q.get("seed") ?? 7), tours = Number(q.get("tours") ?? 0);
document.documentElement.style.setProperty("--w", `${q.get("w") ?? innerWidth}px`); document.documentElement.style.setProperty("--h", `${q.get("h") ?? 330}px`);
const subjects = { MATH: "Mathématiques", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Éducation civique" };
const topics: Topic[] = Object.keys(subjects).flatMap((s) => [1, 2, 3].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["ranger", "ordonner", "regler", "calculer", "construire"] })));
const e = engineOf("classe-furtive", mode)!, r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: i % 2, skill: botSkill(r) }));
let s = e.setup({ seed, seats: people.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant: q.get("variant") ?? e.variants[0]!, short: false, week: Number(q.get("sem") ?? 0) });
const model = (can: boolean, pick: unknown = null): SceneModel => ({ mode, world: e.view(s, 0), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: false })), me: 0, can, pick, picks: can && e.shares ? people.flatMap((_, i) => (i && e.shares!(s, 0, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(i + 5))) }] : [])) : [], subjects, words: { you: "Toi", unknown: "?", exit: "Sortie" } });
const round = () => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }); const o = e.resolve(s, moves, r); s = o.state; return o; };
for (let i = 0; i < tours; i++) if (round().outcome) break;
const choose = q.get("choix") ? JSON.parse(q.get("choix")!) : null, log = document.getElementById("log")!;
const h = await mountFurtive(document.getElementById("scene")!, model(true, choose), { reduced: q.has("calme"), onPick: (c) => { log.textContent = JSON.stringify(c); h.set(model(true, c)); }, sound: () => {} });
if (q.has("anime")) for (let i = 0; i < 30; i++) { const o = round(); log.textContent = o.events.map((x) => JSON.stringify(x)).join("\n"); await h.play(o.events, model(!o.outcome)); if (o.outcome) break; await new Promise((x) => setTimeout(x, 700)); }
document.title = "fini";
