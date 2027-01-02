/** Les scènes de Six sur le Terrain, lues comme des planches, sans navigateur : chaque mode, chaque variante, du petit téléphone au grand écran. */
import { describe, expect, it } from "vitest";
import { ENGINES, Rng, botScore, botSkill, fighterOf, shortName, type Engine, type Enonce, type Topic } from "@p2/pedagogy";
import { six } from "@p2/pedagogy/client";
import { NOMS_EQUIPES } from "../../pedagogy/src/univers/six-sur-le-terrain/rivalite";
import { NOMS_VILLES } from "../../pedagogy/src/univers/six-sur-le-terrain/championnat";
import { lettres, svg } from "../src/six-sur-le-terrain/encre";
import { POSES, joueur, portrait, type Pose } from "../src/six-sur-le-terrain/gens";
import { MOTS, MOTS_SCENE } from "../src/six-sur-le-terrain/mots";
import { EQUIPES, VILLES } from "../src/six-sur-le-terrain/noms";
import { signe } from "../src/six-sur-le-terrain/objets";
import { Planche, type SceneModel, type SixMode, type Temps } from "../src/six-sur-le-terrain/planche";
import { SCENES } from "../src/six-sur-le-terrain/scenes";

const SUJETS = ["MATH", "FRENCH", "SCIENCE", "HISTORY", "ENGLISH", "CIVICS"], topics: Topic[] = SUJETS.flatMap((s) => [1, 2, 3].map((k) => ({ id: `c:${s}${k}`, subject: s, label: `Chapitre ${k}`, shapes: ["ranger", "ordonner", "regler", "calculer", "construire"] })));
const enonces: Enonce[] = Array.from({ length: 200 }, (_, k) => ({ topic: topics[k % topics.length]!.id, subject: SUJETS[k % 6]!, texte: `Énoncé ${k}`, reponses: k % 2 ? ["12", "7", "40", "3,5"] : ["Un fleuve", "Ocre", "La montagne", "Bas"], bon: k % 4 }));
const TAILLES = [[320, 256], [390, 330], [768, 400], [900, 700]] as const, modes = Object.keys(SCENES) as SixMode[];

/** Joue une partie et rend chaque échange : la vue d'avant, les faits que ce siège reçoit, la vue d'après. */
function* film(mode: SixMode, e: Engine, n: number, seed: number, variant: string, seat: number | null, fixe?: (i: number) => number, langue: "fr" | "en" = "fr") {
  const r = new Rng(seed), gens = Array.from({ length: n }, (_, i) => ({ ...fighterOf(seed * 31 + i * 977), skill: botSkill(r), team: e.teams ? i % 2 : 0 }));
  let s = e.setup({ seed, seats: gens.map((p, i) => ({ bot: i > 0, skill: p.skill, team: p.team })), topics, rules: e.rules.parse({}), difficulty: 1, variant, short: false, week: 1, enonces });
  const vue = (pick: unknown = null, picks: SceneModel["picks"] = []): SceneModel => ({ mode, world: e.view(s, seat), seats: gens.map((p, i) => ({ i, short: shortName(p.name), look: p.look, me: i === seat, team: p.team, ready: false })), me: seat, can: seat !== null && e.active(s, seat), pick, picks, subjects: Object.fromEntries(SUJETS.map((x) => [x, x])), words: MOTS_SCENE[langue] });
  for (let t = 0; t < 80; t++) {
    const moves = gens.map((_, i) => i).filter((i) => e.active(s, i)).map((i) => { const c = e.check(s, i, e.bot(s, i, r)), d = e.demand(s, i, c), score = d ? fixe?.(i) ?? botScore(gens[i]!.skill, d.difficulty, r) : 1; return { seat: i, choice: c, score, strength: score }; });
    const picks = seat === null || !e.shares ? [] : moves.filter((m) => m.seat !== seat && e.shares!(s, seat, m.seat)).map((m) => ({ seat: m.seat, choice: m.choice })), avant = vue(moves.find((m) => m.seat === seat)?.choice ?? null, picks), nu = vue(), etat = s, o = e.resolve(s, moves, r); s = o.state;
    yield { avant, nu, faits: o.events.filter((x) => !x.to || (seat !== null && x.to.includes(seat))), apres: vue(), check: (c: unknown) => e.check(etat, seat!, c) }; if (o.outcome) return;
  }
}
const planche = (m: SceneModel, W: number, H: number) => { const p = new Planche(m, W, H); SCENES[m.mode].dessine(p); return p; };
const duree = (l: readonly Temps[]) => l.reduce((n, b) => n + (b.avec ? 0 : b.b === "affiche" ? 970 : b.b === "attend" ? b.ms : b.b === "bouge" ? b.ms ?? 300 : b.b === "vole" ? (b.ms ?? 420) : b.b === "eclate" ? 380 : b.b === "dit" ? 150 : 0), 0);

it("chaque mode du moteur a sa scène, et chaque mot a ses deux langues", () => {
  expect(modes.map((m) => `six-sur-le-terrain/${m}`).sort()).toEqual(Object.keys(ENGINES).filter((k) => k.startsWith("six-sur-le-terrain/")).sort());
  for (const m of MOTS) for (const l of ["fr", "en"] as const) expect(MOTS_SCENE[l][m].length, `${m} ${l}`).toBeGreaterThan(0);
  for (const l of ["fr", "en"] as const) { expect(EQUIPES[l]).toHaveLength(NOMS_EQUIPES); expect(new Set(EQUIPES[l]).size).toBe(NOMS_EQUIPES); } expect(new Set(VILLES).size).toBe(NOMS_VILLES);
});
it("les lettres, les poses et les signes se dessinent tous", () => {
  const all = [lettres("ABCDEFGHIJKLMNOPQRSTUVWXYZ ÉÈÊÀÂÔÎÛÇ 0123456789 !?:.,-−+×’'/%", 40), ...(Object.keys(POSES) as Pose[]).flatMap((pose) => [0, 1, 2, 3, 4, 5, 6, 7].map((h) => joueur({ hair: h, hairColor: h % 6, skin: h % 4, eyes: h % 4, mark: h % 5, outfit: h % 5 }, { pose, numero: h + 9, camp: (h % 2) as 0 | 1, gauche: h % 3 === 0, mine: (["calme", "rire", "peine"] as const)[h % 3] }))), portrait({ hair: 1, hairColor: 1, skin: 1, eyes: 1, mark: 1, outfit: 1 }, { eteint: true }), ...six.SIGNES.map(signe), svg(1, 1, "")];
  for (const s of all) { expect(s).toMatch(/^<svg xmlns/); expect(s).not.toMatch(/NaN|undefined|Infinity/); const uses = [...s.matchAll(/url\(#([\w]+)\)/g)].map((m) => m[1]!); for (const u of uses) expect(s).toContain(`id="${u}"`); }
  expect(new Set(six.SIGNES.map(signe)).size).toBe(six.SIGNES.length);
});
describe.each(modes)("%s", (mode) => {
  const e = ENGINES[`six-sur-le-terrain/${mode}`]!, rond = (n: number) => { const k = e.by ? Math.ceil(n / e.by) * e.by : n; return Math.max(e.seats.min, Math.min(e.seats.max, k)); }, tables = [...new Set([e.seats.fill, e.seats.min, 7, Math.min(e.seats.max, 24)].map(rond))];
  it("se dessine à toutes les tailles, sans pièce en double ni hors du cadre, et raconte chaque échange", () => {
    for (const n of tables) for (const variant of e.variants) for (const seat of [0, 1, null]) { if (seat === 1 && n < 2) continue; for (const { avant, nu, faits, apres } of film(mode, e, n, n + 3, variant, seat, undefined, seat === null ? "en" : "fr")) for (const [W, H] of TAILLES) {
      const p = planche(avant, W, H), faux: string[] = [], bon = (ok: boolean, quoi: string) => { if (!ok) faux.push(`${mode} ${variant} ${W}x${H} à ${n} : ${quoi}`); }; planche(nu, W, H); planche(apres, W, H); bon(p.pieces.length > 5, "scène vide");
      for (const i of p.pieces) {
        const nom = i.k === "hot" ? `zone ${i.x},${i.y}` : `${i.id} ${Math.round(i.x)},${Math.round(i.y)}`; bon(Number.isFinite(i.x + i.y), nom);
        if (i.k !== "txt") bon(i.w > 0 && i.h > 0, `${nom} sans taille`); if (i.k === "txt" || i.k === "hot") bon(i.x >= -2 && i.x <= W + 2 && i.y >= -2 && i.y <= H + 4, `${nom} hors du cadre`);
        if (i.k === "txt") { bon(!/undefined|NaN|\{n\}|\{b\}/.test(i.t), `${nom} « ${i.t} »`); bon(i.size >= 8, `${nom} trop petit`); }
      }
      const l = SCENES[mode].raconte(p, faits, apres); bon(duree(l) <= 11_000, `récit de ${duree(l)} ms`);
      for (const b of l) { if (b.b === "vole") bon(Number.isFinite(b.de.x + b.de.y + b.a.x + b.a.y), "envol perdu"); if (b.b === "dit" || b.b === "affiche") bon(!/undefined|NaN|\{/.test(b.t), `dit « ${b.t} »`); if (b.b === "dit" || b.b === "eclate") bon(Number.isFinite(b.ou.x + b.ou.y), "mot perdu"); if (b.b === "bouge") bon(p.a(b.id), `bouge ${b.id}`); }
      expect(faux.slice(0, 5)).toEqual([]);
    } }
  }, 90_000);
  it("des réponses toutes ratées ne font rien partir : aucun ballon, aucun point annoncé", () => {
    for (const variant of e.variants) for (const f of film(mode, e, e.seats.fill, 5, variant, 0, () => 0)) for (const [W, H] of [TAILLES[1], TAILLES[3]]) {
      const l = SCENES[mode].raconte(planche(f.avant, W, H), f.faits, f.apres), k = f.faits.map((x) => x.k).join(" ");
      // la frappe du passe aveugle ne demande pas de question : viser à côté reste un coup joué. Le point des favoris est le leur.
      for (const b of l) { if (mode !== "le-passe-aveugle") expect(b.b, `${mode} ${k}`).not.toBe("vole"); if (b.b === "dit" && mode !== "le-passe-aveugle" && !k.includes("leur-point")) expect(b.t, `${mode} ${k}`).not.toMatch(/\+\s?[1-9]/); }
    }
  });
  it("mon échec se montre d'abord, seul, avant toute réussite des autres", () => {
    for (const f of film(mode, e, e.seats.fill, 7, e.variants[0]!, 0, (i) => (i === 0 ? 0 : 1))) {
      if (!f.faits.some((x) => x.s === 0 && x.k === "rate")) continue; const l = SCENES[mode].raconte(planche(f.avant, 390, 330), f.faits, f.apres), i = l.findIndex((b) => b.b === "dit" && b.t === MOTS_SCENE.fr.rate), avant = l.slice(0, i); expect(i).toBeGreaterThanOrEqual(0);
      expect(avant.some((b) => b.b === "vole" || b.b === "eclate"), mode).toBe(false); expect(l[i + 1]).toMatchObject({ b: "attend" });
    }
  });
  it("tout ce qu'on peut toucher est un choix que le moteur accepte, à portée d'un doigt", () => {
    let vus = 0; for (const seat of [0, 1]) for (const variant of e.variants) for (const f of film(mode, e, Math.max(2, e.seats.fill), 11, variant, seat)) for (const m of [f.nu, f.avant]) for (const [W, H] of [TAILLES[0], TAILLES[2]]) for (const i of planche(m, W, H).pieces) if (i.k === "hot") {
      const c = i.choice as { signes?: unknown[] }; if (c.signes && !c.signes.length) continue; vus++; try { f.check(i.choice); } catch (x) { if (!["trop-de-signes", "plus-de-changement"].includes((x as { code?: string }).code ?? "")) throw new Error(`${mode} ${JSON.stringify(i.choice)} ${(x as Error).message}`); } expect(Math.min(i.w, i.h), `${mode} ${W} ${JSON.stringify(i.choice)}`).toBeGreaterThan(mode === "le-service-decisif" || mode === "le-passe-aveugle" ? 20 : 30);
    }
    expect(vus).toBeGreaterThan(20);
  });
});
