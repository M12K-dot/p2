/**
 * Pose les scènes des Cités Libres en images, sans navigateur ni Phaser : le plan seul.
 *   npx tsx dev/cites/banc.mts <dossier> [modes|tous] [LxH] [manches] [joueurs]
 * Chaque image vient d'une vraie partie du moteur. BANC_LANG=en, BANC_VARIANTE, BANC_SEED, BANC_VIDE, BANC_ZONES.
 */
import sharp from "sharp";
import { Rng, botScore, botSkill, engineOf, fighterOf, holdBack, shortName, type Topic } from "@p2/pedagogy";
import { motsEn, motsFr } from "../../../../apps/web/src/i18n/cites-mots";
import { planDe, type CitesModel, type Plan } from "../../src/cites-libres/scenes";
import { feuille } from "../../src/cites-libres/iso";

export const SUJETS = { MATH: "Maths", FRENCH: "Français", SCIENCE: "Sciences", HISTORY: "Histoire", ENGLISH: "Anglais", CIVICS: "Civisme" };
export const topics: Topic[] = Object.keys(SUJETS).flatMap((s) => [1, 2, 3, 4].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["calculer"] })));
export const MODES = ["la-guilde", "la-conquete-des-territoires", "la-diplomatie", "le-gouvernement", "l-economie-du-monde", "les-guerres-de-guildes", "les-missions-collectives", "la-construction-de-ville", "le-conseil-des-guildes", "le-marche-mondial", "la-grande-menace", "les-classes-de-personnages", "les-saisons-du-monde", "la-revolution", "le-monde-vivant"];
export function partie(mode: string, o: { count?: number; seed?: number; variante?: string; en?: boolean }) {
  const e = engineOf("cites-libres", mode)!, n = o.count || Math.max(e.seats.min, e.seats.fill, e.teams ? 2 : 1), seed = o.seed ?? 7, r = new Rng(seed), people = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), team: e.teams ? i % 2 : 0, skill: botSkill(r) })); let s = e.setup({ seed, seats: people.map((p, i) => ({ bot: i > 0, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant: o.variante ?? e.variants[0]!, short: false, week: 0 });
  const model = (can: boolean, vide = false): CitesModel => { const act = can && e.active(s, 0); return { mode, world: JSON.parse(JSON.stringify(e.view(s, 0))), seats: people.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === 0, team: p.team, ready: i % 4 === 1 })), me: 0, can: act, pick: act && !vide ? (e.check(s, 0, e.bot(s, 0, new Rng(3))) as never) : null, picks: [], subjects: SUJETS, mots: o.en ? motsEn : motsFr }; };
  /** Comme le serveur : les guerriers d'un camp dont aucun élève n'a réussi attendent. BANC_ELEVES : combien de vrais élèves. */
  const eleves = Number(process.env.BANC_ELEVES ?? 1), round = (rate = "") => { const moves = people.map((p, i) => ({ i, p })).filter(({ i }) => e.active(s, i)).map(({ i, p }) => { const choice = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, choice), score = rate && d ? Number(rate === "moi" ? i > 0 : rate === "juste") : d ? botScore(p.skill, d.difficulty, r) : 1; return { seat: i, choice, score, strength: score }; }), kept = holdBack(e, s, moves, people.map((p, i) => ({ student: i < eleves, real: i < eleves, team: p.team }))), out = e.resolve(s, kept.moves, r); s = out.state; return { ...out, events: [...kept.events, ...out.events] }; };
  return { model, round };
}
/** Le plan en image : le fond, les pièces, puis les textes, avec la police du système à la place de celle du site. */
export const composer = (p: Plan, zones = false): string => feuille(p.W, p.H, p.fond + p.sprites.map((s) => `<g opacity="${s.alpha}"><svg x="${s.x}" y="${s.y}"${s.svg.slice(4)}</g>`).join("") + [...p.textes].sort((a, b) => a.z - b.z).map((t) => `<text x="${t.x}" y="${t.y + t.s * 0.35}" font-family="Liberation Sans, Arial, sans-serif" font-size="${t.s}" font-weight="${t.gras ? 700 : 400}" fill="${t.c}"${t.halo ? ` stroke="${t.halo}" stroke-width="3" paint-order="stroke" stroke-linejoin="round"` : ""} text-anchor="${t.ax === 0 ? "start" : t.ax === 1 ? "end" : "middle"}">${t.t.replace(/&/g, "&amp;")}</text>`).join("") + (zones ? p.zones.filter((z) => z.ok).map((z) => z.losange ? `<path d="M${z.x - z.rx} ${z.y}L${z.x} ${z.y - z.ry}L${z.x + z.rx} ${z.y}L${z.x} ${z.y + z.ry}z" fill="none" stroke="#f0f"/>` : `<rect x="${z.x - z.rx}" y="${z.y - z.ry}" width="${z.rx * 2}" height="${z.ry * 2}" fill="none" stroke="#f0f"/>`).join("") : ""));
if (process.argv[1]?.endsWith("banc.mts")) {
  const [dir = "/tmp", only = "tous", size = "390x330", played = "3", count = "0"] = process.argv.slice(2), [w, h] = size.split("x").map(Number) as [number, number], env = process.env;
  for (const mode of only === "tous" ? MODES : only.split(",")) { const g = partie(mode, { count: Number(count), seed: Number(env.BANC_SEED ?? 7), ...(env.BANC_VARIANTE ? { variante: env.BANC_VARIANTE } : {}), en: env.BANC_LANG === "en" }); let over = false; for (let i = 0; i < Number(played) && !over; i++) over = !!g.round().outcome; const svg = composer(planDe(g.model(!over, !!env.BANC_VIDE), w, h), !!env.BANC_ZONES); await sharp(Buffer.from(svg), { density: w > 640 ? 72 : 144 }).png().toFile(`${dir}/${mode}.png`); }
}
