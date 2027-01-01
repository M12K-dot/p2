/**
 * Photographie les scènes des Cent Cartes, sans navigateur :
 *   npx tsx dev/cent-cartes/scenes.mts <dossier> <mode,mode|tous> [390] [manches jouées] [joueurs]
 * Chaque image vient d'une vraie partie du moteur, avec de vraies leçons. DEFI=1 : le défi, regard puis table ; RECIT=1 : la
 * manche suivante, en vues. VARIANTE=… LANGUE=en GRAINE=… CLASSE="CM-FR CM2". La hauteur est celle que la scène demande.
 */
import { box, png } from "./dom.mjs";
import { writeFileSync } from "node:fs";
import { Rng, botScore, botSkill, cartes, engineOf, fighterOf, shortName } from "@p2/pedagogy";
import { paquet } from "../../../pedagogy/tests/cent-cartes-sim";
import { mountCartes, type CarteMode, type SceneModel } from "../../src/cent-cartes";
import { MOTS_SCENE } from "../../src/cent-cartes/mots";
import { hauteurScene } from "../../src/cent-cartes/scenes";
import { neuve, touche, vise } from "../../src/cent-cartes/geste";
process.on("unhandledRejection", (e) => { console.error("ERREUR", e); });

const [dir = "/tmp", only = "tous", large = "390", played = "2", count = ""] = process.argv.slice(2), w = Number(large), tous = Object.keys(cartes.CARTES_ENGINES).map((k) => k.split("/")[1] as CarteMode), en = process.env.LANGUE === "en", classe = process.env.CLASSE ?? (en ? "CM-EN CLASS_6" : "CM-FR TROISIEME");
const NOMS: Record<string, string> = { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme", PHYSICS: "Physique", CHEMISTRY: "Chimie", GEOGRAPHY: "Géographie", ECM: "Civisme", SVT: "SVT", ICT: "Informatique", COMPUTER_SCIENCE: "Informatique", ANGLAIS: "Anglais", SCIENCES: "Sciences", LANGUE_FRANCAISE: "Français" };
for (const mode of only === "tous" ? tous : (only.split(",") as CarteMode[])) {
  const e = engineOf("cent-cartes", mode)!, n = Number(count) || (e.room?.(1) ?? Math.max(e.seats.fill, 1)), seed = Number(process.env.GRAINE ?? 7), r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), skill: botSkill(r), team: e.teams ? i % 2 : 0 }));
  let s = e.setup({ seed, seats: people.map((p) => ({ bot: true, skill: p.skill, team: p.team })), topics: [], rules: e.rules.parse({}), difficulty: 1, variant: process.env.VARIANTE ?? e.variants[0]!, short: false, week: 0, paquet: paquet(e, { seed, seats: n, classe }), calme: false });
  const words = MOTS_SCENE[en ? "en" : "fr"], model = (can: boolean): SceneModel => { const act = can && e.active(s, 0); return { mode, world: JSON.parse(JSON.stringify(e.view(s, 0))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: false })), me: 0, can: act, pick: act ? e.check(s, 0, e.bot(s, 0, new Rng(3))) : null, picks: [], subjects: NOMS, words, defi: null }; };
  const round = () => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, i ? r : new Rng(3))), d = e.demand(s, i, choice), score = d ? (i === 0 ? (process.env.RATE ? 0 : 1) : botScore(p.skill, d.difficulty, r)) : 1; return { seat: i, choice, score, strength: score }; }); const o = e.resolve(s, moves, r); s = o.state; return o; };
  let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!round().outcome;
  (globalThis as { devicePixelRatio?: number }).devicePixelRatio = w > 640 ? 1 : 2; const tag = process.env.NOM ?? "", base = process.env.H ? Number(process.env.H) : w > 640 ? 660 : 0, photo = async (m: SceneModel, nom: string, puis?: (h: Awaited<ReturnType<typeof mountCartes>>, p: ReturnType<typeof box>) => Promise<void>) => { const p = box(w, Math.max(base, hauteurScene(m, w))), h = await mountCartes(p, m, { reduced: false, onPick: () => {}, onGeste: () => {}, sound: () => {} }); await new Promise((x) => setTimeout(x, Number(process.env.POSE ?? 700))); writeFileSync(`${dir}/${nom}.png`, png(p.canvas)); await puis?.(h, p); h.destroy(); };
  await photo(model(!over), `${mode}${tag}`, process.env.RECIT && !over ? async (scene, parent) => { const o = round(), t = Date.now(), done = scene.play(o.events.filter((x) => !x.to || x.to.includes(0)), model(!o.outcome)); let end = false; void done.then(() => { end = true; }); for (let i = 0; i < 12 && !end; i++) { await new Promise((x) => setTimeout(x, 420)); writeFileSync(`${dir}/${mode}${tag}-r${i}.png`, png(parent.canvas)); } await done; console.log(mode, "récit", Date.now() - t, "ms", o.events.map((x) => x.k).join(" ")); } : undefined);
  if (process.env.DEFI && !over) {
    const m = model(true), d = e.demand(s, 0, m.pick)!.defi!, t0 = 1e9, vue = (now: number) => cartes.montre(d, t0, null, now); let garde: number | undefined;
    if (d.regard) { const v = vue(t0 + 1); await photo({ ...m, can: false, defi: { vue: v, rep: { v: [], tenu: null } } }, `${mode}${tag}-regard`); garde = 70; }
    const j = vue(t0 + 1e6); if (j.phase !== "jeu") throw new Error("phase"); let rep = neuve(j); const bon = cartes.parfait(d); if (d.forme === "relier") { rep = touche(j, rep, 0); rep = vise(j, rep, bon[0]!); rep = touche(j, rep, 1); rep = vise(j, rep, bon[1]!); } else if (d.forme === "signal") rep = { v: bon.slice(0, 2), tenu: null }; else if (d.forme === "trous") rep = touche(j, rep, bon[0]!); else if (bon.length > 1) rep = touche(j, rep, bon[0]!);
    await photo({ ...m, can: false, defi: { vue: j, rep, case: garde } }, `${mode}${tag}-defi`);
    await photo({ ...m, can: false, defi: { vue: j, rep: { v: bon, tenu: null }, case: garde, fin: { justes: bon.map((_, i) => i !== 1), correction: d.correction } } }, `${mode}${tag}-fin`);
  }
  console.log(mode, "ok");
}
process.exit(0);
