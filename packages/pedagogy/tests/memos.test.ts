import { describe, expect, it } from "vitest";
import { BASE_NAMES, FOND, MEMOS, MEMO_KINDS, gameCards, isShort, SKILL_NAMES, arcadeKey, cardId, cardText, generate, memoOf, type BaseName } from "../src";
import { ARCADE_CHAPTERS } from "../src/arcade-content";
import { isExtraChapter, isMemoChapter } from "../src";
import { eq, ev, same } from "./arcade-oracle";

const LOCALES = ["fr", "en"] as const;
const FRENCH = /\b(le|la|les|est|une|des|du|combien|quel|quelle|pour|avec|dans|ou|et|vaut)\b/i;

describe("contenu des mémos", () => {
  it("chaque compétence a deux techniques de nature différente et au moins quatre cartes sans doublon", () => {
    expect(Object.keys(MEMOS).sort()).toEqual([...BASE_NAMES].sort());
    for (const n of BASE_NAMES) for (const base of [false, true]) {
      const m = memoOf(n, base);
      expect(new Set(m.tips.map((t) => t[0])).size, n).toBeGreaterThanOrEqual(2);
      for (const t of m.tips) { expect(t[0] in MEMO_KINDS).toBe(true); for (const x of [t[1], t[2]]) { expect(x.length, `${n} : ${x}`).toBeLessThanOrEqual(170); expect(x).toMatch(/[.?!)]$/); } }
      expect(m.cards.length, n).toBeGreaterThanOrEqual(4);
      for (const l of LOCALES) {
        const deck = m.cards.map((c) => cardText(c, l));
        expect(new Set(deck.map((c) => c[0])).size, `${n} ${l}`).toBe(deck.length);
        const short = gameCards(n, base).map((c) => cardText(c, l)[1]); expect(new Set(short).size, `${n} ${l}`).toBe(short.length);
        m.cards.forEach((c, i) => { const [cue, answer] = deck[i]!, long = !isShort(c); expect(cue.length, cue).toBeLessThanOrEqual(long ? 90 : 62); expect(answer.length, answer).toBeLessThanOrEqual(long ? 90 : 48); });
      }
      for (const t of [...m.tips.map((t) => t[2]), ...m.cards.flatMap((c) => cardText(c, "en"))]) if (FRENCH.test(t) || /[éèàùçœ]/.test(t)) expect.fail(`${n} : du français en anglais « ${t} »`);
    }
  });

  it("aucune carte n'a deux bonnes réponses dans son paquet, même écrites autrement", () => {
    const value = (s: string) => { try { return ev(s.replace(/(?<![√\d])\d+\/\d+/g, "($&)")); } catch { return null; } };
    for (const n of BASE_NAMES) {
      const got = gameCards(n).map((c) => cardText(c, "en")[1]).flatMap((a) => { const v = value(a); return v === null ? [] : [[a, v] as const]; });
      got.forEach(([a, v], i) => { const twin = got.slice(0, i).find(([, w]) => eq(v, w)); expect(twin, `${n} : « ${a} » vaut « ${twin?.[0]} »`).toBeUndefined(); });
    }
  });

  it("l'identifiant d'une carte suit sa question, pas sa place, et reste unique", () => {
    const ids = BASE_NAMES.flatMap((n) => memoOf(n).cards.map((c) => cardId(n, c)));
    expect(new Set(ids).size).toBe(ids.length);
    // valeur figée : si elle change, les révisions gardées sur les téléphones sont perdues
    expect(cardId("priorites", ["2 + 3 × 4", "14"])).toBe(cardId("priorites", ["2 + 3 × 4", "autre réponse"]));
    expect(cardId("priorites", ["2 + 3 × 4", "14"])).toBe("priorites.c4zz51g");
  });

  it("un jeu de mémo ne repose presque jamais la même manche dans une partie", () => {
    let same = 0, all = 0;
    for (const c of ARCADE_CHAPTERS) for (const g of c.games) if (g.scene === "cartes") for (let s = 1; s <= 6; s++) {
      const past = new Set<string>();
      g.rules.rounds.forEach((r, i) => { const k = generate(r.generator, s * 7919 + i, r.max ?? 3).solution.filter((x) => x.includes("→")).sort().join("|"); all++; if (past.has(k)) same++; past.add(k); });
    }
    expect(same / all).toBeLessThan(0.05); // 0,34 avec quatre ou cinq cartes par paquet
  });

  it("les cartes calculables sont justes (évaluées par l'oracle, sans le moteur)", () => {
    let checked = 0;
    const value = (s: string) => { try { return ev(s.replace(/(?<![√\d])\d+\/\d+/g, "($&)")); } catch { return null; } };
    const expr = (a: string, b: string, v: string) => { try { return same(a, b, v); } catch { return null; } };
    for (const n of BASE_NAMES) for (const c of gameCards(n)) {
      const [cue, answer] = cardText(c, "en");
      const a = value(cue), b = value(answer);
      if (a !== null && b !== null) { expect(eq(a, b), `${n} : ${cue} = ${answer}`).toBe(true); checked++; continue; }
      const hole = /^(.+) = (.+) × \?$/.exec(cue);
      if (hole) { expect(ev(hole[1]!), cue).toBe(ev(hole[2]!) * ev(answer)); checked++; continue; }
      const eqn = /^([^=]+) = ([^=]+)$/.exec(cue), sol = answer.split(" or ").map((s) => /^x = (.+)$/.exec(s)?.[1]);
      if (eqn && sol.every(Boolean) && value(sol[0]!) !== null) { try { for (const s of sol) expect(eq(ev(eqn[1]!, { x: ev(s!) }), ev(eqn[2]!, { x: ev(s!) })), `${cue} : ${answer}`).toBe(true); checked++; continue; } catch (e) { if (e instanceof Error && /inattendu|attendue|reste/.test(e.message)) { /* pas une équation numérique */ } else throw e; } }
      if (/x/.test(cue) && /^[\dx²³√()+−×/ ]+$/.test(cue + answer)) { const r = expr(cue, answer, "x"); if (r !== null) { expect(r, `${n} : ${cue} = ${answer}`).toBe(true); checked++; } }
    }
    expect(checked).toBeGreaterThanOrEqual(60);
  });
});

describe("plateaux de cartes à relier", () => {
  it("jamais deux réponses de même valeur : une bonne association ne peut pas être refusée", () => {
    const value = (s: string) => { try { return ev(s.replace(/(?<![√\d])\d+\/\d+/g, "($&)")); } catch { return null; } };
    let boards = 0;
    for (const key of new Set(ARCADE_CHAPTERS.flatMap((c) => c.pool.map((e) => e.generator)))) for (const d of [1, 2, 3] as const) for (let seed = 1; seed <= 12; seed++) {
      if (key.endsWith(".fr.v1")) continue; // l'oracle lit les nombres écrits à l'anglaise ; les cartes sont les mêmes
      const g = generate(key, seed, d); if ((g.layout !== "memory" && g.layout !== "pairs") || g.spec.type !== "MULTI_STEP") continue;
      boards++;
      for (const labels of [g.spec.parts.map((p) => p.label), (g.spec.parts[0]!.spec as { options: { label: string }[] }).options.map((o) => o.label)]) {
        expect(new Set(labels.map((x) => x.trim().toLowerCase())).size, `${key} ${seed}`).toBe(labels.length);
        const got = labels.map(value); got.forEach((v, i) => { if (v !== null) for (let j = 0; j < i; j++) if (got[j] !== null) expect(eq(v, got[j]!), `${key} ${d} ${seed} : « ${labels[i]} » = « ${labels[j]} »`).toBe(false); });
      }
    }
    expect(boards).toBeGreaterThan(500);
  });
  it("aucune question de mémo n'accepte la réponse d'une autre carte du paquet : cas relevés et corrigés", () => {
    // paquet, puis réponses qui ne doivent plus jamais voisiner : elles répondaient à la même question
    for (const [n, ...twins] of [["parite", "f paire", "paire"], ["parite", "f impaire", "impaire"], ["numeration", "dix mille", "10 000"], ["thales", "(MN) parallèle à (BC)", "les droites sont parallèles"], ["interets", "capital + intérêts", "C × (1 + t/100)ⁿ"], ["pgcd-ppcm", "produit des deux nombres", "35"]] as const)
      expect(memoOf(n).cards.filter((c) => (twins as readonly string[]).includes(c[1])).length, `${n} : ${twins.join(" / ")}`).toBeLessThanOrEqual(1);
  });
});

// Mémos arrivés avec les derniers lots de leçons : leurs cartes de fond restent à écrire.
const SANS_FOND = new Set(["methodes-numeriques", "plan-incline", "projectile", "travail-energie", "loi-normale", "logique", "poisson", "intervalle-confiance", "moments", "coordonnees-polaires", "mhs", "escompte", "emprunt", "douane", "doses-soins"]);
const AVEC_FOND = BASE_NAMES.filter((n) => !SANS_FOND.has(n));

describe("cartes de fond", () => {
  const value = (s: string) => { try { return ev(s.replace(/(?<![√\d])\d+\/\d+/g, "($&)")); } catch { return null; } };
  it("chaque compétence a le sens, l'emploi ou l'erreur à éviter, et un exemple traité, expliqués dans les deux langues", () => {
    for (const n of AVEC_FOND) {
      const f = FOND[n] ?? [], kinds = f.map((c) => c[0]);
      expect(f.length, n).toBeGreaterThanOrEqual(4);
      expect(new Set(kinds).size, n).toBeGreaterThanOrEqual(3);
      expect(kinds.includes("p"), `${n} : aucune erreur à corriger`).toBe(true);
      expect(kinds.includes("e"), `${n} : aucun exemple`).toBe(true);
      expect(memoOf(n).cards.length, n).toBeGreaterThanOrEqual(9);
      for (const c of f) {
        for (const why of [c[3], c[6]]) { expect(why.length, why).toBeLessThanOrEqual(170); expect(why, n).toMatch(/[.?!…]$/); }
        for (const t of c) expect(t, n).toBe(t.trim());
        for (const t of c.slice(4)) if (FRENCH.test(t) || /[éèàùçœ«»]/.test(t)) expect.fail(`${n} : du français en anglais « ${t} »`);
        // une carte sans texte est la même dans les deux langues, à l'écriture des nombres près
        const digits = (s: string) => (s.replace(/(?<=\d) (?=\d{3})/g, "").replace(/(?<=\d),(?=\d{3})/g, "").match(/\d+/g) ?? []).sort().join(" ");
        if (c[0] === "e") expect(digits(c[2]), `${n} : ${c[2]} / ${c[5]}`).toBe(digits(c[5]));
      }
    }
  });
  it("une carte « Trouve l'erreur » montre bien une égalité fausse, et sa correction est juste", () => {
    let checked = 0;
    for (const n of AVEC_FOND) for (const c of FOND[n] ?? []) if (c[0] === "p") {
      const m = /^([^=:]+) = (?:.+ = )?([^=]+)$/.exec(c[4]); if (!m) continue;
      const a = value(m[1]!), b = value(m[2]!), good = value(c[5].split(" = ").at(-1)!);
      if (a !== null && b !== null) { expect(eq(a, b), `${n} : ${c[4]} est vrai`).toBe(false); if (good !== null) expect(eq(a, good), `${n} : ${c[4]} → ${c[5]}`).toBe(true); checked++; continue; }
      if (/^[\dx²³()+−×/ ]+$/.test(m[1]! + m[2]!)) { let r: boolean | null = null; try { r = same(m[1]!, m[2]!, "x"); } catch { /* hors de portée de l'oracle */ } if (r === null) continue; expect(r, `${n} : ${c[4]} est vrai`).toBe(false); try { expect(same(m[1]!, c[5], "x"), `${n} : ${c[5]}`).toBe(true); } catch (e) { if (!/inattendu|attendue|reste/.test(String(e))) throw e; } checked++; }
    }
    expect(checked).toBeGreaterThanOrEqual(12);
  });
  it("seules les réponses courtes entrent dans les jeux", () => {
    for (const n of AVEC_FOND) { const long = memoOf(n).cards.filter((c) => !isShort(c)); expect(long.length, n).toBeGreaterThanOrEqual(3); expect(gameCards(n).length + long.length).toBe(memoOf(n).cards.length); }
  });
});

describe("étapes dans l'ordre", () => {
  const lines = (name: string, seed: number, d: 1 | 2 | 3) => { const i = generate(arcadeKey(name as BaseName, "en"), seed, d); if (i.spec.type !== "ORDER") throw new Error(name); const at = new Map(i.spec.items.map((x) => [x.id, x.label])); return { goal: i.statement, seq: i.spec.expected.map((x) => at.get(x)!) }; };
  it("chaque ligne d'un calcul garde la valeur de la précédente", () => {
    for (const n of ["operations", "priorites", "fraction-calcul", "puissances"]) for (const d of [1, 2, 3] as const) for (let s = 1; s < 80; s++) {
      const { goal, seq } = lines(`etapes-${n}`, s, d), start = /(?:work out|write|simplify) (.+?)(?: by| with| as|\.$)/.exec(goal)![1]!;
      for (const l of seq) expect(eq(ev(l), ev(start)), `${goal} → ${l}`).toBe(true);
    }
  });
  it("la solution vérifie l'équation, le système et chaque ligne", () => {
    for (const d of [1, 2, 3] as const) for (let s = 1; s < 120; s++) {
      const { goal, seq } = lines("etapes-equation-1", s, d), x = ev(seq.at(-1)!.split(" = ")[1]!);
      for (const l of [goal.replace("We solve ", "").replace(/\.$/, ""), ...seq]) { const [a, b] = l.split(" = ") as [string, string]; expect(eq(ev(a, { x }), ev(b, { x })), `${goal} → ${l}`).toBe(true); }
      const sys = lines("etapes-systeme", s, d), X = ev(sys.seq[3]!.split(" = ")[1]!), Y = ev(/y = (\S+?)\.$/.exec(sys.seq[4]!)![1]!), m = /^We solve y = (.+) and (.+) = (.+)\.$/.exec(sys.goal)!;
      expect(eq(ev(m[1]!, { x: X }), Y) && eq(ev(m[2]!, { x: X, y: Y }), ev(m[3]!)), sys.goal).toBe(true);
    }
  });
  it("PGCD, pourcentage, Pythagore, trinôme, intégrale : le résultat final est recalculé", () => {
    const nums = (t: string) => (t.replace(/,(?=\d{3})/g, "").replace(/−/g, "-").match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number), g = (a: number, b: number): number => (b ? g(b, a % b) : a);
    for (const d of [1, 2, 3] as const) for (let s = 1; s < 80; s++) {
      const p = lines("etapes-pgcd-ppcm", s, d), [a, b] = nums(p.goal); expect(nums(p.seq.at(-1)!)[0]).toBe(/LCM/.test(p.goal) ? (a! * b!) / g(a!, b!) : g(a!, b!));
      const k = lines("etapes-pourcentage", s, d), [P, t] = nums(k.goal); expect(nums(k.seq.at(-1)!)[0], k.goal).toBeCloseTo(P! * (1 + (/up/.test(k.goal) ? 1 : -1) * Math.abs(t!) / 100));
      const y = lines("etapes-pythagore", s, d), v = nums(y.goal); if (!/right-angled\?/.test(y.goal)) expect(nums(y.seq.at(-1)!)[0], y.goal).toBeCloseTo(/look for BC/.test(y.goal) ? Math.hypot(v[0]!, v[1]!) : Math.sqrt(v[1]! ** 2 - v[0]! ** 2)); else expect(/not/.test(y.seq.at(-1)!), y.goal).toBe(Math.hypot(v[0]!, v[1]!) !== v[2]);
      const q = lines("etapes-signe-trinome", s, d), f = /of (.+)\.$/.exec(q.goal)![1]!, r = nums(q.seq[3]!.split("roots, ")[1]!); for (const x of r) expect(eq(ev(f, { x }), 0), q.goal).toBe(true); if (/sign of/.test(q.goal)) expect(ev(f, { x: (r[0]! + r[1]!) / 2 }) < 0, q.goal).toBe(/negative/.test(q.seq[4]!));
      const I = lines("etapes-integrale", s, d), m = /f\(x\) = (.+) from (\S+) to (\S+)\.$/.exec(I.goal)!, lo = ev(m[2]!), hi = ev(m[3]!); let S = 0; for (let j = 0; j < 400; j++) S += ev(m[1]!, { x: lo + ((j + 0.5) * (hi - lo)) / 400 }) * (hi - lo) / 400; expect(ev(I.seq.at(-1)!.split(" = ")[1]!), I.goal).toBeCloseTo(S, 1);
    }
  });
});

describe("chapitres ajoutés", () => {
  const extra = ARCADE_CHAPTERS.filter((c) => c.kind === "extra");
  it("chaque classe a ses cartes mémo, ses étapes et son calcul mental, sans toucher aux chapitres du programme", () => {
    for (const level of new Set(ARCADE_CHAPTERS.map((c) => c.level))) {
      const mine = extra.filter((c) => c.level === level);
      expect(mine.some((c) => c.slug === "jeux-memo") && mine.some((c) => c.slug === "jeux-defis"), level).toBe(true);
      expect(new Set(mine.flatMap((c) => c.games.map((g) => g.scene)))).toEqual(new Set(["cartes", "danse", "griot"]));
    }
    for (const c of ARCADE_CHAPTERS) { expect(isExtraChapter(c.slug), c.slug).toBe(c.kind === "extra"); if (isMemoChapter(c.slug)) expect(c.lessons).toHaveLength(0); }
  });
  it("un mémo ne montre jamais une carte hors du programme de la classe", () => {
    for (const c of extra) for (const e of c.pool) {
      const m = /^memo-(.+?)(-base)?\.(fr|en)\.v1$/.exec(e.generator); if (!m || !MEMOS[m[1] as BaseName].plus) continue;
      const refs = ARCADE_CHAPTERS.filter((x) => x.level === c.level && x.kind === "chapter").flatMap((x) => x.pool.filter((p) => p.generator === `${m[1]}.${m[3]}.v1`));
      if (!m[2]) expect(refs.some((p) => p.difficulty === 3), `${c.level} ${e.generator}`).toBe(true);
    }
  });
  it("le nom de la compétence est le même que dans le programme", () => { expect(Object.keys(SKILL_NAMES).sort()).toEqual([...BASE_NAMES].sort()); });
});
