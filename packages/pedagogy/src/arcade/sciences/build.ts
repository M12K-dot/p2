/**
 * Passe des programmes de physique et de chimie (programmes-*.ts) aux
 * chapitres enregistrés en base : une leçon du programme = une fiche et un jeu,
 * un combat final par classe et par matière. Une classe dont les séries n'ont
 * pas la même liste de leçons a une fiche par groupe de séries.
 */
import { LessonExplanation, WorkedExample } from "../../content";
import { generate, type Difficulty } from "../../generators";
import type { ArcadeChapter, ArcadeExercise, ArcadeGame, ArcadeLesson } from "../build";
import type { Loc } from "../core";
import { ARCADE_PREFIX } from "../prefix";
import { arcadeKey } from "../registry";
import { SCIENCES, type ScienceName } from "./index";
import { bossOf } from "./boss";
import { PROGRAMMES, type SciClass, type SciLesson } from "./programmes";

const SUBJ: Record<string, string> = { PHYSICS: "phy", CHEMISTRY: "chi", PCT: "pct" };
/** Les classes qui débutent la matière n'ont pas de troisième niveau. */
const MAX2 = new Set(["FORM_1", "FORM_2", "QUATRIEME"]);
const low = (s: string) => s.toLowerCase().replace(/_/g, "-");
/** Un jeu qui sert deux leçons garde le numéro de la première. */
const ref = (id: string) => low(id.split("+")[0]!).replace(/[^a-z0-9]+/g, "-");
const slugify = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60).replace(/-[^-]*$/, (m, i: number) => (i > 45 ? "" : m));

/** Ce que l'élève fait de ses mains, par plateau. */
const GOAL: Record<string, readonly [fr: string, en: string]> = {
  PLACE: ["glisse chaque étiquette à sa place", "drag each label to its place"], GAUGE: ["règle l'appareil sur la bonne valeur", "set the instrument to the right value"],
  VECT: ["trace les flèches à la bonne longueur et dans le bon sens", "draw each arrow with the right length and direction"], PLOT: ["place les points et trace la courbe", "plot the points and draw the graph"],
  BALANCE: ["ajoute des molécules jusqu'à l'équilibre", "add molecules until both sides balance"], COUNT: ["ajoute ou retire des pièces jusqu'au compte juste", "add or remove pieces until the count is right"],
  MOLECULE: ["construis la molécule atome par atome", "build the molecule atom by atom"], CIRCUIT: ["pose les composants et ferme le circuit", "place the components and close the circuit"],
  LEVER: ["accroche les masses pour équilibrer la barre", "hang the masses to balance the beam"], OPTIC: ["amène l'image là où les rayons se croisent", "move the image to where the rays meet"],
  ANGLE: ["tourne le rayon jusqu'au bon angle", "turn the ray to the right angle"], WAVE: ["règle l'onde sur l'écran", "shape the wave on the screen"], LEVELS: ["fais sauter l'électron d'un niveau à l'autre", "make the electron jump between levels"],
  LOGIC: ["choisis les portes qui donnent la bonne sortie", "choose the gates that give the right output"], MOVES: ["avance étape par étape jusqu'au but", "move step by step to the target"],
  LAB: ["fais l'expérience et arrête-toi au bon moment", "run the experiment and stop at the right moment"], PTABLE: ["touche les bonnes cases du tableau périodique", "tap the right boxes of the periodic table"],
  INTERVAL: ["place les deux bornes sur la droite", "set the two ends on the line"], CELLS: ["remplis les bonnes cases", "fill in the right cells"], BARS: ["monte les barres à la bonne hauteur", "raise the bars to the right height"], ORDER: ["remets les étapes dans l'ordre", "put the steps back in order"],
};
/** Un sigle, un symbole ou un nom propre garde sa majuscule au milieu d'une phrase. */
const PROPER = /^(\p{Lu}{2}|\p{Lu}[₀-₉0-9]|pH|pKa|Archim|Kepler|Newton|Doppler|Compton|Young|Kirchhoff|Boyle|Charles|Hess|Faraday|Lewis|Le Chatelier|Venturi|v =|.Raoult)/u;
const inline = (s: string) => (PROPER.test(s) ? s : s[0]!.toLowerCase() + s.slice(1));
/** Un tri ou une association a sa réponse en lignes « groupe : exemples » : on en fait le tableau à retenir. */
function tableOf(steps: readonly string[], L: 0 | 1) {
  const rows = steps.map((s) => /^(.{1,155}?)\s?: (.{1,155})\.?$/.exec(s)?.slice(1, 3).map((x) => x.replace(/\.$/, "")));
  return steps.length >= 2 && steps.length <= 8 && rows.every((r) => r) ? [{ kind: "table", head: L ? ["Clue", "What goes with it"] : ["Repère", "Ce qui va avec"], rows }] : [];
}

/** Un chapitre très fourni est coupé en parties égales : jamais plus de huit leçons sur une page. */
const PAGE = 8;
const parts = (L: 0 | 1) => (ch: SciClass["chapters"][number]): SciClass["chapters"][number][] => {
  const n = Math.ceil(ch.lessons.length / PAGE), at = (k: number) => Math.round((k * ch.lessons.length) / n);
  return n < 2 ? [ch] : Array.from({ length: n }, (_, k) => ({ ...ch, title: `${ch.title} (${k + 1} ${L ? "of" : "sur"} ${n})`, lessons: ch.lessons.slice(at(k), at(k + 1)) }));
};

const cache = new Map<string, ReturnType<typeof generate>>();
const sample = (n: ScienceName, l: Loc, seed: number, d: Difficulty) => {
  const k = `${n}/${l}/${seed}/${d}`;
  if (!cache.has(k)) cache.set(k, generate(arcadeKey(n, l), seed, d));
  return cache.get(k)!;
};

function chaptersOf(c: SciClass): ArcadeChapter[] {
  const L: 0 | 1 = c.curriculum === "CM-EN" ? 1 : 0, locale: Loc = L ? "en" : "fr", s = SUBJ[c.subject]!, tr = c.tracks.length ? `-${low(c.tracks.join(""))}` : "";
  const max: Difficulty = MAX2.has(c.level) ? 2 : 3, levels = ([1, 2, 3] as Difficulty[]).filter((d) => d <= max);
  const base = { curriculum: c.curriculum, level: c.level, locale, subject: c.subject, tracks: c.tracks };
  const skillCode = (g: ScienceName) => `${c.level}_${s}${tr}_${g}`.toUpperCase().replace(/-/g, "_"), title = (g: ScienceName) => (L ? SCIENCES[g]!.en : SCIENCES[g]!.fr);
  const uses = (gens: readonly ScienceName[]): ArcadeExercise[] => gens.flatMap((g) => levels.map((difficulty) => ({ generator: arcadeKey(g, locale), difficulty, skill: skillCode(g) })));
  const round = (g: ScienceName, label: string) => ({ generator: arcadeKey(g, locale), ...(max < 3 ? { max } : {}), label });

  const lessonOf = (l: SciLesson, order: number): ArcadeLesson => {
    const seen = new Set<string>(), g0 = l.gens[0]!, ex = sample(g0, locale, 7 + order, Math.min(2, max) as Difficulty);
    const blocks = l.gens.flatMap((g) => {
      const easy = sample(g, locale, 101, 1), top = sample(g, locale, 300, max), sort = easy.spec.type === "PLACE" && !/\d/.test(easy.statement);
      const text = [...(sort && easy.statement ? [easy.statement] : []), ...easy.hints, ...sample(g, locale, 102, Math.min(2, max) as Difficulty).hints].filter((h) => !seen.has(h) && seen.add(h)).slice(0, 4).join(" ");
      return [...(text ? [{ kind: "rule", title: title(g), text }] : []), ...(top.spec.type === "PLACE" ? tableOf(top.solution, L) : [])];
    });
    return {
      slug: `lecon-${ref(l.id)}`, title: l.title, order, skill: skillCode(g0),
      explanation: LessonExplanation.parse({ intro: L ? "What to remember, one worked example, then your turn at the bench." : "Ce qu'il faut retenir, un exemple résolu, puis à toi de manipuler.", blocks, completion: { correctNeeded: 3 } }),
      workedExample: WorkedExample.parse({ statement: ex.statement ? `${ex.statement} ${ex.question}` : ex.question, steps: ex.solution.slice(0, 15), answer: ex.solution.at(-1)! }),
      exercises: uses(l.gens),
    };
  };
  const gameOf = (l: SciLesson): ArcadeGame => {
    const goals = [...new Set(l.gens.map((g) => sample(g, locale, 101, 1).spec.type))].slice(0, 2).map((t) => GOAL[t]![L]), doing = goals.join(L ? ", then " : ", puis ");
    return {
      code: `${ARCADE_PREFIX}${low(c.level)}-${s}${tr}-${ref(l.id)}`, name: l.title, scene: "atelier",
      pitch: `${doing[0]!.toUpperCase()}${doing.slice(1)}. ${L ? "You practise:" : "Tu travailles :"} ${l.gens.map((g) => inline(title(g)).replace(/ \?$/, "")).join(L ? "; " : " ; ")}.`,
      rules: {
        version: 1, mechanic: "COMPLETE_FORMULA", lives: 3, passScore: 0.6, winAccuracy: 0.6,
        rounds: Array.from({ length: 5 }, (_, n) => round(l.gens[n % l.gens.length]!, `${L ? "Trial" : "Essai"} ${n + 1}`)),
      },
    };
  };

  const owned = new Set<ScienceName>(), slugs = new Set<string>(), start = s === "chi" ? 500 : 300;
  const chapters = c.chapters.flatMap(parts(L)).map((ch, i): ArcadeChapter => {
    const fresh = [...new Set(ch.lessons.flatMap((l) => l.gens))].filter((g) => !owned.has(g));
    fresh.forEach((g) => owned.add(g));
    let slug = `${ARCADE_PREFIX}${s}${tr}-${slugify(ch.title.replace(/ \(\d+ (?:of|sur) \d+\)$/, ""))}`;
    if (slugs.has(slug)) slug += `-${i + 1}`;
    slugs.add(slug);
    return {
      ...base, kind: "chapter", slug, title: ch.title, order: start + i,
      summary: L ? `${ch.lessons.length} lesson${ch.lessons.length > 1 ? "s" : ""} to work through with your hands.` : `${ch.lessons.length} leçon${ch.lessons.length > 1 ? "s" : ""} à travailler en manipulant.`,
      skills: fresh.map((g, k) => ({ code: skillCode(g), name: title(g), order: k + 1 })), lessons: ch.lessons.map((l, k) => lessonOf(l, k + 1)), pool: [], games: ch.lessons.map(gameOf),
    };
  });

  const boss = bossOf(c), lessons = c.chapters.flatMap((ch) => ch.lessons), main = [...new Set(lessons.map((l) => l.gens[0]!))], firsts = main.length < 8 ? [...new Set(lessons.flatMap((l) => l.gens))] : main;
  if (!boss || firsts.length < 6) return chapters;
  // Huit notions prises à intervalle régulier dans tout le programme.
  const n = Math.min(8, firsts.length), picked = Array.from({ length: n }, (_, k) => firsts[Math.floor(((k + 0.5) * firsts.length) / n)]!), label = (g: ScienceName, k: number) => `${L ? "Attack" : "Assaut"} ${k}${L ? ": " : " : "}${inline(title(g))}`;
  chapters.push({
    ...base, kind: "boss", slug: `${ARCADE_PREFIX}${s}${tr}-boss`, title: boss, order: start + 190, skills: [], lessons: [], pool: uses(picked),
    summary: L ? "The final challenge of the subject." : "Le grand défi de la matière.",
    games: [{
      code: `${ARCADE_PREFIX}${low(c.level)}-${s}${tr}-boss`, name: boss, scene: "boss",
      pitch: L ? "The whole programme in one battle. Each right move costs the boss some health; a mistake costs you a heart." : "Tout le programme en un seul combat. Chaque manipulation juste lui retire de la vie ; une erreur te coûte un cœur.",
      rules: {
        version: 1, mechanic: "BOSS_BATTLE", lives: 3, passScore: 0.6, winAccuracy: 0, rounds: picked.slice(0, 5).map((g, k) => round(g, label(g, k + 1))),
        boss: { maxHp: 100, damage: [20, 20, 20, 20, 20], extraRounds: picked.slice(5).map((g, k) => round(g, label(g, k + 6))), maxRounds: 8 },
      },
      boss: { name: boss, rewardXp: 150, phases: L ? [{ label: "Shield up", from: 100 }, { label: "Angry", from: 60 }, { label: "Last breath", from: 25 }] : [{ label: "Bouclier", from: 100 }, { label: "Colère", from: 60 }, { label: "Dernier souffle", from: 25 }] },
    }],
  });
  return chapters;
}

export const SCIENCE_CHAPTERS: readonly ArcadeChapter[] = PROGRAMMES.flatMap(chaptersOf);
