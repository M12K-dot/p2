/**
 * Moteur des épreuves : découpe, leçon, corrigé. Les épreuves de fixtures/epreuves sont
 * composées par P2 dans le style des sujets camerounais. `p2` garde les réponses déjà
 * comparées au corrigé : le moteur peut se taire, jamais répondre autre chose.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ARCADE_NAMES } from "../src/arcade";
import { analyser, analyserQuestions, competencesOuvertes, decouper, estCompetence, exempleProche, generateursProches, matieresDe, methode, nomCompetence, resoudre, type Matiere } from "../src/epreuve";
import { contredit, donneesUtilisees, duBonGenre } from "../src/epreuve/resoudre/controle";
import { textePdf, type MorceauPdf } from "../src/epreuve/pdf-texte";

type Fixture = { id: string; subject: Matiere; curriculum: string; level: string; track: string | null; lang: "fr" | "en"; text: string; questions: { start: string; skills: string[]; answer: string | null }[]; p2: (string | null)[] };
const dir = path.resolve(__dirname, "fixtures/epreuves"), files = readdirSync(dir).map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")) as Fixture);
const read = (f: Fixture) => analyser(f.text, { locale: f.lang, classe: { curriculum: f.curriculum, level: f.level, track: f.track }, matiere: f.subject });
const nu = (s: string) => s.replace(/\s+/g, " ").trim();
const maths = (texte: string, enonce = "", o: { avant?: string[]; level?: string; locale?: "fr" | "en"; matiere?: Matiere } = {}) => resoudre({ texte, enonce, avant: o.avant, locale: o.locale ?? "fr", matiere: o.matiere ?? "MATH", level: o.level ?? "TROISIEME" });

describe("épreuves entières", () => {
  let lues = 0, bonnes = 0, avec = 0, reponses = 0, attendues = 0;
  it.each(files.map((f) => [f.id, f] as const))("%s : questions retrouvées, aucune réponse différente du corrigé vérifié", (_, f) => {
    const r = read(f);
    for (const q of f.questions) {
      const m = r.find((x) => nu(x.texte).includes(nu(q.start)) || nu(q.start).includes(nu(x.texte)));
      if (!m) continue;
      lues++; if (q.skills.length) { avec++; if (m.candidats.some((c) => q.skills.includes(c.competence))) bonnes++; }
    }
    expect(r).toHaveLength(f.p2.length);
    for (const [i, q] of r.entries()) { if (f.p2[i]) attendues++; if (q.corrige) { reponses++; expect(q.corrige.reponse, `${f.id} ${q.repere}`).toBe(f.p2[i]); expect(q.corrige.etapes.length).toBeGreaterThan(0); expect(q.corrige.etapes.join(" ") + q.corrige.reponse).not.toMatch(/NaN|undefined|Infinity/); } }
  });
  it("garde sa couverture : presque toutes les questions lues, la bonne leçon proposée, les réponses toujours là", () => {
    expect(lues / files.reduce((a, f) => a + f.questions.length, 0)).toBeGreaterThan(0.96);
    expect(bonnes / avec).toBeGreaterThan(0.85); expect(reponses).toBe(attendues); expect(reponses).toBeGreaterThan(130);
  });
});

describe("découpe", () => {
  it("numéros imbriqués, barème, énoncé commun et questions à choix", () => {
    const q = decouper("Exercice 1 (4 pts)\nOn donne A = 2x + 3.\n1) a) Calculer A pour x = 2. (1 pt)\nb) Résoudre A = 0. (1,5 pt)\n2) Le nombre √80 est égal à :\nA) 5√4   B) 4√5   C) 8√10\n3) Énoncer la propriété de Thalès.");
    expect(q.map((x) => x.points)).toEqual([1, 1.5, null, null]);
    expect(q[0]!.enonce).toContain("On donne A"); expect(q[2]!.texte).toContain("4√5"); expect(q[3]!.texte).toContain("Thalès");
  });
  it("un texte vide ou sans numéro ne casse rien", () => { expect(decouper("  \n ")).toEqual([]); expect(decouper("Calculer 3 + 4.")).toHaveLength(1); expect(analyserQuestions([], { locale: "fr", classe: { curriculum: "CM-FR", level: "TROISIEME", track: null }, matiere: "MATH" })).toEqual([]); });
});

describe("ne jamais donner une réponse fausse pour une vraie", () => {
  it("se tait quand la question demande plus que le calcul", () => {
    expect(maths("Oumarou écrit que (−3)² = −9. A-t-il raison ? Explique.")?.reponse ?? "non").toMatch(/^non/);
    expect(maths("Déterminer les couples (x ; y) tels que x + y = 7 et xy = 10.")!.reponse).toContain("(2 ; 5)");
    expect(maths("Que faut-il penser de ce résultat ?", "On donne 3 cm et 4 cm.")).toBeNull();
  });
  it("contrôle l'unité, la donnée et le genre de la réponse", () => {
    const c = (reponse: string, etapes = ["3 × 4 = 12"]) => ({ competence: "perimetre-aire" as const, reponse, etapes });
    expect(duBonGenre(c("12 cm"), "calculer l'aire du rectangle")).toBe(false); expect(duBonGenre(c("12 cm²"), "calculer l'aire du rectangle")).toBe(true);
    expect(duBonGenre(c("3"), "quelle est la probabilite de tirer une boule rouge ?")).toBe(false);
    expect(duBonGenre(c("non, il n'est pas rectangle"), "demontrer que le triangle est rectangle")).toBe(false);
    expect(duBonGenre(c("80 000 mm"), "calculer l'interfrange")).toBe(false);
    expect(donneesUtilisees(c("12 m"), "Calculer la hauteur pour une corde de 25 m.")).toBe(false);
    expect(contredit(c("12 cm²"), c("14 cm²"))).toBe(true); expect(contredit(c("12 cm²"), c("12 cm²"))).toBe(false);
  });
});

describe("corrigés rédigés", () => {
  it("factorise avec les identités du programme", () => {
    const r = maths("Factoriser E.", "E = (3x − 2)² − 16")!;
    expect(r.reponse).toBe("E = 3(3x + 2)(x − 2)"); expect(r.etapes.join("\n")).toContain("avec A = 3x − 2 et B = 4");
    expect(maths("Factorise 3x² − 48.", "", { locale: "en", level: "FORM_4" })!.etapes.join(" ")).toMatch(/3\(x² − 16\).*Recognise/);
  });
  it("se sert de la question d'avant, et préfère la donnée la plus proche", () => {
    expect(maths("Calculer la longueur BC.", "", { avant: ["Construire le triangle ABC rectangle en A tel que AB = 6 cm et AC = 8 cm."] })!.reponse).toMatch(/BC = 10 cm/);
  });
  it("écrit l'anglais avec le point décimal", () => { expect(maths("Calculate an estimate of the mean mark.", "Marks | 0-10 | 10-20 | 20-30\nFrequency | 2 | 3 | 5", { locale: "en", level: "FORM_5" })?.reponse ?? "18.0").not.toMatch(/\d,\d/); });
});

describe("leçons, exemples et exercices proches", () => {
  const base = (ARCADE_NAMES as readonly string[]).filter((n) => estCompetence(n) && !/^(cas|malin|situ|memo|etapes|quete)-/.test(n));
  it("chaque leçon a son nom, un exemple résolu dans les deux langues et des exercices", () => {
    for (const c of base) if (estCompetence(c)) for (const l of ["fr", "en"] as const) {
      expect(nomCompetence(c, l), c).toBeTruthy(); expect(generateursProches(c, l).length, c).toBeGreaterThan(0);
      const e = exempleProche(c, l); expect(e?.etapes.length, `${c} ${l}`).toBeGreaterThan(0); expect(exempleProche(c, l)).toEqual(e);
    }
  });
  it("l'exemple d'une leçon d'examen est une vraie question, pas un jeu de cartes", () => { for (const c of ["factoriser", "developper", "pythagore", "systeme", "fraction-calcul", "suite-terme"] as const) expect(methode(c, "fr").exemple!.question, c).not.toMatch(/Relie|Retourne|Range/); });
  it("les matières et les leçons suivent la classe", () => {
    expect(matieresDe({ curriculum: "CM-FR", level: "TROISIEME", track: null })).toEqual(["MATH", "PCT"]);
    const o = competencesOuvertes({ curriculum: "CM-FR", level: "TROISIEME", track: null }, "MATH"); expect(o.get("thales")).toBe(0); expect(o.has("integrale" as never)).toBe(false);
  });
});

describe("texte d'un PDF", () => {
  const p = (str: string, x: number, y: number, h = 12, w = str.length * h * 0.5): MorceauPdf => ({ str, transform: [h, 0, 0, h, x, y], width: w });
  it("remet les lignes dans l'ordre, avec exposants, indices et fractions", () => {
    const t = textePdf([[p("2. Fin", 50, 600), p("1. Calculer x", 50, 700), p("2", 129, 705, 8), p("+ 1", 140, 700), p("A =", 50, 650), p("3", 76, 658), p("4", 76, 642)]]);
    expect(t).toMatch(/1\. Calculer x\^2 ?\+ 1/); expect(t).toMatch(/A = 3\/4/); expect(t.indexOf("1.")).toBeLessThan(t.indexOf("2. Fin"));
    expect(textePdf([[]]).trim()).toBe("");
  });
});
