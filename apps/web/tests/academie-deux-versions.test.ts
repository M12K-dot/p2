/**
 * L'Académie des Sceaux, une partie à deux, l'une en 3D, l'autre en Classique : mêmes manches, mêmes faits, même bilan, et un changement de
 * version en pleine partie. Pour un autre univers : copier ce fichier, changer les quatre imports et l'écran (`docs/05-univers-en-volume.md`).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { MODES_3D } from "@p2/game/src/academie-3d/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }), redirect() {}, notFound() {} }));
vi.mock("next/link", async () => { const { createElement } = await import("react"); return { default: (p: object) => createElement("a", p) }; });
vi.mock("@/lib/show-correction", async (real) => ({ ...(await real<object>()), showCorrection: () => {} }));
vi.mock("@/components/learning/question-fields", async (real) => ({ ...(await real<object>()), QuestionFields: () => null, allFilled: () => true, answerOf: () => "auto" }));
vi.mock("@/app/actions/univers", async () => (await import("./deux-versions")).actions());
vi.mock("@/components/univers/academie-des-sceaux/stage", async () => (await import("./deux-versions")).toileClassique());
vi.mock("@p2/game/src/academie-3d", async () => ({ monteAcademie: (await import("./deux-versions")).toile3D, prechargeAcademie: async () => {} }));

const D = await import("./deux-versions"), { createElement: h } = await import("react"), { Play } = await import("@/components/univers/academie-des-sceaux/play"), { AmbianceProvider } = await import("@/components/univers/academie-des-sceaux/ambiance");
const ecran = (v: Parameters<Parameters<typeof D.ouvre>[2]>[0]) => h(AmbianceProvider, { children: h(Play, { initial: v, back: "/univers/academie-des-sceaux" }) });
let id: Record<string, string> = {};
beforeAll(async () => { id = await D.prepare("academie-des-sceaux", ["awa", "ben"]); }, 300_000); afterAll(() => D.db?.$disconnect());
D.essais({ univers: "academie-des-sceaux", modes: MODES_3D, ecran, eleves: () => [id.awa!, id.ben!], describe, it, expect });

describe("La Loi des Barrières : accords et lois, d'une version à l'autre", () => {
  const { U, S, appareil, ouvre, calme, choisit, repond, suite, pretAJouer, at } = D, mode = "la-loi-des-barrieres", en = (v: string) => new Map([["p2-univers-version", v]]);
  type E = Awaited<ReturnType<typeof ouvre>>; type W = { joueurs: { alliance: number | null }[]; lois: { code: string; par: number }[]; offres: { de: number; a: number }[] };
  const monde = async (e: E) => (await e.vue()).world as unknown as W, moi = async (e: E) => (await e.vue()).me!;
  const touche = (e: E, mot: RegExp) => e.clique(e.tous((n) => n.nodeName === "BUTTON" && mot.test(n.textContent))[0]);
  const eteint = (n: E["box"]) => (n as unknown as { disabled?: boolean }).disabled === true || n.hasAttribute("disabled");
  /** La feuille des accords et des lois, dans l'écran en 3D ; en Classique, ce sont des onglets, toujours là. */
  const onglet = async (e: E, k: 0 | 1 | 2) => { S.app = e.app; await D.jusqua(() => e.tous((n) => n.getAttribute("aria-haspopup") === "dialog" || n.getAttribute("id") === "loi-o0").length > 0); if (e.version() === "3d") await e.clique(e.tous((n) => n.nodeName === "BUTTON" && n.getAttribute("aria-haspopup") === "dialog")[0]); await e.clique(e.tous((n) => n.getAttribute("id") === `loi-o${k}`)[0]); };
  const ferme = async (e: E) => { const f = e.tous((n) => n.nodeName === "DIALOG")[0]; if (f) await e.clique(f.all((n) => n.nodeName === "BUTTON").at(-1)); };
  const joue = async (e: E, bien = true) => { await pretAJouer(e); await choisit2(e); await repond(e, bien); }, choisit2 = async (e: E) => { S.app = e.app; if (e.version() === "classique") await onglet(e, 0); for (let k = 0; k < 20 && eteint(e.tous((n) => n.hasAttribute("data-valider"))[0]!); k++) await e.clique(e.version() === "3d" ? e.tous((n) => n.hasAttribute("data-point") && !eteint(n) && n.getAttribute("aria-pressed") !== "true")[0] : e.tous((n) => n.nodeName === "BUTTON" && /Mission/.test(n.textContent))[0]); };
  const relis = async (l: E[]) => { for (const e of l) { await e.relit(); await suite(e); } };
  const riches = async (id: string) => { const m = await D.db.matchState.findUniqueOrThrow({ where: { matchId: id } }), s = m.state as { engine: { joueurs: { points: number; profil?: string }[] } }; for (const j of s.engine.joueurs) j.points = 300; await D.db.matchState.update({ where: { matchId: id }, data: { state: s as never } }); };
  const salon = async () => { const t = await U.createMatch(id.awa!, { universe: "academie-des-sceaux", mode, access: "CODE", basket: {}, config: { short: true, seconds: 90 } }, at(7200)); await U.joinByCode(id.ben!, (await U.matchView(id.awa!, t, { now: at() }))!.code!, at()); return t; };
  it.each([["3d", "classique"], ["classique", "3d"]] as const)("proposées en %s, reçues en %s ; puis la partie fermée se reprend dans l'autre version", async (va, vb) => {
    const t = await salon(), A = appareil("awa", id.awa!, { local: en(va) }), B = appareil("ben", id.ben!, { local: en(vb) }); let a = await ouvre(A, t, ecran), b = await ouvre(B, t, ecran);
    S.app = A; await U.startMatch(id.awa!, t, at()); await riches(t); await relis([a, b]); expect([await pretAJouer(a), await pretAJouer(b)]).toEqual([va, vb]);
    // première manche : awa propose une alliance à ben et écrit une loi, puis joue son action
    const nomB = (await a.vue()).seats[await moi(b)]!.short; await onglet(a, 1); await touche(a, new RegExp(`^${nomB}`, "i")); await ferme(a); await onglet(a, 2); await touche(a, /pacte/i); await ferme(a); expect(a.texte()).not.toMatch(/undefined|NaN/); await joue(a);
    await joue(b); await relis([a, b]); let w = await monde(b); const ia = await moi(a), ib = await moi(b); expect(w.lois.some((l) => l.par === ia && l.code === "pacte"), JSON.stringify(w.lois)).toBe(true); expect(w.offres).toContainEqual({ de: ia, a: ib }); expect((await monde(a)).lois).toEqual(w.lois);
    // ben, dans l'autre version, lit la loi en vigueur et accepte
    await pretAJouer(b); await onglet(b, 2); expect(b.texte()).toMatch(/pacte/i); await ferme(b); await onglet(b, 1); await touche(b, /accepter/i); await ferme(b);
    // awa ferme la page et reprend la même manche dans l'autre version, avec un autre choix gardé sur l'appareil
    const avant = await a.vue(); await a.ferme(); A.local.set("p2-univers-version", vb); a = await ouvre(A, t, ecran); expect(await pretAJouer(a)).toBe(vb); expect((await a.vue()).turn).toBe(avant.turn); expect((await a.vue()).world).toEqual(avant.world); await onglet(a, 2); expect(a.texte()).toMatch(/pacte/i); await ferme(a);
    await joue(b); await joue(a, false); await relis([a, b]); w = await monde(a); expect(w.joueurs[ia]!.alliance).not.toBeNull(); expect(w.joueurs[ia]!.alliance).toBe(w.joueurs[ib]!.alliance); expect((await monde(b)).joueurs.map((j) => j.alliance)).toEqual(w.joueurs.map((j) => j.alliance));
    for (const e of [a, b]) { expect(e.erreurs.slice(0, 3)).toEqual([]); await e.ferme(); } await calme(); await U.leaveMatch(id.awa!, t, at()); await U.leaveMatch(id.ben!, t, at());
  }, 120_000);
});
