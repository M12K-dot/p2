/** Passe des définitions de classes (classes.ts) aux chapitres, exercices et jeux enregistrés en base. */
import { type Block, LessonExplanation, WorkedExample } from "../content";
import type { GameRules } from "../games";
import { generate, type Difficulty } from "../generators";
import { CLASSES, type ClassSpec, type GameSpec, type GenRef, type Scene } from "./classes";
import type { Loc } from "./core";
import { type ArcadeKey, type MathName, type BaseName, arcadeKey, baseOf } from "./registry";
import { MEMO_KINDS, cardText, memoOf, tipText } from "./memos";
import { SKILL_NAMES } from "./skills";
import { ARCADE_PREFIX } from "./prefix";
import { type PlusSpec, plusOf } from "./plus";
import { type QuestName, questSteps } from "./gen-quetes";
import { MORE_GAMES, QUEST_TITLES } from "./quests-by-class";
import { SITU_GAMES, SITU_TITLES } from "./situ-by-class";
import type { SituName } from "./gen-situ";

const refOf = (g: GenRef): { name: MathName; max: Difficulty } => { const [name, m] = g.split(":"); return { name: name as MathName, max: (m ? Number(m) : 3) as Difficulty }; };
const low = (s: string) => s.toLowerCase().replace(/_/g, "-");
/** Nom de la compétence travaillée, dans la langue de la classe. */
const skillName = (n: MathName, L: 0 | 1) => SKILL_NAMES[baseOf(n)][L];
/** Nom de compétence dans une phrase : seule l'initiale baisse, jamais un nom propre ni un sigle (Pythagore, PGCD). */
const PROPER = /^(Pythagor|Thal|Venn|Argand|Newton|Euler|\p{Lu}{2})/u;
const inline = (s: string) => (PROPER.test(s) ? s : s[0]!.toLowerCase() + s.slice(1));
export const arcadeSkillCode = (level: string, name: MathName) => `${level}_${baseOf(name)}`.toUpperCase().replace(/-/g, "_");

const ROUND: Record<Scene | "boss", readonly [fr: string, en: string]> = {
  portes: ["Porte", "Door"], loupe: ["Indice", "Clue"], paires: ["Plateau", "Board"], forge: ["Pièce", "Piece"], marche: ["Étal", "Stall"],
  pirogue: ["Étape", "Stage"], mont: ["Camp", "Camp"], tambours: ["Battement", "Beat"], cartes: ["Tour", "Turn"], danse: ["Pas", "Step"], griot: ["Corde", "String"], atelier: ["Tracé", "Build"], quete: ["Étape", "Step"], boss: ["Assaut", "Attack"],
};
const GOAL: Record<Scene, readonly [fr: string, en: string]> = {
  portes: ["Une bonne réponse ouvre la porte suivante.", "Each right answer opens the next door."], loupe: ["Observe, élimine, et trouve la bonne réponse.", "Look closely, rule things out, find the answer."],
  paires: ["Relie les cartes qui vont ensemble.", "Match the cards that belong together."], forge: ["Forge chaque pièce avec un calcul juste.", "Shape each piece with a correct calculation."],
  marche: ["Fais le bon choix à chaque étal.", "Make the right choice at every stall."], pirogue: ["Chaque bonne réponse fait avancer la pirogue.", "Each right answer moves the canoe forward."],
  mont: ["Monte d'un camp à chaque bonne réponse.", "Climb one camp with each right answer."], tambours: ["Garde le rythme : une bonne réponse, un battement.", "Keep the beat: one right answer, one beat."],
  cartes: ["Retrouve la réponse de tête, puis retourne la carte.", "Find the answer in your head, then turn the card over."], danse: ["Remets les étapes d'une solution dans l'ordre.", "Put the steps of a solution in order."],
  griot: ["Calcule de tête : la correction te montre l'astuce.", "Work it out in your head: the correction shows you the trick."],
  atelier: ["Construis la réponse de tes mains : glisse les points, tourne la droite, pose les crochets.", "Build the answer with your hands: drag the points, turn the line, set the ends."],
  quete: ["Une seule histoire en cinq étapes : chaque réponse sert à la suivante.", "One story in five steps: each answer leads to the next."],
};
/** Dans la loupe, une copie à corriger et une affirmation à juger ne demandent pas la même chose qu'un calcul à vérifier. */
const COPY_GOAL = ["Relis la copie ligne par ligne et touche la première erreur, s'il y en a une.", "Read the work line by line and tap the first mistake, if there is one."] as const;
const CLAIM_GOAL = ["Vrai pour tous les nombres, ou pas ? Un seul contre-exemple suffit pour gagner.", "True for every number, or not? One counter-example is enough to win."] as const;
/** À l'atelier, chaque sorte de graphique a son geste. */
const BUILD_GOAL: readonly (readonly [prefix: string, goal: readonly [fr: string, en: string]])[] = [
  ["copie-", COPY_GOAL], ["proces-", CLAIM_GOAL],
  ["figure-", ["Place les points au bon endroit. Parfois, plusieurs figures sont justes.", "Put the points in the right place. Sometimes more than one figure is right."]],
  ["repere-", ["Fais glisser le repère le long de la courbe et lis ses coordonnées.", "Slide the marker along the curve and read its coordinates."]],
  ["tableau-", ["Remplis le tableau, colonne par colonne.", "Fill in the table, column by column."]],
  ["region-", ["Le plan est découpé en morceaux : touche le bon.", "The plane is cut into pieces: tap the right one."]],
  ["aire-", ["Déplace la borne et regarde l'aire changer.", "Move the end point and watch the area change."]],
  ["arbre-", ["Pose chaque probabilité sur sa branche.", "Put each probability on its branch."]],
];
const MIXED_GOAL = ["À chaque manche son graphique : place, glisse, touche ou remplis.", "A new graph each round: place, slide, tap or fill in."] as const;
const goalOf = (scene: Scene, gens: readonly GenRef[]): readonly [fr: string, en: string] => {
  if (scene !== "atelier" && scene !== "loupe") return GOAL[scene];
  const kinds = new Set(gens.map((g) => BUILD_GOAL.find(([p]) => g.startsWith(p))?.[0])), only = [...kinds][0];
  if (scene === "loupe") return kinds.has("copie-") ? COPY_GOAL : kinds.has("proces-") ? CLAIM_GOAL : GOAL.loupe;
  return !only || kinds.has(undefined) ? GOAL.atelier : kinds.size > 1 ? MIXED_GOAL : BUILD_GOAL.find(([p]) => p === only)![1];
};
const MECHANIC: Record<Scene, GameRules["mechanic"]> = {
  portes: "DOOR_SEQUENCE", loupe: "FIX_THE_ERROR", paires: "MATCH_PAIRS", forge: "COMPLETE_FORMULA", marche: "MULTI_STEP_QUEST", pirogue: "MULTI_STEP_QUEST", mont: "DOOR_SEQUENCE", tambours: "MULTI_STEP_QUEST", cartes: "MATCH_PAIRS", danse: "MULTI_STEP_QUEST", griot: "DOOR_SEQUENCE", atelier: "COMPLETE_FORMULA", quete: "MULTI_STEP_QUEST",
};
/** Tous les jeux d'un chapitre : ceux de classes.ts d'abord, puis les ajouts, toujours à la suite (le code d'un jeu vient de sa place). */
const allGames = (c: ClassSpec, slug: string, games: readonly GameSpec[]): readonly GameSpec[] => [...games, ...(MORE_GAMES[`${c.level}/${slug}`] ?? []).map((g): GameSpec => {
  if (typeof g !== "string") return g;
  const [name, cap] = g.split(":") as [QuestName, string?];
  return ["quete", QUEST_TITLES[name][c.locale === "en" ? 1 : 0], questSteps(name).map((s) => (cap ? `${s}:${cap}` : s) as GenRef)];
}), ...(SITU_GAMES[`${c.level}/${slug}`] ?? []).map((g): GameSpec => ["marche", SITU_TITLES[g.split(":")[0] as SituName][c.locale === "en" ? 1 : 0], [g as GenRef]])];

export type ArcadeExercise = { generator: ArcadeKey; difficulty: Difficulty; skill: string };
export type ArcadeLesson = { slug: string; title: string; order: number; skill: string; explanation: LessonExplanation; workedExample: WorkedExample; exercises: ArcadeExercise[] };
export type ArcadeGame = {
  code: string; name: string; pitch: string; scene: Scene | "boss"; rules: GameRules;
  boss?: { name: string; rewardXp: number; /** Part des jeux de la matière à gagner avant de l'affronter ; la moitié si rien n'est dit. */ share?: number; phases: { label: string; from: number }[] };
};
export type ArcadeChapter = {
  curriculum: string; level: string; subject: string; tracks: readonly string[]; locale: Loc;
  slug: string; title: string; summary: string; order: number; kind: "chapter" | "extra" | "boss";
  skills: { code: string; name: string; order: number }[]; lessons: ArcadeLesson[]; pool: ArcadeExercise[]; games: ArcadeGame[];
};

/**
 * Ce que la fiche apprend en plus de la règle : deux façons de retenir (mémos),
 * l'essentiel en tableau (cartes mémo) et le piège le plus fréquent, tiré des
 * erreurs que le correcteur reconnaît. Tout vient de contenus déjà relus.
 */
function teach(name: MathName, l: Loc, max: Difficulty, order: number) {
  const L = l === "en" ? 1 : 0, out: Block[] = [];
  let memo: ReturnType<typeof memoOf> | null = null;
  try { memo = memoOf(baseOf(name) as BaseName, max < 3); } catch { memo = null; }
  for (const tip of memo?.tips.slice(0, 2) ?? []) out.push({ kind: "rule", title: MEMO_KINDS[tip[0] as keyof typeof MEMO_KINDS][L], text: tipText(tip, l) });
  const rows = (memo?.cards ?? []).map((c) => cardText(c, l)).filter(([a, b]) => a.length <= 150 && b.length <= 150).slice(0, 5).map(([a, b]) => [a, b]);
  if (rows.length >= 2) out.push({ kind: "table", head: L ? ["To remember", "Answer"] : ["À retenir", "Réponse"], rows });
  const why = new Set<string>();
  for (let s = 0; s < 8 && why.size < 1; s++) { const sp = generate(arcadeKey(name, l), 301 + 17 * s + order, (1 + (s % Math.min(3, max))) as Difficulty).spec as { pitfalls?: { why: string }[] }; for (const p of sp.pitfalls ?? []) if (p.why.length > 12) why.add(p.why); }
  for (const w of [...why].slice(0, 1)) out.push({ kind: "warning", text: w });
  return out;
}

/** Fiche méthode : la règle, puis un exemple résolu. Tout vient du générateur, donc reste juste s'il évolue. */
function lesson(c: ClassSpec, name: MathName, max: Difficulty, order: number): ArcadeLesson {
  const key = arcadeKey(name, c.locale), en = c.locale === "en";
  const ex = generate(key, 7 + order, Math.min(2, max) as Difficulty), other = generate(key, 101 + order, 1);
  const rules = [...new Set([...ex.hints, ...other.hints])];
  const ask = (s: string, q: string) => (s ? `${s} ${q}` : q);
  const skill = arcadeSkillCode(c.level, name), levels = ([1, 2, 3] as Difficulty[]).filter((d) => d <= max);
  return {
    slug: `methode-${name}`, title: skillName(name, en ? 1 : 0), order, skill,
    explanation: LessonExplanation.parse({
      intro: en ? "The rule to remember, one worked example, then your turn." : "La règle à retenir, un exemple résolu, puis à toi de jouer.",
      blocks: [...rules.map((text) => ({ kind: "text" as const, text })), ...teach(name, c.locale, max, order)], completion: { correctNeeded: 3 },
    }),
    workedExample: WorkedExample.parse({ statement: ask(ex.statement, ex.question), steps: ex.solution, answer: ex.solution.at(-1)! }),
    exercises: levels.map((difficulty) => ({ generator: key, difficulty, skill })),
  };
}

function chaptersOf(c: ClassSpec): ArcadeChapter[] {
  const L: 0 | 1 = c.locale === "en" ? 1 : 0, base = { curriculum: c.curriculum, level: c.level, locale: c.locale };
  const owner = new Map<MathName, true>(); // une compétence appartient au premier chapitre qui la travaille
  const round = (g: GenRef, label: string) => { const { name, max } = refOf(g); return { generator: arcadeKey(name, c.locale), ...(max < 3 ? { max } : {}), label }; };
  const names = (gens: readonly GenRef[]) => [...new Set(gens.map((g) => inline(skillName(refOf(g).name, L))))].join(", ");
  const pool = (gens: readonly GenRef[]): ArcadeExercise[] => gens.flatMap((g) => { const { name, max } = refOf(g); return ([1, 2, 3] as Difficulty[]).filter((d) => d <= max).map((difficulty) => ({ generator: arcadeKey(name, c.locale), difficulty, skill: arcadeSkillCode(c.level, name) })); });

  const gamesOf = (slug: string, games: readonly GameSpec[]) => games.map(([scene, name, gens], k): ArcadeGame => ({
    // Un jeu de situations porte le nom de sa situation : son code ne dépend pas de sa place, même si d'autres jeux s'ajoutent avant lui.
    code: `${ARCADE_PREFIX}${low(c.level)}-${slug}-${gens.length === 1 && /^situ-/.test(gens[0]!) ? gens[0]!.split(":")[0] : k + 1}`, name, scene,
    pitch: `${goalOf(scene, gens)[L]} ${L ? "You practise" : "Tu travailles"} : ${names(gens)}.`.replace(" : ", L ? ": " : " : "),
    rules: {
      version: 1, mechanic: MECHANIC[scene], lives: 3, ...(scene === "quete" ? { thread: true as const } : {}), passScore: 0.6, winAccuracy: 0.6,
      rounds: Array.from({ length: 5 }, (_, n) => round(gens[n % gens.length]!, `${ROUND[scene][L]} ${n + 1}`)),
    },
  }));

  const chapters = c.chapters.map((ch, i): ArcadeChapter => {
    const mine = ch.gens.filter((g) => !owner.has(refOf(g).name));
    mine.forEach((g) => owner.set(refOf(g).name, true));
    const games = allGames(c, ch.slug, ch.games), used = [...new Set([...ch.gens, ...games.flatMap((g) => g[2])])];
    return {
      ...base, subject: ch.subject ?? c.subject, tracks: ch.tracks ?? [], kind: "chapter",
      slug: `${ARCADE_PREFIX}${ch.slug}`, title: ch.title, summary: ch.summary, order: 100 + i,
      skills: mine.map((g, k) => ({ code: arcadeSkillCode(c.level, refOf(g).name), name: skillName(refOf(g).name, L), order: k + 1 })),
      lessons: mine.map((g, k) => lesson(c, refOf(g).name, refOf(g).max, k + 1)),
      pool: pool(used),
      games: gamesOf(ch.slug, games),
    };
  });

  const bosses = c.bosses.map((b, i): ArcadeChapter => {
    const main = b.gens.slice(0, 5), extra = b.gens.slice(5), label = (g: GenRef, n: number) => `${ROUND.boss[L]} ${n} : ${inline(skillName(refOf(g).name, L))}`.replace(" : ", L ? ": " : " : ");
    return {
      ...base, subject: c.subject, tracks: b.tracks ?? [], kind: "boss", slug: `${ARCADE_PREFIX}${b.slug}`, title: b.name, order: 900 + i,
      summary: L ? `The final challenge of ${c.name}.` : `Le grand défi de la classe : ${c.name}.`, skills: [], lessons: [], pool: pool(b.gens),
      games: [{
        code: `${ARCADE_PREFIX}${low(c.level)}-${b.slug}`, name: b.name, scene: "boss",
        pitch: L ? "The whole class programme in one battle. Each right answer costs the boss some health; a mistake costs you a heart." : "Tout le programme en un seul combat. Chaque bonne réponse lui retire de la vie ; une erreur te coûte un cœur.",
        rules: {
          version: 1, mechanic: "BOSS_BATTLE", lives: 3, passScore: 0.6, winAccuracy: 0,
          rounds: main.map((g, n) => round(g, label(g, n + 1))),
          boss: { maxHp: 100, damage: [20, 20, 20, 20, 20], extraRounds: extra.map((g, n) => round(g, label(g, n + 6))), maxRounds: 8 },
        },
        boss: { name: b.name, rewardXp: 150, phases: L ? [{ label: "Shield up", from: 100 }, { label: "Angry", from: 60 }, { label: "Last breath", from: 25 }] : [{ label: "Bouclier", from: 100 }, { label: "Colère", from: 60 }, { label: "Dernier souffle", from: 25 }] },
      }],
    };
  });
  // Mémo, étapes et calcul mental : seules les compétences encore sans chapitre y naissent, tout le reste appartient déjà au programme.
  const extras = plusOf(c).map((p: PlusSpec): ArcadeChapter => {
    const used = [...new Set(p.games.flatMap((g) => g[2]))], fresh = [...new Set(used.map((g) => baseOf(refOf(g).name)))].filter((n) => !owner.has(n));
    fresh.forEach((n) => owner.set(n, true));
    return {
      ...base, subject: p.subject, tracks: p.tracks, kind: "extra", slug: `${ARCADE_PREFIX}${p.slug}`, title: p.title, summary: p.summary, order: p.order,
      skills: fresh.map((n, k) => ({ code: arcadeSkillCode(c.level, n), name: skillName(n, L), order: k + 1 })), lessons: [], pool: pool(used), games: gamesOf(p.slug, p.games),
    };
  });
  return [...chapters, ...extras, ...bosses];
}

export const ARCADE_CHAPTERS: readonly ArcadeChapter[] = CLASSES.flatMap(chaptersOf);
