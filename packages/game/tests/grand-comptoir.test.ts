/** Les scènes du Grand Comptoir, lues comme des planches, sans navigateur : chaque mode, chaque variante, du petit téléphone au grand écran. */
import { describe, expect, it } from "vitest";
import { ENGINES, Rng, botScore, botSkill, fighterOf, shortName, type Engine, type Topic } from "@p2/pedagogy";
import { MOTS, MOTS_SCENE } from "../src/grand-comptoir/mots";
import { Planche, RATES, type ComptoirMode, type SceneModel, type Temps } from "../src/grand-comptoir/planche";
import { SCENES } from "../src/grand-comptoir/scenes";

const SUJETS = ["MATH", "FRENCH", "SCIENCE", "HISTORY", "ENGLISH", "CIVICS"], topics: Topic[] = SUJETS.flatMap((s) => [1, 2, 3].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["ranger", "ordonner", "regler", "calculer", "construire"] })));
const TAILLES = [[320, 256], [390, 330], [768, 400], [900, 700]] as const, modes = Object.keys(SCENES) as ComptoirMode[];

/** Joue une partie et rend chaque manche : la vue d'avant, les faits que ce siège reçoit, la vue d'après. */
function* film(mode: ComptoirMode, e: Engine, n: number, seed: number, variant: string, seat: number | null, fixe?: (i: number) => number, langue: "fr" | "en" = "fr") {
  const r = new Rng(seed), gens = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), skill: botSkill(r) }));
  let s = e.setup({ seed, seats: gens.map((p, i) => ({ bot: i > 0, skill: p.skill, team: 0 })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: false, week: 1 });
  const vue = (pick: unknown = null): SceneModel => ({ mode, world: e.view(s, seat), seats: gens.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === seat, team: 0, ready: false })), me: seat, can: seat !== null && e.active(s, seat), pick, picks: [], subjects: Object.fromEntries(SUJETS.map((x) => [x, x])), words: MOTS_SCENE[langue] });
  for (let t = 0; t < 80; t++) {
    const moves = gens.map((_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = d ? fixe?.(i) ?? botScore(gens[i]!.skill, d.difficulty, r) : 1; return { seat: i, choice: c, score, strength: score }; });
    const avant = vue(moves.find((m) => m.seat === seat)?.choice ?? null), nu = vue(), etat = s, o = e.resolve(s, moves, r); s = o.state;
    yield { avant, nu, faits: o.events.filter((x) => !x.to || (seat !== null && x.to.includes(seat))), apres: vue(), check: (c: unknown) => e.check(etat, seat!, c) }; if (o.outcome) return;
  }
}
const planche = (m: SceneModel, W: number, H: number) => { const p = new Planche(m, W, H); SCENES[m.mode].dessine(p); return p; };
const duree = (l: readonly Temps[]) => l.reduce((n, b) => n + (b.avec ? 0 : b.b === "voile" ? 1000 : b.b === "attend" ? b.ms : b.b === "bouge" ? b.ms ?? 300 : b.b === "vole" ? (b.ms ?? 430) + 60 * ((b.n ?? 1) - 1) : b.b === "rosace" ? 460 : b.b === "dit" ? 190 : 0), 0);

it("chaque mode du moteur a sa scène, et chaque mot a ses deux langues", () => {
  expect(modes.map((m) => `grand-comptoir/${m}`).sort()).toEqual(Object.keys(ENGINES).filter((k) => k.startsWith("grand-comptoir/")).sort());
  for (const m of MOTS) for (const l of ["fr", "en"] as const) expect(MOTS_SCENE[l][m].length, `${m} ${l}`).toBeGreaterThan(0);
});
describe.each(modes)("%s", (mode) => {
  const e = ENGINES[`grand-comptoir/${mode}`]!, tables = [...new Set([e.seats.fill, e.seats.min, 7, Math.min(e.seats.max, 30)])];
  it("se dessine à toutes les tailles, sans pièce en double ni hors du cadre, et raconte chaque manche", () => {
    for (const n of tables) for (const variant of e.variants) for (const seat of [0, null]) for (const { avant, nu, faits, apres } of film(mode, e, n, n + 3, variant, seat, undefined, seat === null ? "en" : "fr")) for (const [W, H] of TAILLES) {
      const p = planche(avant, W, H), faux: string[] = [], bon = (ok: boolean, quoi: string) => { if (!ok) faux.push(`${mode} ${variant} ${W}x${H} à ${n} : ${quoi}`); }; planche(nu, W, H); planche(apres, W, H); bon(p.pieces.length > 5, "scène vide");
      for (const i of p.pieces) {
        const nom = i.k === "hot" ? `zone ${i.x},${i.y}` : `${i.id} ${Math.round(i.x)},${Math.round(i.y)}`; bon(Number.isFinite(i.x + i.y), nom);
        if (i.k !== "txt") bon(i.w > 0 && i.h > 0, `${nom} sans taille`); if (i.k === "txt" || i.k === "hot") bon(i.x >= -2 && i.x <= W + 2 && i.y >= -2 && i.y <= H + 4, `${nom} hors du cadre`);
        if (i.k === "txt") { bon(!/undefined|NaN|\{n\}/.test(i.t), `${nom} « ${i.t} »`); bon(i.size >= 8, `${nom} trop petit`); }
      }
      const l = SCENES[mode].raconte(p, faits, apres); bon(duree(l) <= 11_000, `récit de ${duree(l)} ms`);
      for (const b of l) { if (b.b === "vole") bon(Number.isFinite(b.de.x + b.de.y + b.a.x + b.a.y), "envol perdu"); if (b.b === "dit") bon(!/undefined|NaN/.test(b.t) && Number.isFinite(b.ou.x + b.ou.y), `dit « ${b.t} »`); }
      expect(faux.slice(0, 5)).toEqual([]);
    }
  }, 60_000);
  it("des réponses toutes ratées ne font rien partir : aucun envoi, aucun gain annoncé", () => {
    for (const variant of e.variants) for (const f of film(mode, e, e.seats.fill, 5, variant, 0, () => 0)) for (const [W, H] of [TAILLES[1], TAILLES[3]]) {
      const l = SCENES[mode].raconte(planche(f.avant, W, H), f.faits, f.apres), k = f.faits.map((x) => x.k).join(" ");
      // dans la double ou rien, mettre sa pile au coffre est un choix, fait avant de répondre
      if (k.includes("coffre")) continue; for (const b of l) { expect(b.b, `${mode} ${k}`).not.toBe("vole"); if (b.b === "dit") expect(b.t, `${mode} ${k}`).not.toMatch(/\+\s?\d/); }
    }
  });
  it("mon échec se montre d'abord, seul, avant toute réussite des autres", () => {
    for (const f of film(mode, e, e.seats.fill, 7, e.variants[0]!, 0, (i) => (i === 0 ? 0 : 1))) {
      const l = SCENES[mode].raconte(planche(f.avant, 390, 330), f.faits, f.apres), dits = l.filter((b) => b.b === "dit" || b.b === "vole"), premier = dits[0]; if (!premier || !f.faits.some((x) => x.s === 0 && RATES.has(x.k))) continue;
      expect(premier.b === "dit" && premier.t.startsWith(MOTS_SCENE.fr.rate), `${mode} ${f.faits.map((x) => x.k).join(" ")}`).toBe(true); const i = l.indexOf(premier); expect(l[i + 1]?.b === "attend" || l.slice(i).some((b) => b.b === "attend" || b.b === "bouge")).toBe(true);
    }
  });
  it("chaque zone à toucher est un choix que la règle accepte", () => {
    let zones = 0; for (const variant of e.variants) for (const seed of [9, 10, 11, 12]) for (const { avant, nu, check } of film(mode, e, e.seats.fill, seed, variant, 0)) for (const m of [avant, nu]) for (const i of planche(m, 390, 330).pieces) if (i.k === "hot") { zones++; expect(() => check(i.choice), `${mode} ${JSON.stringify(i.choice)}`).not.toThrow(); }
    expect(zones).toBeGreaterThan(0);
    // le centre d'une zone n'est jamais sous une autre qui proposerait autre chose
    for (const { avant } of film(mode, e, e.seats.fill, 9, e.variants[0]!, 0)) for (const [W, H] of TAILLES) { const l = planche(avant, W, H).pieces.filter((i) => i.k === "hot"); l.forEach((a, i) => { for (const b of l.slice(i + 1)) expect(Math.abs(a.x - b.x) * 2 < b.w - 1 && Math.abs(a.y - b.y) * 2 < b.h - 1 && JSON.stringify(a.choice) !== JSON.stringify(b.choice), `${mode} ${W} ${JSON.stringify([a.choice, b.choice])}`).toBe(false); }); }
  });
});
