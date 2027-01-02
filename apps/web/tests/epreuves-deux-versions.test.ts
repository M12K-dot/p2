/**
 * Les Trois Épreuves, une partie à deux, l'une en 3D, l'autre en Classique : mêmes manches, mêmes faits, même bilan, et un changement de
 * version en pleine partie.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MODES_3D } from "@p2/game/src/epreuves-3d/types";
import { TRIOS } from "@/components/univers/trois-epreuves/art";
import type { MatchView } from "@/server/univers/service";
import type * as Deux from "./deux-versions";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/lib/show-correction", async (real) => ({ ...(await real<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (real) => ({ ...(await real<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", async () => (await import("./deux-versions")).actions());
vi.mock("@/components/univers/trois-epreuves/stage", async () => (await import("./deux-versions")).toileClassique());
vi.mock("@p2/game/src/epreuves-3d", async () => ({ monteUnivers: (await import("./deux-versions")).toile3D, prechargeUnivers: async () => {} }));

const D = await import("./deux-versions"), { createElement: h } = await import("react"), { Play } = await import("@/components/univers/trois-epreuves/play"), { AmbianceProvider } = await import("@/components/univers/trois-epreuves/ambiance");
const ecran = (v: Parameters<Parameters<typeof D.ouvre>[2]>[0]) => h(AmbianceProvider, { children: h(Play, { initial: v, back: "/univers/trois-epreuves" }) });
let id: Record<string, string> = {};
beforeAll(async () => { id = await D.prepare("trois-epreuves", ["awa", "ben", "cleo"]); }, 300_000); afterAll(() => D.db?.$disconnect());
D.essais({ univers: "trois-epreuves", modes: MODES_3D, ecran, eleves: () => [id.awa!, id.ben!], describe, it, expect });

// ───── la même équipe de trois, en mêlant les versions : deux élèves en 3D, un en Classique ─────
type Fait = { k: string; to?: number[]; t?: number; x?: unknown; n?: number };
const TRIO = MODES_3D.filter((m) => TRIOS.has(m)), version = (x: Deux.Version) => new Map([["p2-univers-version", x]]);
/** Une partie à trois dans la même équipe. `plan` : qui répond juste à cette manche ; `avant` : ce qui se passe devant la question. */
async function trio(mode: string, plan: (v: MatchView, n: number) => boolean[], avant?: (e: Deux.Ecran, k: number, n: number) => Promise<void>) {
  const qui = [id.awa!, id.ben!, id.cleo!], apps = [D.appareil("A 3D", qui[0]!, { local: version("3d") }), D.appareil("B Classique", qui[1]!, { local: version("classique") }), D.appareil("C 3D", qui[2]!, { local: version("3d") })];
  const m = await D.U.createMatch(qui[0]!, { universe: "trois-epreuves", mode, access: "CODE", basket: {}, config: { short: true, seconds: 90 } }, D.at(7200)), code = (await D.U.matchView(qui[0]!, m, { now: D.at() }))!.code!; for (const q of qui.slice(1)) await D.U.joinByCode(q, code, D.at());
  const l: Deux.Ecran[] = []; for (const a of apps) l.push(await D.ouvre(a, m, ecran)); await D.U.startMatch(qui[0]!, m, D.at()); const places: number[] = []; for (const e of l) places.push(Math.floor((await e.vue()).me! / 3)); const manches: { v: MatchView; questions: unknown[]; faits: Fait[][] }[] = [];
  for (let n = 0; n < 60; n++) {
    const v = await l[0]!.vue(); if (v.status !== "PLAYING") break; const bien = plan(v, n), questions: unknown[] = [], avance = apps.map((a) => a.recits.length);
    for (const [k, e] of l.entries()) { await e.relit(); await D.pretAJouer(e); if (await D.choisit(e)) await D.repond(e, bien[k]!, async () => { questions[k] = (await e.vue()).question; await avant?.(e, k, n); }); }
    for (const e of l) { await e.relit(); await D.suite(e); }
    const faits = apps.map((a, k) => a.recits.slice(avance[k]).flatMap((r) => r.faits as Fait[])); apps.forEach((a, k) => expect(a.recits.length - avance[k]!, `manche ${v.round}, ${a.nom} : ${l[k]!.texte().slice(0, 200)}`).toBe(1)); manches.push({ v, questions, faits });
  }
  const fins = []; for (const e of l) { await e.relit(); await D.suite(e); await e.relit(); fins.push((await e.vue()).end!); /* l'avis « act » : une horloge de la page a sonné pendant que l'essai lisait la base, rien de plus */ expect(e.erreurs.filter((x) => !x.includes("not wrapped in act"))).toEqual([]); await e.ferme(); } return { manches, fins, apps, places };
}
describe("la même équipe, trois élèves, deux versions mêlées", () => {
  it.each(TRIO)("%s : mêmes faits pour les trois à chaque manche, même bilan, même avec un changement de version devant la question", async (mode) => {
    const { manches, fins, apps, places } = await trio(mode, (_, n) => [n % 4 !== 3, n % 3 !== 2, n % 2 === 0], async (e, k, n) => { if (n !== 1 || k === 2) return; const vers = e.version() === "3d" ? "classique" : "3d", q = (await e.vue()).question; await e.clique(e.bouton(vers)); await D.calme(30); expect(e.version()).toBe(vers); expect((await e.vue()).question).toEqual(q); });
    expect(places, "les trois élèves doivent être dans la même équipe").toEqual([0, 0, 0]);
    for (const { v, faits } of manches) { const publics = faits.map((l) => JSON.stringify(l.filter((f) => !f.to))); expect(publics[1], `manche ${v.round}`).toBe(publics[0]); expect(publics[2], `manche ${v.round}`).toBe(publics[0]); }
    expect(fins[1]!.results).toEqual(fins[0]!.results); expect(fins[2]!.results).toEqual(fins[0]!.results); expect(new Set(fins.map((f) => f.reason)).size).toBe(1); for (const a of apps) expect(a.recits.length).toBe(manches.length);
  }, 120_000);
  it.each([[[true, true, true], [true, false, true]], [[true, false, false], [false, false, false]]])("Équipes de Trois, la synchro %j : la même question pour les trois, et le même son de tambour", async (...cas) => {
    const sync = (v: MatchView) => (v.world as { sync: boolean }).sync, tours: boolean[][] = [], { manches } = await trio("equipes-de-trois", (v) => { if (!sync(v)) return [true, true, true]; const c = cas[tours.length]!; tours.push(c); return c; }), la = manches.filter((m) => sync(m.v)); expect(la).toHaveLength(2);
    la.forEach((m, i) => { const n = cas[i]!.filter(Boolean).length, mot = n === 3 ? "unisson" : n ? "synchro" : "silence"; expect(m.questions.filter(Boolean)).toHaveLength(3); expect(m.questions[1]).toEqual(m.questions[0]); expect(m.questions[2]).toEqual(m.questions[0]); for (const f of m.faits) { const s = f.find((x) => x.t === 0 && ["unisson", "synchro", "silence"].includes(x.k))!; expect(s.k).toBe(mot); expect(s.x ?? "").toBe(cas[i]!.flatMap((b, k) => (b ? [k] : [])).join()); if (!n) expect(s.n ?? 0).toBe(0); } });
  }, 120_000);
});
