/** L'Académie des Sceaux : tout ce que les moteurs disent a son texte, en français et en anglais. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENGINES, Rng, UNIVERSES, sceaux, type Topic } from "@p2/pedagogy";
import { academieEn, academieFr } from "@/i18n/univers-academie";
import { hud, narrate } from "@/components/univers/academie-des-sceaux/narration";
import { ruleLabel } from "@/lib/regles-univers";
import type { MatchView } from "@/server/univers/service";

const A = "academie-des-sceaux", KEYS = Object.keys(ENGINES).filter((k) => k.startsWith(`${A}/`)), here = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const topics: Topic[] = ["MATHS", "FR", "ANG", "SCI", "HIST"].flatMap((subject, i) => [0, 1, 2].map((k) => ({ id: `${subject}${k}`, subject, label: `Leçon ${i}${k}`, shapes: ["calculer", "ranger", "ordonner", "regler", "construire"], count: 6 }) as unknown as Topic));

describe.each(KEYS)("%s", (key) => {
  const mode = key.split("/")[1]!, e = ENGINES[key]!;
  it("a sa fiche, ses variantes, sa relique et son portail", () => {
    for (const t of [academieFr, academieEn]) { const m = t.modes[mode]!; expect(m.steps.length).toBeGreaterThanOrEqual(3); expect([m.short, m.brief, m.win, m.lose, ...m.steps].every((x) => x.length > 8)).toBe(true); for (const v of e.variants) expect(t.variants[v]).toHaveLength(2); expect(t.file.item[mode]).toBeTruthy(); }
    const art = here("../src/components/univers/academie-des-sceaux/art.tsx"); expect(art.split(mode).length).toBeGreaterThan(2);
  });
  it.each([["fr", academieFr], ["en", academieEn]] as const)("chaque événement et chaque fin se racontent (%s)", (_, t) => {
    const missing = new Set<string>(), reasons = new Set<string>();
    for (let seed = 1; seed <= 24; seed++) {
      const n = Math.max(e.seats.min, Math.min(e.seats.max, [1, 2, 4, 8, 14][seed % 5]!)), r = new Rng(seed), skill = [0.2, 0.5, 0.75, 0.95][seed % 4]!, seats = Array.from({ length: n }, (_, i) => ({ team: i % 2 }));
      let s = e.setup({ seed, seats, topics, rules: e.rules.parse({}), variant: e.variants[seed % e.variants.length]!, short: seed % 2 === 0, difficulty: 1 } as never), end = null as null | { reason: string };
      for (let k = 0; k < 60 && !end; k++) {
        const moves = seats.flatMap((_, i) => { if (!e.active(s, i)) return []; const choice = e.check(s, i, e.bot(s, i, r)), ok = r.next() < skill; return [{ seat: i, choice, score: ok ? 1 : 0, strength: ok ? 1 : 0, hints: 0 }]; });
        const out = e.resolve(s, moves as never, r); s = out.state;
        const v = { mode, me: 0, variant: "x", teams: e.teams, seats: seats.map((x, i) => ({ i, short: `Nom${i}`, team: x.team })), subjects: {}, world: e.view(s, 0) } as unknown as MatchView;
        for (const ev of out.events) if (!t.ev[mode]?.[ev.k]) missing.add(ev.k);
        for (const l of [...narrate(v, out.events as never, t), ...hud(v, t)]) expect(l).not.toMatch(/undefined|NaN|\{|\}|^\s|: $|\bnull\b/);
        // l'élève se reconnaît : « (toi) » suit son nom, et jamais celui d'un autre
        for (const l of narrate(v, out.events as never, t)) { expect(l).not.toMatch(t === academieFr ? /Nom0(?! \(toi\))/ : /Nom0(?! \(you\))/); expect(l).not.toMatch(/Nom(?:[1-9]\d*) \((?:toi|you)\)/); }
        end = out.outcome;
      }
      expect(end).not.toBeNull(); reasons.add(end!.reason);
    }
    expect([...missing]).toEqual([]); for (const r of reasons) expect(t.end.reasons[r]).toBeTruthy();
  });
});
it("chaque réglage a son nom pour l'administration", () => { for (const key of KEYS) for (const k of Object.keys(ENGINES[key]!.rules.parse({}) as object)) expect(ruleLabel("academie-des-sceaux", k, key.split("/")[1]), `${key}.${k}`).not.toBe(k); });
it("chaque refus d'un moteur a son message", () => {
  const dir = "../../../packages/pedagogy/src/univers/academie-des-sceaux", service = here("../src/server/univers/service.ts");
  for (const key of KEYS) void key;
  const files = ["exorcisme", "tournoi", "missions", "techniques", "domaine", "combat", "reliques", "eclair", "transfiguration", "breches", "barrieres/partie", "barrieres/alliances", "barrieres/lois"], codes = new Set(files.flatMap((f) => [...here(`${dir}/${f}.ts`).matchAll(/(?:RuleError|non)\(([^)]*)\)|return ("(?:soi-meme|alliance-existante|deux-alliances|sans-alliance)"|[^;]*"alliance-pleine")/g)].map((m) => [m[0], m[1] ?? m[2]!]).flatMap((m) => [...m[1]!.matchAll(/"([a-z-]+)"/g)].map((x) => x[1]!))));
  codes.delete("invalide"); expect(codes.size).toBeGreaterThan(8); for (const c of codes) expect(service, c).toMatch(new RegExp(`(^|[\\s{,])"?${c}"?: \\[`, "m"));
});
it("les listes ont toutes leur texte, et le français ne porte ni tiret long ni émoji", () => {
  expect(UNIVERSES.find((x) => x.code === A)!.modes).toHaveLength(15);
  for (const t of [academieFr, academieEn]) { expect(t.seals).toHaveLength(sceaux.SEALS.length); expect(t.signs).toHaveLength(sceaux.SIGNS.length); expect(t.act.places).toHaveLength(sceaux.PLACES.length); expect(t.ranks).toHaveLength(7); for (const k of sceaux.TECHS) expect(t.act.techs[k]).toBeTruthy(); for (const k of sceaux.LAWS) expect(t.act.laws[k]).toBeTruthy(); for (const k of sceaux.JOBS) expect(t.act.jobs[k]).toBeTruthy(); for (const k of sceaux.RELICS) expect(t.act.relics[k]).toHaveLength(3); for (const k of sceaux.FORMS) expect(t.act.forms[k]).toBeTruthy(); expect(t.act.districts).toHaveLength(sceaux.DISTRICTS.length); for (const k of sceaux.TRIALS) expect(t.act.trials[k]).toBeTruthy(); }
  expect(here("../src/i18n/univers-academie.ts")).not.toMatch(/[—–]|\p{Extended_Pictographic}/u);
});
