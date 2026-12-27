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
import { SCIENCES, SCI_QUESTS, casOf, isNewQuest, premieresOf, questStep, type ScienceName } from "./index";
import { bossOf } from "./boss";
import { PROGRAMMES, type SciClass, type SciLesson } from "./programmes";

const SUBJ: Record<string, string> = { PHYSICS: "phy", CHEMISTRY: "chi", PCT: "pct", /* CM2, préparation au CEP */ MATH: "cep", SCIENCES: "sci", LANGUE_FRANCAISE: "fra", HISTORY: "his", GEOGRAPHY: "geo", ECM: "ecm", ANGLAIS: "ang", ICT: "tic", EDUCATION_ARTISTIQUE: "art", EPS: "eps", CULTURES_NATIONALES: "cul", /* Class 6 */ ENGLISH_LANGUAGE: "eng", FRENCH: "fre", CITIZENSHIP: "civ", /* secondaire */ SVTEEHB: "svt", COMPUTER_SCIENCE: "inf", PHILOSOPHY: "phl", LITTERATURE: "lit", BIOLOGY: "bio", ECONOMICS: "eco", LITERATURE_ENGLISH: "len", ACCOUNTING: "acc", COMMERCE: "com", GEOLOGY: "gly", RELIGIOUS_STUDIES: "rel", LOGIC: "log", FOOD_NUTRITION: "foo", HUMAN_BIOLOGY: "hbi" };
/** Fin du primaire : CM2 et Class 6. */
const PRIMAIRE = new Set(["CM2", "CLASS_6"]);
/** Matières de lettres du primaire : on y parle d'exercices, pas de situations de laboratoire. */
const LETTRES = new Set(["LANGUE_FRANCAISE", "HISTORY", "GEOGRAPHY", "ECM", "ANGLAIS", "ICT", "EDUCATION_ARTISTIQUE", "EPS", "CULTURES_NATIONALES", "ENGLISH_LANGUAGE", "FRENCH", "CITIZENSHIP", "SVTEEHB", "COMPUTER_SCIENCE", "PHILOSOPHY", "LITTERATURE", "BIOLOGY", "ECONOMICS", "LITERATURE_ENGLISH", "ACCOUNTING", "COMMERCE", "GEOLOGY", "RELIGIOUS_STUDIES", "LOGIC", "FOOD_NUTRITION", "HUMAN_BIOLOGY"]);
/** Classes d'examen du secondaire : les matières écrites en fiches y ont leurs épreuves blanches. */
const EXAMENS: Readonly<Record<string, string>> = { TROISIEME: "BEPC", PREMIERE: "probatoire", TERMINALE: "baccalauréat", FORM_5: "GCE O Level", UPPER_SIXTH: "GCE A Level" };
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
  INTERVAL: ["place les deux bornes sur la droite", "set the two ends on the line"], CELLS: ["remplis les bonnes cases", "fill in the right cells"], TOUCHE: ["touche les bons mots dans le texte", "tap the right words in the text"], BARS: ["monte les barres à la bonne hauteur", "raise the bars to the right height"], ORDER: ["remets les étapes dans l'ordre", "put the steps back in order"],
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

/**
 * Les scènes « en situation » d'une leçon, notion après notion : la première de
 * chaque notion, puis la deuxième… `from` décale le départ quand une autre
 * leçon de la classe travaille déjà les mêmes notions.
 */
const scenesOf = (gens: readonly ScienceName[], from = 0, part: "premieres" | "suite" = "premieres"): ScienceName[] => {
  const lists = gens.map((g) => { const x = part === "suite" ? casOf(g).slice(premieresOf(g)) : casOf(g).slice(0, premieresOf(g)); return x.map((_, i) => x[(i + from) % x.length]!); });
  return Array.from({ length: Math.max(0, ...lists.map((x) => x.length)) }, (_, k) => lists.flatMap((x) => x[k] ?? [])).flat();
};
/** Manches d'un jeu en situation : cinq ou six, complétées par le jeu de base quand la leçon a peu de scènes. */
const CAS_ROUNDS = 6;
/** Un troisième jeu ne vaut la peine que s'il apporte au moins deux scènes que la leçon ne joue pas encore. */
const FRESH_MIN = 2;

/**
 * Épreuves blanches du CEP : douze questions prises dans douze leçons, dans l'ordre du programme, comme la première partie de l'épreuve.
 * D'une épreuve à l'autre, une leçon ne ressort jamais avec la même question.
 */
const BLANCHES: Readonly<Record<string, string>> = { MATH: "de maths", SCIENCES: "de sciences", LANGUE_FRANCAISE: "de français", HISTORY: "d'histoire", GEOGRAPHY: "de géographie", ECM: "d'éducation civique", ANGLAIS: "d'anglais", ICT: "d'informatique", CULTURES_NATIONALES: "de cultures nationales", SVTEEHB: "de SVT", COMPUTER_SCIENCE: "d'informatique", PHILOSOPHY: "de philosophie", LITTERATURE: "de littérature" };
const MOCKS: Readonly<Record<string, string>> = { MATH: "mathematics", SCIENCES: "science", ENGLISH_LANGUAGE: "English", FRENCH: "French", HISTORY: "history", GEOGRAPHY: "geography", CITIZENSHIP: "citizenship", ICT: "ICT", BIOLOGY: "biology", COMPUTER_SCIENCE: "computer science", ECONOMICS: "economics", LITERATURE_ENGLISH: "literature", ACCOUNTING: "accounting", COMMERCE: "commerce", GEOLOGY: "geology", RELIGIOUS_STUDIES: "religious studies", LOGIC: "logic", FOOD_NUTRITION: "food and nutrition", HUMAN_BIOLOGY: "human biology", PHILOSOPHY: "philosophy" };
const BLANCHES_N = 10, BLANCHE_ROUNDS = 12;

const cache = new Map<string, ReturnType<typeof generate>>();
const sample = (n: ScienceName, l: Loc, seed: number, d: Difficulty) => {
  const k = `${n}/${l}/${seed}/${d}`;
  if (!cache.has(k)) cache.set(k, generate(arcadeKey(n, l), seed, d));
  return cache.get(k)!;
};

/** Séries d'une classe qui ont déjà une quête : un élève ne la trouve jamais deux fois, même si deux listes de leçons servent sa série. */
const given = new Map<string, Set<string>>();

function chaptersOf(c: SciClass): ArcadeChapter[] {
  const L: 0 | 1 = c.curriculum === "CM-EN" ? 1 : 0, locale: Loc = L ? "en" : "fr", s = SUBJ[c.subject]!, tr = c.tracks.length ? `-${low(c.tracks.join(""))}` : "";
  const max: Difficulty = MAX2.has(c.level) && !LETTRES.has(c.subject) ? 2 : 3, levels = ([1, 2, 3] as Difficulty[]).filter((d) => d <= max);
  const base = { curriculum: c.curriculum, level: c.level, locale, subject: c.subject, tracks: c.tracks };
  const skillCode = (g: ScienceName) => `${c.level}_${s}${tr}_${g}`.toUpperCase().replace(/-/g, "_"), title = (g: ScienceName) => (L ? SCIENCES[g]!.en : SCIENCES[g]!.fr);
  const uses = (gens: readonly ScienceName[]): ArcadeExercise[] => gens.flatMap((g) => levels.map((difficulty) => ({ generator: arcadeKey(g, locale), difficulty, skill: skillCode(g) })));
  /** Exercices rangés sous la compétence d'une notion, même si leur énoncé vient d'une scène ou d'une quête. */
  const usesAs = (gens: readonly ScienceName[], notion: ScienceName, top: Difficulty = max): ArcadeExercise[] => gens.flatMap((g) => levels.filter((d) => d <= top).map((difficulty) => ({ generator: arcadeKey(g, locale), difficulty, skill: skillCode(notion) })));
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
      explanation: LessonExplanation.parse({ intro: L ? (PRIMAIRE.has(c.level) ? "What to remember, one worked example, then your turn to play." : "What to remember, one worked example, then your turn at the bench.") : "Ce qu'il faut retenir, un exemple résolu, puis à toi de manipuler.", blocks, completion: { correctNeeded: 3 } }),
      workedExample: WorkedExample.parse({ statement: ex.statement ? `${ex.statement} ${ex.question}` : ex.question, steps: ex.solution.slice(0, 15), answer: ex.solution.at(-1)! }),
      exercises: [...uses(l.gens), ...l.gens.flatMap((g) => usesAs(casOf(g), g))],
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

  const turn = new Map<ScienceName, number>();
  const codeOf = (l: SciLesson) => `${ARCADE_PREFIX}${low(c.level)}-${s}${tr}-${ref(l.id)}`;
  const casGame = (l: SciLesson, n: number, scenes: readonly ScienceName[], fill: readonly ScienceName[]): ArcadeGame => {
    const extra = [...new Set(fill)].filter((g) => !scenes.includes(g)), rounds = [...scenes, ...Array.from({ length: Math.max(0, 5 - scenes.length) }, (_, k) => extra[k % extra.length]!)], many = n > 1 ? new Set(rounds.filter((g) => g.startsWith("cas-"))).size : scenes.length, tag = `${L ? (LETTRES.has(c.subject) ? "practice" : "real situations") : LETTRES.has(c.subject) ? "entraînement" : "en situation"}${n > 1 ? ` ${n}` : ""}`;
    return {
      code: `${codeOf(l)}-cas${n > 1 ? `-${n}` : ""}`, name: `${l.title} (${tag})`, scene: s === "chi" ? "forge" : "marche",
      pitch: LETTRES.has(c.subject) ? L ? `${many} different exercises on the whole lesson: ${PRIMAIRE.has(c.level) ? "sort, match, put in order" : "fill in, tap, place, sort"}.` : `${many} exercices différents sur toute la leçon : ${PRIMAIRE.has(c.level) ? "trier, relier, remettre en ordre" : "compléter, toucher, placer, ranger"}.` : L ? `${many} different situations from daily life${PRIMAIRE.has(c.level) ? "" : " and the laboratory"}, to work out with your hands.` : `${many} situations différentes, de la vie de tous les jours${c.level === "CM2" ? "" : " et du laboratoire"}, à résoudre en manipulant.`,
      rules: { version: 1, mechanic: "COMPLETE_FORMULA", lives: 3, passScore: 0.6, winAccuracy: 0.6, rounds: rounds.map((g, k) => round(g, `Situation ${k + 1}`)) },
    };
  };
  /**
   * De vraies situations, toutes différentes, sur les notions de la leçon. `live` : le premier jeu, déjà en ligne, qui ne
   * prend que les scènes du premier envoi et ne change plus. `more` : les jeux suivants, avec les scènes que la leçon ne joue pas encore.
   */
  const casOfLesson = (l: SciLesson): { live: ArcadeGame[]; more: ArcadeGame[] } => {
    const from = turn.get(l.gens[0]!) ?? 0, old = scenesOf(l.gens, from), next = scenesOf(l.gens, from, "suite"), first = old.slice(0, CAS_ROUNDS);
    turn.set(l.gens[0]!, from + 1);
    const live = first.length ? [casGame(l, 1, first, l.gens)] : [], more: ArcadeGame[] = [];
    let left = [...next, ...old.slice(CAS_ROUNDS)];
    for (let n = live.length + 1; n <= 3 && left.length >= (n < 3 ? 1 : FRESH_MIN); n++) { more.push(casGame(l, n, left.slice(0, CAS_ROUNDS), [...first, ...l.gens])); left = left.slice(CAS_ROUNDS); }
    return { live, more };
  };
  /** Contrôle : la leçon et celles d'avant dans le chapitre, mêlées. On n'y suit plus le fil d'une seule leçon. */
  const controleOf = (l: SciLesson, before: readonly SciLesson[], rank: number): ArcadeGame => {
    // Une scène du premier envoi, une de la suite, et ainsi de suite, en commençant par les dernières : ni le même choix ni le même ordre qu'« En situation ».
    const all = (x: SciLesson) => { const o = scenesOf(x.gens).reverse(), n = scenesOf(x.gens, 0, "suite").reverse(); return [...Array.from({ length: Math.max(o.length, n.length) }, (_, i) => [o[i], n[i]]).flat().filter((g) => g !== undefined), ...x.gens]; };
    const own = new Set(all(l)), others = (x: SciLesson) => all(x).filter((g) => !own.has(g)), picked: ScienceName[] = [];
    const take = (list: readonly ScienceName[], n: number, shift = 0) => { let k = 0; for (let i = 0; i < list.length && k < n; i++) { const g = list[(i + shift) % list.length]!; if (!picked.includes(g)) { picked.push(g); k++; } } };
    const near = [...before].reverse().filter((x) => others(x).length).slice(0, 3), share = Math.min(3, near.length * 2);
    take([l.gens[0]!], 1); take(all(l), 5 - share);
    for (let i = 0; i < share; i++) take(others(near[i % near.length]!), 1, rank + i);
    take([...all(l), ...near.flatMap(others)], 6 - picked.length);
    const mixed = picked.map((g, i) => [g, i % 2 ? 6 - i : i] as const).sort((x, y) => x[1] - y[1]).map((x) => x[0]), rounds = Array.from({ length: Math.max(5, mixed.length) }, (_, k) => mixed[k % mixed.length]!);
    return {
      code: `${codeOf(l)}-controle`, name: `${l.title} (${L ? "test" : "contrôle"})`, scene: "loupe",
      pitch: near.length
        ? L ? "This lesson and the ones before it, all mixed: do you still know which method to use?" : "Cette leçon et celles d'avant, toutes mélangées : sais-tu encore quelle méthode choisir ?"
        : L ? "The whole lesson in one go, in no particular order: do you know which method to use?" : "Toute la leçon d'un coup, dans le désordre : sais-tu quelle méthode choisir ?",
      rules: { version: 1, mechanic: "COMPLETE_FORMULA", lives: 3, passScore: 0.6, winAccuracy: 0.6, rounds: rounds.map((g, k) => round(g, `Question ${k + 1}`)) },
    };
  };
  /** Quêtes de la classe, rangées dans le premier chapitre qui enseigne une de leurs notions (dans l'ordre de la quête). */
  const quests = Object.entries(SCI_QUESTS).flatMap(([name, q]) => {
    const top = q.classes[`${c.level}:${c.subject}`], taught = new Set(c.chapters.flatMap((h) => h.lessons.flatMap((l) => l.gens))), home = q.notions.find((n) => taught.has(n as ScienceName)) as ScienceName | undefined;
    if (!top || !home) return [];
    const key = `${c.level}/${c.subject}/${name}`, had = given.get(key) ?? new Set<string>();
    if (c.tracks.length && c.tracks.every((t) => had.has(t))) return [];
    given.set(key, new Set([...had, ...c.tracks]));
    const cap = Math.min(top, max) as Difficulty, steps = q.notions.map((n, i) => ({ step: questStep(name, i + 1), notion: taught.has(n as ScienceName) ? (n as ScienceName) : home }));
    return [{
      home, late: isNewQuest(name), pool: steps.flatMap(({ step, notion }) => usesAs([step], notion, cap)),
      game: {
        code: `${ARCADE_PREFIX}${low(c.level)}-${s}${tr}-quete-${name}`, name: q.title[L], pitch: q.pitch[L], scene: "quete",
        rules: { version: 1, mechanic: "MULTI_STEP_QUEST", lives: 3, thread: true, passScore: 0.6, winAccuracy: 0.6, rounds: steps.map(({ step }, i) => ({ generator: arcadeKey(step, locale), ...(cap < 3 ? { max: cap } : {}), label: `${L ? "Step" : "Étape"} ${i + 1}` })) },
      } satisfies ArcadeGame,
    }];
  }), placed = new Set<string>();

  const owned = new Set<ScienceName>(), slugs = new Set<string>(), start = s === "chi" ? 500 : 300;
  const chapters = c.chapters.flatMap(parts(L)).map((ch, i): ArcadeChapter => {
    const fresh = [...new Set(ch.lessons.flatMap((l) => l.gens))].filter((g) => !owned.has(g));
    fresh.forEach((g) => owned.add(g));
    const here = new Set(ch.lessons.flatMap((l) => l.gens)), mine = quests.filter((q) => here.has(q.home) && !placed.has(q.game.code));
    mine.forEach((q) => placed.add(q.game.code));
    const cas = ch.lessons.map(casOfLesson);
    let slug = `${ARCADE_PREFIX}${s}${tr}-${slugify(ch.title.replace(/^CEP : /, "").replace(/ \(\d+ (?:of|sur) \d+\)$/, ""))}`;
    if (slugs.has(slug)) slug += `-${i + 1}`;
    slugs.add(slug);
    return {
      ...base, kind: "chapter", slug, title: ch.title, order: start + i,
      summary: L ? `${ch.lessons.length} lesson${ch.lessons.length > 1 ? "s" : ""} to work through with your hands.` : `${ch.lessons.length} leçon${ch.lessons.length > 1 ? "s" : ""} à travailler en manipulant.`,
      skills: fresh.map((g, k) => ({ code: skillCode(g), name: title(g), order: k + 1 })), lessons: ch.lessons.map((l, k) => lessonOf(l, k + 1)), pool: mine.flatMap((q) => q.pool),
      // Le premier envoi d'abord (jeux de base, situations, quêtes), dans son ordre ; puis la suite : on ajoute toujours à la fin.
      games: [...ch.lessons.map(gameOf), ...cas.flatMap((x) => x.live), ...mine.filter((q) => !q.late).map((q) => q.game), ...ch.lessons.flatMap((l, k) => [...cas[k]!.more, controleOf(l, ch.lessons.slice(0, k), k)]), ...mine.filter((q) => q.late).map((q) => q.game)],
    };
  });

  const papersOf = L ? MOCKS : BLANCHES, exam = PRIMAIRE.has(c.level) ? "CEP" : LETTRES.has(c.subject) ? EXAMENS[c.level] : undefined;
  if (exam && papersOf[c.subject]) {
    const subject = papersOf[c.subject]!, live = c.chapters.filter((ch) => !ch.late), last = chapters[live.flatMap(parts(L)).length - 1]!, all = live.flatMap((ch) => ch.lessons), pool = new Map<string, ArcadeExercise>(), used = new Map<string, number>();
    // la dernière leçon, « Réussir l'épreuve », quand la matière en a une, est dans le même chapitre : l'épreuve porte sur toutes les autres
    const asked = (!PRIMAIRE.has(c.level) || (L ? !["MATH", "SCIENCES", "ENGLISH_LANGUAGE"].includes(c.subject) : c.subject === "ICT")) ? all : all.slice(0, -1);
    // peu de leçons : toutes reviennent à chaque épreuve, et chacune a huit questions différentes
    const questions = Math.min(...asked.map((l) => l.gens.reduce((n, g) => n + 1 + casOf(g).length, 0))), papers = asked.length <= BLANCHE_ROUNDS ? 8 : Math.min(BLANCHES_N, Math.floor((questions * asked.length) / BLANCHE_ROUNDS));
    const lettresSvt = c.subject === "SVTEEHB" && c.tracks[0]?.startsWith("A"); // la SVT de Première a deux programmes : séries C et D, séries littéraires
    for (let n = 1; n <= papers; n++) {
      const at = [...new Set(Array.from({ length: BLANCHE_ROUNDS }, (_, j) => (Math.floor((j * asked.length) / BLANCHE_ROUNDS) + n - 1) % asked.length))].sort((a, b) => a - b);
      const picks = at.map((i) => {
        const l = asked[i]!, k = used.get(l.id) ?? 0, base = l.gens.map((g) => [g, g] as const), scenes = l.gens.flatMap((g) => casOf(g).map((x) => [x, g] as const)), list = [...base, ...scenes];
        used.set(l.id, k + 1);
        return list[(i + (list.length % 5 ? 5 : 3) * k) % list.length]!; // un pas sans diviseur commun avec la longueur : tout passe avant de revenir
      });
      for (const [g, notion] of picks) for (const e of usesAs([g], notion)) pool.set(`${e.generator}/${e.difficulty}`, e);
      last.games.push({
        code: `${ARCADE_PREFIX}${low(c.level)}-${s}-blanche-${lettresSvt ? "a-" : ""}${n}`, name: L ? `Mock paper ${n}: ${subject}` : `Épreuve blanche ${subject} n° ${n}`, scene: "portes",
        pitch: L ? `${picks.length === 12 ? "Twelve" : picks.length} questions on the whole programme, as on exam day. You have five hearts: read each instruction carefully.` : `${picks.length === 12 ? "Douze" : picks.length} questions sur tout le programme, comme le jour du ${exam}. Tu as cinq cœurs : lis bien chaque consigne.`,
        rules: { version: 1, mechanic: "DOOR_SEQUENCE", lives: 5, passScore: 0.6, winAccuracy: 0.5, rounds: picks.map(([g], k) => round(g, `Question ${k + 1}`)) },
      });
    }
    last.pool.push(...pool.values());
  }

  const boss = bossOf(c), lessons = c.chapters.filter((ch) => !ch.late).flatMap((ch) => ch.lessons), main = [...new Set(lessons.map((l) => l.gens[0]!))], firsts = main.length < 8 ? [...new Set(lessons.flatMap((l) => l.gens))] : main;
  if (!boss || firsts.length < 6) return chapters;
  // Huit notions prises à intervalle régulier dans tout le programme.
  const n = Math.min(8, firsts.length), picked = Array.from({ length: n }, (_, k) => firsts[Math.floor(((k + 0.5) * firsts.length) / n)]!), label = (g: ScienceName, k: number) => `${L ? "Attack" : "Assaut"} ${k}${L ? ": " : " : "}${inline(title(g))}`;
  chapters.push({
    ...base, kind: "boss", slug: `${ARCADE_PREFIX}${s}${tr}-boss`, title: boss, order: PRIMAIRE.has(c.level) ? 995 : start + 190, /* au primaire, après « Le Sage du baobab », déjà en ligne */ skills: [], lessons: [], pool: uses(picked),
    summary: L ? "The final challenge of the subject." : "Le grand défi de la matière.",
    games: [{
      code: `${ARCADE_PREFIX}${low(c.level)}-${s}${tr}-boss`, name: boss, scene: "boss",
      pitch: L ? "The whole programme in one battle. Each right move costs the boss some health; a mistake costs you a heart." : "Tout le programme en un seul combat. Chaque manipulation juste lui retire de la vie ; une erreur te coûte un cœur.",
      rules: {
        version: 1, mechanic: "BOSS_BATTLE", lives: 3, passScore: 0.6, winAccuracy: 0, rounds: picked.slice(0, 5).map((g, k) => round(g, label(g, k + 1))),
        boss: { maxHp: 100, damage: [20, 20, 20, 20, 20], extraRounds: picked.slice(5).map((g, k) => round(g, label(g, k + 6))), maxRounds: 8 },
      },
      boss: { name: boss, rewardXp: 150, ...(PRIMAIRE.has(c.level) ? { share: 0.25 } : {}), phases: L ? [{ label: "Shield up", from: 100 }, { label: "Angry", from: 60 }, { label: "Last breath", from: 25 }] : [{ label: "Bouclier", from: 100 }, { label: "Colère", from: 60 }, { label: "Dernier souffle", from: 25 }] },
    }],
  });
  return chapters;
}

export const SCIENCE_CHAPTERS: readonly ArcadeChapter[] = PROGRAMMES.flatMap(chaptersOf);
