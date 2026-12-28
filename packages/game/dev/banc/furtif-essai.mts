/**
 * Éprouve les neuf dernières scènes sans navigateur : parties entières, toutes les variantes, plusieurs tailles
 * et effectifs, avec chaque forme de choix. Une scène qui lève une erreur la cache pour ne pas bloquer l'élève :
 * ici, on la montre.   npx tsx dev/banc/furtif-essai.mts [modes]
 */
import { box } from "./dom.mjs";
import { Rng, botScore, botSkill, engineOf, fighterOf, shortName, type Topic } from "@p2/pedagogy";
import { mountFurtive, type FurtiveMode, type SceneModel } from "../../src/furtive";
import { neufFr } from "../../../../apps/web/src/i18n/furtif-neuf";
const SCENES = { "la-traque": ["traque", "HuntScene"], "protection-du-professeur": ["professeur", "LessonScene"], "operation-ile": ["ile", "IslandScene"], "examen-impossible": ["examen", "ExamScene"], "eleve-traitre": ["traitre", "GliderScene"], "dernier-survivant": ["survivant", "BridgeScene"], "conseil-des-elites": ["conseil", "CouncilScene"], "vol-des-notes": ["vol", "LockersScene"], "bataille-generale": ["bataille", "FrontsScene"] } as const;
const SEMI: Record<string, unknown[]> = { "la-traque": [{}, { net: null }, { listen: true }], "eleve-traitre": [{ at: null, sab: true }, { watch: null }, { watch: 1 }, { blank: true }], "bataille-generale": [{ act: "tenir" }], "protection-du-professeur": [{ tea: true }, { aim: true }, { rest: true }], "operation-ile": [{ forage: true }], "vol-des-notes": [{ write: 2 }] };
const subjects = { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme" }, topics: Topic[] = Object.keys(subjects).flatMap((s) => [1, 2, 3, 4].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["calculer"] })));
let bad = 0; const oops = (w: string, x: unknown) => { bad++; if (bad < 12) console.error("ERREUR", w, x instanceof Error ? x.stack?.split("\n").slice(0, 3).join(" | ") : x); }; process.on("unhandledRejection", (e) => oops("promesse", e)); process.on("uncaughtException", (e) => oops("exception", e));
const only = process.argv[2]?.split(",") ?? Object.keys(SCENES);
for (const mode of only as (keyof typeof SCENES)[]) {
  const [file, name] = SCENES[mode], proto = ((await import(`../../src/furtive/${file}.ts`)) as Record<string, { prototype: Record<string, (...a: unknown[]) => unknown> }>)[name]!.prototype, tell = proto.tell!, draw = proto.draw!;
  proto.tell = async function (...a) { try { return await tell.apply(this, a); } catch (e) { oops(`${mode} récit`, e); } }; proto.draw = function (...a) { try { return draw.apply(this, a); } catch (e) { oops(`${mode} dessin`, e); } };
  const e = engineOf("classe-furtive", mode)!, sizes = [[390, 300], [760, 700]] as const; let rounds = 0, slow = 0;
  for (const [run, [variant, n, watch]] of e.variants.flatMap((v) => [[v, Math.max(e.seats.min, e.seats.fill), false], [v, e.seats.min, false], [v, Math.min(e.seats.max, 30), true]] as [string, number, boolean][]).entries()) {
    const seed = 40 + run, r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) })), me = watch ? null : 0;
    let s = e.setup({ seed, seats: people.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: run % 2 === 0, week: run }), over = false;
    const model = (pick: unknown, can: boolean): SceneModel => ({ mode: mode as FurtiveMode, world: JSON.parse(JSON.stringify(e.view(s, me))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === me, team: p.team, ready: false })), me, can: can && me !== null && e.active(s, 0), pick, picks: can && me !== null && e.shares ? people.flatMap((_, i) => (i && e.active(s, i) && e.shares!(s, 0, i) ? [{ seat: i, choice: e.check(s, i, e.bot(s, i, new Rng(i + 5))) }] : [])) : [], subjects, words: { you: "Toi", unknown: "?", exit: "Sortie", miss: "Raté", held: "Pas de bonne réponse cette fois : ton camp n'avance pas.", more: neufFr.scene } });
    const [w, h] = sizes[run % 2]!; (globalThis as { devicePixelRatio?: number }).devicePixelRatio = 1; const scene = await mountFurtive(box(w, h), model(null, true), { reduced: true, onPick: () => {}, sound: () => {} }); await new Promise((x) => setTimeout(x, 250));
    for (let k = 0; k < 40 && !over; k++) {
      if (me !== null && e.active(s, 0)) { scene.set(model(e.check(s, 0, e.bot(s, 0, r)), true)); if (k < 2) for (const x of SEMI[mode] ?? []) scene.set(model(x, true)); }
      const moves = people.flatMap((p, i) => { if (!e.active(s, i) || r.next() < 0.06) return []; const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = d ? botScore(p.skill, d.difficulty, r) : 1; return [{ seat: i, choice, score, strength: score }]; });
      const o = e.resolve(s, moves, r), t = Date.now(); s = o.state; over = !!o.outcome; rounds++; await scene.play(o.events.filter((x) => !x.to || (me !== null && x.to.includes(me))), model(null, !over)); slow = Math.max(slow, Date.now() - t);
    }
    scene.destroy();
  }
  console.log(mode, rounds, "manches, la plus longue", slow, "ms en animations réduites", bad ? `${bad} erreurs` : "ok");
}
process.exit(bad ? 1 : 0);
