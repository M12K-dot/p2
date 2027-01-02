/**
 * Deux élèves, deux appareils, une seule partie : l'un joue en 3D, l'autre en Classique, contre le vrai service et une vraie base.
 * Commun à tous les univers. Chaque univers écrit un petit fichier (voir `furtif-deux-versions.test.ts`) : ses `vi.mock`, son écran, ses modes.
 *
 * Ce qui est vrai : la page de l'univers, l'écran 3D et ses boutons, l'écran Classique, le changement de version, le service, la base.
 * Ce qui est remplacé : les deux toiles (il n'y a pas de carte graphique ici) et les champs de réponse. Avec TRACES=<dossier>, tout ce que
 * la toile 3D a reçu est gardé, et `banc3d/rejoue.mts` le fait jouer à la vraie scène.
 */
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import type { ReactNode } from "react";
import { expect, vi } from "vitest";
import type { PrismaClient } from "@p2/db";
import { ENGINES, Rng, generate } from "@p2/pedagogy";
import { MiniNode, dispatch, installDom } from "./mini-dom";
import { TEST_DB, freshDb, levelId, makeReviewer } from "./helpers";
import { seedReferentiel } from "../../../packages/db/prisma/referentiel/seed-referentiel";
import { seedProgrammes } from "../../../packages/db/prisma/referentiel/seed-programmes";
import { publishJeux, seedCep, seedJeux } from "../../../packages/db/prisma/seed-jeux";
import { publishUnivers, seedUnivers } from "../../../packages/db/prisma/seed-univers";
import { answerTo } from "../../../packages/pedagogy/tests/any-answer";
import type { MatchView } from "@/server/univers/service";

process.env.DATABASE_URL = TEST_DB; process.env.TOTP_ENCRYPTION_KEY = randomBytes(32).toString("base64"); process.env.IP_HASH_SALT = "sel-de-test-0123456789";
export type Version = "3d" | "classique";
type Fait = { k: string; to?: number[] };
/** Un élève et son appareil : ce qu'il garde, ce qu'il sait afficher, ce que sa toile a reçu. */
export type Appareil = {
  nom: string; id: string; lang: "fr" | "en"; local: Map<string, string>; session: Map<string, string>; webgl: boolean; /** La 3D refuse de s'ouvrir : fichiers introuvables, mémoire pleine. */ panne: boolean;
  /** Toiles ouvertes, dans l'ordre. */ toiles: Version[]; /** Manches racontées : par quelle version, avec quels faits. */ recits: { version: Version; faits: Fait[] }[]; /** La 3D ouverte en ce moment peut lâcher. */ lache: (() => void) | null;
  prend: ((c: unknown) => void) | null; horloges: Map<number, () => void>; pret: number; traces: unknown[];
};
export const appareil = (nom: string, id: string, o: Partial<Appareil> = {}): Appareil => ({ nom, id, lang: "fr", local: new Map(), session: new Map(), webgl: true, panne: false, toiles: [], recits: [], lache: null, prend: null, horloges: new Map(), pret: 0, traces: [], ...o });
/** Un seul appareil agit à la fois : tout ce que fait la page va à celui qui a la main. */
export const S = { app: null as unknown as Appareil, clock: Date.now(), bien: true, /** D'autres boutons qui font choisir en 3D, pour un univers dont les planches n'ont pas la classe « ordre ». */ planche: (_: MiniNode): boolean => false };
export const at = (s = 0) => new Date((S.clock += s * 1000));

const { doc, body } = installDom(), g = globalThis as unknown as Record<string, unknown>, memoire = (k: "local" | "session") => ({ getItem: (x: string) => S.app[k].get(x) ?? null, setItem: (x: string, v: string) => void S.app[k].set(x, String(v)), removeItem: (x: string) => void S.app[k].delete(x) });
g.localStorage = memoire("local"); g.sessionStorage = memoire("session"); g.FormData = class {}; g.ResizeObserver = class { constructor(private f: () => void) {} observe() { this.f(); } disconnect() {} };
Object.assign(doc, { visibilityState: "visible", hidden: false, title: "", querySelector: () => null }); Object.assign(g.window as object, { innerWidth: 390, innerHeight: 760, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
Object.assign(MiniNode.prototype, { scrollTo() {}, showModal(this: MiniNode) { this.open = true; }, close(this: MiniNode) { this.open = false; dispatch(this, "close"); }, closest: () => null, getContext: (k: string) => (k === "webgl2" && S.app.webgl ? { getExtension: () => ({ loseContext() {} }) } : null) });
Object.defineProperty(MiniNode.prototype, "options", { get(this: MiniNode) { return this.all((n) => n.nodeName === "OPTION"); } }); Object.defineProperty(MiniNode.prototype, "offsetHeight", { get: () => 180 }); Object.defineProperty(MiniNode.prototype, "offsetWidth", { get: () => 390 }); Object.defineProperty(MiniNode.prototype, "clientWidth", { get: () => 390 }); Object.defineProperty(MiniNode.prototype, "clientHeight", { get: () => 760 });
// les relectures de la page partent quand l'essai le dit, jamais au milieu du tour d'un autre
let no = 1e6; const vraie = setInterval, arrete = clearInterval, qui = new Map<number, Appareil>();
g.setInterval = (f: () => void, ms: number, ...a: unknown[]) => { if (ms === 500) return 0; if (ms !== 2500 && ms !== 6000) return vraie(f, ms, ...a); const k = ++no, app = S.app; app.horloges.set(k, f); qui.set(k, app); return k; };
g.clearInterval = (k: number) => { const app = qui.get(k); if (app) { app.horloges.delete(k); qui.delete(k); } else arrete(k); };
// les comptes à rebours et les pauses de la page passent vite
const attends = setTimeout; g.setTimeout = (f: () => void, ms = 0, ...a: unknown[]) => attends(f, ms >= 300 && ms <= 4200 ? ms / 40 : ms, ...a);
g.fetch = async (url: string) => { const id = /parties\/([\w-]+)/.exec(url)![1]!, v = await U.matchView(S.app.id, id, { now: at(1), lang: S.app.lang }); return { status: 200, json: async () => JSON.parse(JSON.stringify(v)) as unknown }; };

// ───── ce que les fichiers d'univers branchent avec vi.mock ─────
/** À la place de `@/app/actions/univers` : le vrai service, au nom de l'appareil qui a la main. */
export const actions = () => {
  const fait = async (id: string, f: () => Promise<unknown>) => { try { await f(); return { ok: true, view: await U.matchView(S.app.id, id, { now: at(), lang: S.app.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; } };
  return {
    chooseAction: (id: string, turn: number, c: unknown) => fait(id, () => U.choose(S.app.id, id, turn, c, at(2), S.app.lang)), startMatchAction: (id: string) => fait(id, () => U.startMatch(S.app.id, id, at(), S.app.lang)), switchTeamAction: (id: string) => fait(id, () => U.switchTeam(S.app.id, id, S.app.lang)), signalAction: (id: string, turn: number, k: number) => fait(id, () => U.signal(S.app.id, id, turn, k, S.app.lang)), leaveMatchAction: async (id: string) => { await U.leaveMatch(S.app.id, id, at(), S.app.lang); return { ok: true }; }, createMatchAction: async () => ({ ok: false, error: "non" }),
    answerAction: async (i: { id: string; turn: number; answer: unknown }) => {
      const q = (await db.matchTurn.findFirstOrThrow({ where: { matchId: i.id, studentId: S.app.id, turn: i.turn } })).question as unknown as { generator: Parameters<typeof generate>[0]; seed: number; difficulty: 1 | 2 | 3; copy?: { fair: boolean } };
      try { const r = await U.answer(S.app.id, i.id, i.turn, q.copy ? { fair: q.copy.fair === S.bien } : answerTo(q.generator, q.seed, q.difficulty, S.bien), 0, at(5), S.app.lang); return { ok: true, ...r, view: await U.matchView(S.app.id, i.id, { now: at(), lang: S.app.lang }) }; } catch (e) { return { ok: false, error: `ERREUR ${(e as Error).message}` }; }
    },
  };
};
type PropsToile = { ref: never; model: unknown; onPick: (c: unknown) => void };
/** À la place du décor Classique (`stage.tsx`) : il note ce qu'on lui raconte, et rend le choix qu'on y touche. */
export const toileClassique = async (nom = "Stage") => { const { createElement, useEffect, useImperativeHandle } = await import("react"); return { [nom]: ({ ref, onPick }: PropsToile) => { const a = S.app; a.prend = onPick; useEffect(() => { a.toiles.push("classique"); return () => { a.prend = null; }; }, []); useImperativeHandle(ref, () => ({ play: async (e: Fait[]) => { a.recits.push({ version: "classique", faits: e }); await new Promise((r) => setTimeout(r, 4)); } }), []); return createElement("div", { "data-toile": "classique" }); } }; };
/** À la place de `monte…` du moteur 3D : même objet que la vraie scène, sans dessin. */
export const toile3D = async (_el: unknown, m: unknown, o: { onRepli(): void; progres?(n: number): void }) => {
  const a = S.app; await Promise.resolve(); if (a.panne) throw new Error("la 3D ne s'ouvre pas"); a.toiles.push("3d"); a.lache = o.onRepli; o.progres?.(1); const suite: unknown[] = []; a.traces.push({ m, suite }); let fini = false, recit: (() => void) | null = null;
  return { set: (x: unknown) => { if (!fini) suite.push({ set: x }); }, play: (e: Fait[], n: unknown) => { a.recits.push({ version: "3d" as const, faits: e }); suite.push({ play: e, puis: n }); return new Promise<void>((r) => { recit = r; setTimeout(r, 9); }); }, resize() {}, destroy: () => { fini = true; a.lache = null; recit?.(); }, phase: (p: string) => { if (!fini) suite.push({ phase: p }); }, vise: () => null, cadre() {}, entree: async () => {}, niveau: () => "moyenne" };
};

export const U = await import("@/server/univers/service"); const { registerUser } = await import("@/server/auth/service"), react = await import("react"), { act, createElement: h } = react, { createRoot } = await import("react-dom/client"), { LocaleProvider } = await import("@/i18n/client");
export let db: PrismaClient;
/** Une base neuve, la classe de CM2, l'univers ouvert, et des élèves. */
export async function prepare(univers: string, noms: string[]): Promise<Record<string, string>> {
  db = await freshDb(); await seedReferentiel(db); const reviewer = await makeReviewer(db), ids: Record<string, string> = {}; await seedProgrammes(db); await db.appSetting.create({ data: { key: "billing.freeDailyActivities", value: 1000 } });
  await seedJeux(db, { levels: ["CM2"] }); await seedCep(db); await publishJeux(db, reviewer); await db.curriculum.updateMany({ data: { status: "PUBLISHED" } }); await seedUnivers(db); await publishUnivers(db, univers);
  const d = { db, totpKey: process.env.TOTP_ENCRYPTION_KEY!, ipSalt: process.env.IP_HASH_SALT!, sessionTtlDays: 30, now: () => new Date() };
  for (const k of noms) { ids[k] = (await registerUser(d, { kind: "STUDENT", username: `deux.${k}`, password: "maths2026a", displayName: k, levelId: await levelId(db) })).userId; await db.student.update({ where: { userId: ids[k]! }, data: { academicLevelId: await levelId(db, "CM2", "CM-FR") } }); }
  return ids;
}
export const calme = async (ms = 12) => { await act(async () => { await new Promise((r) => setTimeout(r, ms)); }); };
/** Attend qu'une chose soit vraie à l'écran : une réponse du serveur, un récit qui finit. */
export const jusqua = async (ok: () => boolean) => { for (let k = 0; k < 400 && !ok(); k++) await calme(10); return ok(); };
const occupe = (e: Ecran) => e.tous((n) => n.getAttribute("aria-busy") === "true").length > 0;
const a = (n: MiniNode, k: string) => n.hasAttribute(k), eteint = (n: MiniNode) => (n as unknown as { disabled?: boolean }).disabled === true || a(n, "disabled"), classe = (n: MiniNode) => String(n.className ?? n.getAttribute("class") ?? "");
export type Ecran = Awaited<ReturnType<typeof ouvre>>;
/** Ouvre la partie sur un appareil. `monte` : l'écran de l'univers, avec ce qui l'entoure. */
export async function ouvre(app: Appareil, id: string, monte: (v: MatchView) => ReactNode) {
  S.app = app; const box = doc.createElement("div"), erreurs: string[] = []; body.appendChild(box); const spy = vi.spyOn(console, "error").mockImplementation((...x) => { const t = x.map(String).join(" "); if (!/not wrapped in act|Not wrapped in act/.test(t)) erreurs.push(t.slice(0, 300)); /* un minuteur de la page qui tombe entre deux gestes de l'essai */ });
  const v = (await U.matchView(app.id, id, { now: at(), lang: app.lang, open: true }))!, root = createRoot(box as unknown as HTMLElement);
  await act(async () => root.render(h(LocaleProvider, { locale: app.lang, children: monte(JSON.parse(JSON.stringify(v)) as MatchView) }))); await calme();
  const tous = (ok: (n: MiniNode) => boolean) => box.all(ok), clique = async (n: MiniNode | undefined, type = "click") => { if (!n) throw new Error(`rien à toucher : ${box.textContent.slice(0, 300)}`); S.app = app; await act(async () => { dispatch(n, type, { detail: 0 }); }); await calme(); };
  return {
    app, id, box, erreurs, tous, clique, texte: () => box.textContent, vue: async () => { S.app = app; return (await U.matchView(app.id, id, { now: at(), lang: app.lang }))!; },
    /** La version à l'écran ; null pendant le chargement ou le choix. */ version: (): Version | null => (tous((n) => classe(n).split(" ").includes("volume")).length ? "3d" : tous((n) => n.getAttribute("data-toile") === "classique").length ? "classique" : null),
    /** Relit la partie, comme la page le fait toute seule. */ relit: async () => { S.app = app; await act(async () => { for (const f of [...app.horloges.values()]) f(); await new Promise((r) => setTimeout(r, 30)); }); await calme(25); },
    /** Le bouton qui mène à une version : au premier choix, au salon, en pleine partie. */ bouton: (x: Version) => tous((n) => n.nodeName === "BUTTON" && n.getAttribute("data-version") === x)[0],
    ferme: async () => { S.app = app; await act(async () => root.unmount()); spy.mockRestore(); body.removeChild(box); },
  };
}
let graine = 29; const hasard = (n: number) => { graine = (graine * 16807) % 2147483647; return graine % n; };
/** Le coup d'un bon joueur, lu dans l'état de la partie. */
async function coup(e: Ecran, v: MatchView): Promise<unknown> { const s = (await db.matchState.findUniqueOrThrow({ where: { matchId: e.id } })).state as { engine: unknown }, m = ENGINES[`${v.universe}/${v.mode}`]!; return m.check(s.engine, v.me!, m.bot(s.engine, v.me!, new Rng(v.turn * 97 + v.me! + hasard(5)))); }
const valider = (e: Ecran) => e.tous((n) => a(n, "data-valider"))[0], sûr = (t: string) => expect(t, t.slice(0, 500)).not.toMatch(/undefined|NaN|\[object|ERREUR/);
/** Choisit comme un élève : en 3D on touche les points et les boutons ; en Classique on touche le décor. Rend faux s'il n'y a rien à choisir. */
export async function choisit(e: Ecran): Promise<boolean> {
  S.app = e.app; if (!valider(e)) return false; const v = await e.vue(); if (v.step !== "choose") return false;
  if (e.version() === "3d") for (let k = 0; k < 60 && eteint(valider(e)!); k++) { const l = e.tous((n) => n.nodeName === "BUTTON" && (a(n, "data-point") || classe(n).includes("ordre") || S.planche(n)) && !eteint(n) && n.getAttribute("aria-pressed") !== "true" && !a(n, "aria-expanded")); expect(l.length, `rien à toucher en 3D : ${e.texte().slice(0, 300)}`).toBeGreaterThan(0); await e.clique(l[hasard(l.length)]); }
  else { const c = await coup(e, v); await act(async () => e.app.prend!(c)); await calme(6); for (let k = 0; k < 40 && eteint(valider(e)!); k++) { const l = e.tous((n) => n.nodeName === "BUTTON" && n.getAttribute("aria-pressed") === "false" && !eteint(n) && !a(n, "data-version")); expect(l.length, `rien à toucher en Classique : ${e.texte().slice(0, 300)}`).toBeGreaterThan(0); await e.clique(l[hasard(l.length)]); } }
  sûr(e.texte()); return true;
}
/** Valide le choix, puis répond, juste ou non. `avant` : ce qui se passe entre la question et la réponse. */
export async function repond(e: Ecran, bien: boolean, avant?: () => Promise<void>): Promise<void> {
  S.app = e.app; const t0 = (await e.vue()).turn; expect(eteint(valider(e)!), `bouton bloqué : ${e.texte().slice(0, 300)}`).toBe(false); const q = () => e.tous((n) => n.nodeName === "FORM" && n.getAttribute("id") === "coup")[0]; await e.clique(valider(e)); for (let k = 0; k < 200 && !q(); k++) { await calme(15); if (k > 4) { const w = await e.vue(); if (w.turn !== t0 || (w.step !== "answer" && w.step !== "choose")) break; /* un choix sans question : la manche est déjà jouée */ } } await calme(20);
  if (q()) { await avant?.(); S.app = e.app; S.bien = bien; /* une copie à juger : il faut trancher avant d'envoyer */ const juge = e.tous((n) => a(n, "data-juge") && !eteint(n))[0]; if (juge) await e.clique(juge); await e.clique(q(), "submit"); await jusqua(() => !occupe(e)); await calme(20); sûr(e.texte()); await suite(e); }
}
/** Lit la correction et la referme, puis laisse la manche se raconter. */
export async function suite(e: Ecran): Promise<void> { S.app = e.app; for (let k = 0; k < 6; k++) { const n = e.tous((x) => x.nodeName === "BUTTON" && a(x, "data-suite"))[0]; if (!n) break; await e.clique(n); await calme(20); const m = e.tous((x) => x.nodeName === "BUTTON" && a(x, "data-suite"))[0]; if (m && m === n) await calme(300); } }
/** Le compte à rebours d'un univers se reconnaît à ses classes, ou à la marque `data-compte`. */
export const pretAJouer = async (e: Ecran) => { S.app = e.app; const pas = () => !e.version() || (e.version() === "3d" && !e.app.lache) || e.tous((n) => a(n, "data-compte") || /(^| )(compte|iris fixed)( |$)/.test(classe(n))).length > 0; for (let k = 0, bon = 0; k < 300 && bon < 3; k++) { bon = pas() ? 0 : bon + 1; if (bon < 3) await calme(10); } return e.version(); };
export const garde = (mode: string, app: Appareil) => { const d = process.env.TRACES; if (!d || !app.traces.length) return; mkdirSync(d, { recursive: true }); writeFileSync(`${d}/${mode}.json`, JSON.stringify(app.traces)); };

type Essai = { univers: string; modes: readonly string[]; ecran: (v: MatchView) => ReactNode; eleves: () => [string, string]; /** Réglages de la partie, pour un mode qui en demande. */ config?: (mode: string) => object; /** Un mode où l'on joue l'un après l'autre, ou qui a des manches sans question : un tour des deux élèves peut y faire plusieurs manches. */ alterne?: (mode: string) => boolean; describe: typeof import("vitest").describe; it: typeof import("vitest").it; expect: typeof import("vitest").expect };
/** Ce que chaque mode doit réussir pour être mis en ligne avec ses deux versions. */
export function essais({ univers, modes, ecran, eleves, config, alterne = () => false, describe, it }: Essai) {
  const salon = async (mode: string, o: object = {}) => { const [x] = eleves(); const id = await U.createMatch(x, { universe: univers, mode, access: "CODE", basket: {}, config: { short: true, seconds: 90, ...config?.(mode), ...o } }, at(7200)), code = (await U.matchView(x, id, { now: at() }))!.code!; await U.joinByCode(eleves()[1], code, at()); return id; };
  const depart = async (e: Ecran) => { S.app = e.app; await U.startMatch(e.app.id, e.id, at()); };
  /** Une manche des deux élèves ; rend faux quand la partie est finie. */
  const manche = async (l: Ecran[], bien: boolean[], avant?: (k: number) => Promise<void>) => { for (const [k, e] of l.entries()) { await e.relit(); await pretAJouer(e); if (await choisit(e)) await repond(e, bien[k]!, avant && (() => avant(k))); } for (const e of l) { await e.relit(); await suite(e); } return (await l[0]!.vue()).status === "PLAYING"; };
  describe.each([...modes])("%s, à deux versions", (mode) => {
    it("une partie à deux, l'un en 3D, l'autre en Classique, jusqu'au bilan ; chacun change de version en route", async () => {
      const [x, y] = eleves(), A = appareil("3D", x, { local: new Map([["p2-univers-version", "3d"]]) }), B = appareil("Classique", y, { local: new Map([["p2-univers-version", "classique"]]) }), id = await salon(mode);
      const a = await ouvre(A, id, ecran), b = await ouvre(B, id, ecran); expect((await a.vue()).seats.filter((s) => s.me)).toHaveLength(1); await depart(a); await a.relit(); expect(await pretAJouer(a)).toBe("3d"); await b.relit(); expect(await pretAJouer(b)).toBe("classique");
      const faits = new Map<number, [number, number]>(), tours = alterne(mode), passe = new Set<number>(); let va = true, n = 0, revenu = false;
      for (; va && n < 60; n++) {
        const t = (await a.vue()).turn, r = [A.recits.length, B.recits.length]; let change = false;
        va = await manche([a, b], [n % 3 !== 1, n % 3 !== 1 && n % 2 === 0], n === 1 || (tours && n > 1) ? async (k) => {
          if (passe.has(k)) return; passe.add(k);
          // la question est à l'écran : on passe à l'autre version, puis on répond à la même question
          const e = [a, b][k]!, { question: q, turn: t } = await e.vue(), avant = e.version()!, vers: Version = avant === "3d" ? "classique" : "3d"; await e.clique(e.bouton(vers)); await calme(30); expect(e.version()).toBe(vers); const w = await e.vue(); expect(w.question).toEqual(q); expect(w.step).toBe("answer"); expect(w.turn).toBe(t); expect(w.until).toBeTruthy(); change = true;
        } : undefined);
        // la manche a été racontée une fois à chacun, avec les mêmes faits ; si personne ne peut jouer la suivante (tous à terre), le serveur la joue aussitôt et elle est racontée aussi
        const fa = A.recits.slice(r[0]), fb = B.recits.slice(r[1]); faits.set(t, [fa.length, fb.length]); const joues = Math.max(1, Math.min(fa.length, ((await a.vue()).log.at(-1)?.turn ?? t) - t + 1)); expect(tours ? [Math.min(1, fa.length), fb.length] : [fa.length, fb.length], `manche ${t} : ${a.texte().slice(0, 300)} / ${b.texte().slice(0, 300)}`).toEqual(tours ? [1, fa.length] : [joues, joues]); const la = tours ? fa.flatMap((x) => x.faits) : fa[0]!.faits, lb = tours ? fb.flatMap((x) => x.faits) : fb[0]!.faits, publics = (l: Fait[]) => (tours ? /* deux manches arrivées ensemble : une version peut ne montrer que la dernière en entier */ l.filter((f, i) => l.findIndex((g) => JSON.stringify(g) === JSON.stringify(f)) === i) : l).filter((f) => JSON.stringify(la).includes(JSON.stringify(f)) && JSON.stringify(lb).includes(JSON.stringify(f))); expect(publics(la).length).toBe(publics(lb).length); expect(la.length * lb.length).toBeGreaterThan(0);
        if (n === 1 && !tours) { expect(change || (await a.vue()).status === "FINISHED").toBe(true); if (a.version() === "classique" && b.version() === "3d") { expect(A.recits.at(-1)!.version).toBe("classique"); expect(B.recits.at(-1)!.version).toBe("3d"); } }
        if ((tours ? !revenu && !change && passe.size === 2 : n === 2) && va && a.version() === "classique") { revenu = true; S.app = A; await a.clique(a.bouton("3d")); await calme(30); expect(a.version()).toBe("3d"); S.app = B; await b.clique(b.bouton("classique")); await calme(30); expect(b.version()).toBe("classique"); }
      }
      if (tours) { expect(passe.size).toBe(2); expect(new Set(A.recits.map((x) => x.version)).size * new Set(B.recits.map((x) => x.version)).size).toBe(4); } expect(va, `pas de fin : ${a.texte().slice(0, 300)}`).toBe(false); for (const e of [a, b]) { await e.relit(); await suite(e); await e.relit(); }
      const [va2, vb2] = [await a.vue(), await b.vue()]; expect(va2.status).toBe("FINISHED"); expect(va2.end!.results).toEqual(vb2.end!.results); expect(va2.end!.reason).toBe(vb2.end!.reason);
      for (const e of [a, b]) { expect(e.tous((q) => q.nodeName === "A" && (q.getAttribute("href") ?? "").startsWith(`/univers/${univers}`)).length, `pas de bilan : ${e.texte().slice(0, 300)}`).toBeGreaterThan(0); sûr(e.texte()); expect(e.erreurs.slice(0, 3)).toEqual([]); await e.ferme(); }
      garde(mode, A); garde(`${mode}-b`, B);
    }, 120_000);
    it("les deux ratent : rien n'avance, et les deux versions racontent le même raté", async () => {
      const [x, y] = eleves(), A = appareil("3D", x, { local: new Map([["p2-univers-version", "3d"]]) }), B = appareil("Classique", y, { local: new Map([["p2-univers-version", "classique"]]) }), id = await salon(mode), a = await ouvre(A, id, ecran), b = await ouvre(B, id, ecran); await depart(a);
      await manche([a, b], [false, false]); const k = (l: Appareil) => l.recits.at(-1)!.faits.filter((f) => !f.to).map((f) => f.k).sort(); expect(k(A).filter((z) => k(B).includes(z)).length).toBeGreaterThan(0); if (!alterne(mode)) { expect(A.recits).toHaveLength(1); expect(B.recits).toHaveLength(1); } expect(A.recits.length).toBe(B.recits.length); for (const e of [a, b]) { expect(e.erreurs.slice(0, 3)).toEqual([]); await e.ferme(); } await U.leaveMatch(x, id, at()); await U.leaveMatch(y, id, at());
    }, 60_000);
  });
  describe("le choix de la version", () => {
    const mode = modes[0]!, seul = (x: string) => U.createMatch(x, { universe: univers, mode, access: "SOLO", basket: {}, config: { short: true, ...config?.(mode) } }, at(7200));
    it("à la première partie, l'élève choisit, et son choix reste sur cet appareil ; en Classique, la 3D n'est jamais ouverte", async () => {
      const [x] = eleves(), A = appareil("neuf", x), id = await seul(x), e = await ouvre(A, id, ecran); expect(e.version()).toBeNull(); expect(A.toiles).toEqual([]); expect(e.bouton("3d")).toBeTruthy(); await e.clique(e.bouton("classique")); expect(await pretAJouer(e)).toBe("classique"); expect(A.local.get("p2-univers-version")).toBe("classique"); await manche([e], [true]); expect(A.toiles).toEqual(["classique"]); expect(e.erreurs.slice(0, 3)).toEqual([]); await e.ferme();
      const f = await ouvre(A, id, ecran); expect(await pretAJouer(f)).toBe("classique"); await f.ferme(); const B = appareil("autre", x), k = await ouvre(B, id, ecran); expect(k.version()).toBeNull(); await k.clique(k.bouton("3d")); expect(await pretAJouer(k)).toBe("3d"); await k.ferme(); await U.leaveMatch(x, id, at());
    }, 60_000);
    it("en anglais, le choix n'a pas un mot de français", async () => { const [x] = eleves(), A = appareil("anglais", x, { lang: "en" }), id = await seul(x), e = await ouvre(A, id, ecran); expect(e.texte()).toMatch(/How do you want to play/); expect(e.texte()).not.toMatch(/Classique|Comment|jeu /); await e.clique(e.bouton("3d")); expect(await pretAJouer(e)).toBe("3d"); await e.ferme(); await U.leaveMatch(x, id, at()); }, 60_000);
    it("un appareil sans 3D joue en Classique, avec une phrase, et sans qu'on lui demande rien", async () => { const [x] = eleves(), A = appareil("vieux", x, { webgl: false }), id = await seul(x), e = await ouvre(A, id, ecran); expect(await pretAJouer(e)).toBe("classique"); expect(e.texte()).toMatch(/Cet appareil ne sait pas afficher la 3D/); await manche([e], [true]); expect(A.toiles).toEqual(["classique"]); expect(e.erreurs.slice(0, 3)).toEqual([]); await e.ferme(); await U.leaveMatch(x, id, at()); }, 60_000);
    it("la 3D ne s'ouvre pas : la partie continue en Classique, à la même manche", async () => { const [x] = eleves(), A = appareil("panne", x, { panne: true, local: new Map([["p2-univers-version", "3d"]]) }), id = await seul(x), e = await ouvre(A, id, ecran); for (let k = 0; k < 20 && e.version() !== "classique"; k++) await calme(10); expect(e.version()).toBe("classique"); expect(e.texte()).toMatch(/La 3D ne tient pas/); expect((await e.vue()).turn).toBe(1); await manche([e], [true]); expect((await e.vue()).turn).toBe(2); expect(A.local.get("p2-univers-version")).toBe("3d"); await e.ferme(); await U.leaveMatch(x, id, at()); }, 60_000);
    it("la 3D lâche en pleine question : la question reste, la réponse compte", async () => {
      const [x] = eleves(), A = appareil("lache", x, { local: new Map([["p2-univers-version", "3d"]]) }), id = await seul(x), e = await ouvre(A, id, ecran); expect(await pretAJouer(e)).toBe("3d"); await manche([e], [true]); await choisit(e);
      await repond(e, true, async () => { const q = (await e.vue()).question; S.app = A; await act(async () => A.lache!()); await calme(20); expect(e.version()).toBe("classique"); expect((await e.vue()).question).toEqual(q); }); await e.relit(); await suite(e); expect(A.recits.map((r) => r.version)).toEqual(["3d", "classique"]); expect((await e.vue()).turn).toBe(3); await e.ferme(); await U.leaveMatch(x, id, at());
    }, 60_000);
    it("le temps d'une manche est le même pour les deux versions, et le récit ne le mange pas", async () => {
      const [x, y] = eleves(), A = appareil("3D", x, { local: new Map([["p2-univers-version", "3d"]]) }), B = appareil("Classique", y, { local: new Map([["p2-univers-version", "classique"]]) }), id = await salon(mode), a = await ouvre(A, id, ecran), b = await ouvre(B, id, ecran); await depart(a); await manche([a, b], [true, true]);
      const m = await db.match.findUniqueOrThrow({ where: { id }, include: { secret: true } }), s = m.secret!.state as { turnAt: string }; expect((await a.vue()).until).toBe((await b.vue()).until); expect(m.turnEndsAt!.getTime() - new Date(s.turnAt).getTime()).toBe((90 + U.RECIT) * 1000); await a.ferme(); await b.ferme(); await U.leaveMatch(x, id, at()); await U.leaveMatch(y, id, at());
    }, 60_000);
  });
}
