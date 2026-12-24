/**
 * Jeux ajoutés aux chapitres de chaque classe, déduits de son programme :
 * cartes mémo (un jeu par chapitre, puis un grand mélange), étapes à remettre
 * dans l'ordre, calcul mental. Ils vivent dans des chapitres à part, pour ne
 * toucher à aucun chapitre déjà publié. Une compétence hors programme de la
 * classe ne peut pas y entrer : tout part de `classes.ts`.
 */
import type { ChapterSpec, ClassSpec, GameSpec, GenRef } from "./classes";
import { ETAPE_SKILLS, type EtapeSkill } from "./gen-etapes";
import { memoName } from "./gen-memo";
import { type BaseName, baseOf } from "./registry";

const split = (g: GenRef) => { const [name, max] = g.split(":"); return { name: baseOf(name as BaseName), max: max ? (Number(max) as 1 | 2) : 3 }; };
const memoRef = (g: GenRef): GenRef => { const { name, max } = split(g); return memoName(name, max < 3); };
const uniq = <T>(xs: readonly T[]) => [...new Set(xs)];
/** Classes où le niveau 3 du calcul mental (identités, pourcentages) sort du programme. */
const YOUNG = new Set(["CM2", "CLASS_6", "SIXIEME", "FORM_1", "CINQUIEME", "FORM_2"]);
const SENIOR = new Set(["SECONDE", "PREMIERE", "TERMINALE", "LOWER_SIXTH", "UPPER_SIXTH", "PREMIERE_TECH", "TERMINALE_TECH", "BT"]);
const ETAPES = [["La recette dans l'ordre", "The recipe in order"], ["Le fil du tisserand", "The weaver's thread"], ["Les pas de la danse", "Steps of the dance"]] as const;

export type PlusSpec = Omit<ChapterSpec, "tracks" | "subject"> & { subject: string; tracks: readonly string[]; order: number };

export function plusOf(c: ClassSpec): PlusSpec[] {
  const L = c.locale === "en" ? 1 : 0, t = (fr: string, en: string) => (L ? en : fr);
  // Un groupe par matière et par séries : l'élève ne voit que ce qui est à son programme.
  const groups = new Map<string, { subject: string; tracks: readonly string[]; chapters: ChapterSpec[] }>();
  for (const ch of c.chapters) {
    const subject = ch.subject ?? c.subject, tracks = ch.tracks ?? [], k = `${subject}/${tracks.join()}`;
    const g = groups.get(k) ?? { subject, tracks, chapters: [] };
    g.chapters.push(ch); groups.set(k, g);
  }
  const etapesOf = (chapters: readonly ChapterSpec[]) => uniq(chapters.flatMap((ch) => ch.gens.map(split)).filter((g) => (ETAPE_SKILLS as readonly string[]).includes(g.name)).map((g) => `etapes-${g.name as EtapeSkill}${g.max < 3 ? `:${g.max}` : ""}` as GenRef));
  const memos = [...groups.values()].map((g, i): PlusSpec => {
    const first = g.chapters[0]!, main = i === 0;
    const games: GameSpec[] = g.chapters.map((ch) => ["cartes", t(`Mémo : ${ch.title}`, `Memo: ${ch.title}`), uniq(ch.gens.map(memoRef))]);
    // Le grand mélange : une compétence par chapitre, tirée ailleurs que dans le premier jeu du chapitre quand c'est possible.
    if (main && g.chapters.length > 2) games.push(["cartes", t("Le grand mélange", "The big shuffle"), uniq(g.chapters.map((ch) => memoRef(ch.gens.at(-1)!))).slice(0, 5)]);
    const own = main ? [] : etapesOf(g.chapters);
    if (own.length) games.push(["danse", t(`Étapes : ${first.title}`, `Steps: ${first.title}`), own]);
    return {
      slug: main ? "memo" : `memo-${first.slug}`, order: 800 + i, gens: [], subject: g.subject, tracks: g.tracks, games,
      title: main ? t("Cartes mémo", "Memo cards") : g.chapters.length === 1 ? t(`Cartes mémo : ${first.title}`, `Memo cards: ${first.title}`) : t(`Cartes mémo, séries ${g.tracks.join(", ")}`, `Memo cards, series ${g.tracks.join(", ")}`),
      summary: t("Retrouver de tête, avant de regarder, ce qu'il faut savoir par cœur.", "Find in your head, before you look, what you need to know by heart."),
    };
  });

  const main = [...groups.values()][0]!;
  const skills = etapesOf(main.chapters);
  const n = Math.min(3, Math.ceil(skills.length / 2)), etapes: GameSpec[] = [];
  for (let i = 0; i < n; i++) etapes.push(["danse", ETAPES[i]![L], skills.filter((_, k) => k % n === i)]);
  const quick: GenRef = YOUNG.has(c.level) ? "calcul-mental:2" : "calcul-mental";
  const mental: GameSpec[] = SENIOR.has(c.level)
    ? [["griot", t("L'échauffement du griot", "The griot's warm-up"), [quick, "estimation"]]]
    : [["griot", t("Le calcul du griot", "The griot's quick maths"), [quick]], ["griot", t("À vue d'œil", "At a glance"), ["estimation"]]];
  return [...memos, {
    slug: "defis", order: 850, gens: [], subject: main.subject, tracks: main.tracks, games: [...etapes, ...mental],
    title: t("Méthode et calcul malin", "Method and clever maths"), summary: t("Remettre une solution dans l'ordre, calculer de tête, estimer un résultat.", "Put a solution in order, work in your head, estimate a result."),
  }];
}
