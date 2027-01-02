/**
 * Jeux ajoutés aux chapitres de chaque classe, déduits de son programme :
 * cartes mémo (un jeu par chapitre, puis un grand mélange), étapes à remettre
 * dans l'ordre, calcul mental. Ils vivent dans des chapitres à part, pour ne
 * toucher à aucun chapitre déjà publié. Une compétence hors programme de la
 * classe ne peut pas y entrer : tout part de `classes.ts`.
 */
import type { ChapterSpec, ClassSpec, GameSpec, GenRef } from "./classes";
import { ETAPE_SKILLS, type EtapeSkill } from "./gen-etapes";
import { ETAPE_SKILLS_PLUS } from "./gen-etapes-plus";
import { MALIN_BASE, type MalinName } from "./gen-malin";
import { memoName } from "./gen-memo";
import { FROZEN_PLUS } from "./plus-frozen";
import { type BaseName, baseOf } from "./registry";

const split = (g: GenRef) => { const [name, max] = g.split(":"); return { name: baseOf(name as BaseName), max: max ? (Number(max) as 1 | 2) : 3 }; };
const memoRef = (g: GenRef): GenRef => { const { name, max } = split(g); return memoName(name, max < 3); };
const uniq = <T>(xs: readonly T[]) => [...new Set(xs)];
/** Classes où le niveau 3 du calcul mental (identités, pourcentages) sort du programme. */
const YOUNG = new Set(["CM2", "CLASS_6", "SIXIEME", "FORM_1", "CINQUIEME", "FORM_2"]);
const SENIOR = new Set(["SECONDE", "PREMIERE", "TERMINALE", "LOWER_SIXTH", "UPPER_SIXTH", "PREMIERE_TECH", "TERMINALE_TECH", "BT"]);
const ETAPES = [["La recette dans l'ordre", "The recipe in order"], ["Le fil du tisserand", "The weaver's thread"], ["Les pas de la danse", "Steps of the dance"]] as const;
/** Méthodes ajoutées : un jeu pour deux méthodes, à la suite des jeux déjà publiés. */
const ETAPES_PLUS = [["Le chemin du marché", "The road to market"], ["Les marches du palais", "The palace steps"], ["La corde du puits", "The well rope"], ["Le tressage", "The braid"], ["La chaîne des pirogues", "The canoe chain"], ["Le sentier du village", "The village path"], ["L'échelle du grenier", "The loft ladder"]] as const;
/** Une astuce de calcul par leçon : le nom du jeu dit de quoi elle parle. */
const MALIN_TITLES: Record<MalinName, readonly [fr: string, en: string]> = {
  "malin-fractions": ["Fractions malines", "Clever fractions"], "malin-pourcentages": ["Pourcentages de tête", "Percentages in your head"], "malin-evolutions": ["Hausses et baisses de tête", "Rises and falls in your head"],
  "malin-puissances": ["Puissances express", "Quick powers"], "malin-identites": ["Les identités qui calculent", "Squares made easy"], "malin-racines": ["Racines de tête", "Roots in your head"],
  "malin-relatifs": ["Les signes sans piège", "Signs without traps"], "malin-equations": ["Équations éclair", "Lightning equations"], "malin-pythagore": ["Les trios de Pythagore", "Pythagorean trios"],
  "malin-trigo": ["Le cercle de tête", "The circle in your head"], "malin-derivees": ["Dérivées éclair", "Lightning derivatives"], "malin-primitives": ["Aires de tête", "Areas in your head"],
  "malin-ln": ["ln et exp de tête", "ln and exp in your head"], "malin-complexes": ["Les tours de i", "The turns of i"], "malin-suites": ["Les sommes de Gauss", "Gauss's sums"],
  "malin-denombrement": ["Compter vite", "Count fast"], "malin-conversions": ["Conversions express", "Quick conversions"], "malin-proportion": ["La règle de trois de tête", "The rule of three in your head"],
  "malin-stats": ["Moyennes malines", "Clever averages"], "malin-probas": ["Probabilités de tête", "Probabilities in your head"], "malin-divisibilite": ["Les restes sans division", "Remainders without dividing"],
  "malin-notation": ["Puissances de dix", "Powers of ten"], "malin-logarithmes": ["Logarithmes de tête", "Logarithms in your head"], "malin-congruences": ["Le dernier chiffre", "The last digit"],
  "malin-interets": ["Intérêts de tête", "Interest in your head"],
};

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
  // Méthodes : une partie par leçon (deux méthodes au plus), pour ne pas mêler les leçons.
  const lessonOf = (g: GenRef) => main.chapters.findIndex((ch) => ch.gens.some((x) => split(x).name === split(g).name.replace(/^etapes-/, "")));
  const byCh = new Map<number, GenRef[]>(); for (const g of skills) byCh.set(lessonOf(g), [...(byCh.get(lessonOf(g)) ?? []), g]);
  const packs = [...byCh.values()].flatMap((g) => Array.from({ length: Math.ceil(g.length / 2) }, (_, i) => g.slice(2 * i, 2 * i + 2)));
  const etapes: GameSpec[] = packs.map((pk, i) => ["danse", i < ETAPES.length ? ETAPES[i]![L] : `${ETAPES[i % ETAPES.length]![L]} ${Math.floor(i / ETAPES.length) + 1}`, pk]);
  const quick: GenRef = YOUNG.has(c.level) ? "calcul-mental:2" : "calcul-mental";
  const mental: GameSpec[] = SENIOR.has(c.level)
    ? [["griot", t("L'échauffement du griot", "The griot's warm-up"), [quick, "estimation"]]]
    : [["griot", t("Le calcul du griot", "The griot's quick maths"), [quick]], ["griot", t("À vue d'œil", "At a glance"), ["estimation"]]];
  // Ajouts : les jeux déjà publiés gardent leur place (et leur code), les nouveaux viennent après.
  const used = new Set<string>(); let named = 0; // une méthode ou une astuce n'apparaît qu'une fois par classe
  const more = (chapters: readonly ChapterSpec[]): GameSpec[] => {
    const caps = new Map<string, 1 | 2 | 3>();
    for (const ch of chapters) for (const g of ch.gens) { const { name, max } = split(g); caps.set(name, Math.max(caps.get(name) ?? 1, max) as 1 | 2 | 3); }
    const ref = (n: string, base: string): GenRef => { const m = caps.get(base)!; return (m < 3 ? `${n}:${m}` : n) as GenRef; };
    // une partie ne mêle que des compétences d'une même leçon (chapitre de la classe)
    const ownerOf = (base: string) => chapters.findIndex((ch) => ch.gens.some((g) => split(g).name === base));
    const byLesson = <T,>(xs: readonly [T, string][]) => { const m = new Map<number, T[]>(); for (const [x, base] of xs) { const k = ownerOf(base); m.set(k, [...(m.get(k) ?? []), x]); } return [...m.values()].flatMap((g) => Array.from({ length: Math.ceil(g.length / 2) }, (_, i) => g.slice(2 * i, 2 * i + 2))); };
    const steps = ETAPE_SKILLS_PLUS.filter((k) => caps.has(k) && !used.has(k)).map((k): [GenRef, string] => { used.add(k); return [ref(`etapes-${k}`, k), k]; });
    const out: GameSpec[] = [];
    for (const pair of byLesson(steps)) { const nm = ETAPES_PLUS[named % ETAPES_PLUS.length]![L]; out.push(["danse", named >= ETAPES_PLUS.length ? `${nm} ${Math.floor(named / ETAPES_PLUS.length) + 1}` : nm, pair]); named++; }
    // Deux familles d'astuces par jeu : une partie mêle deux leçons voisines.
    const mine = (Object.entries(MALIN_BASE) as [MalinName, string][]).filter(([m, base]) => caps.has(base) && !used.has(m));
    mine.forEach(([m]) => used.add(m));
    for (const [a, b] of byLesson(mine.map((m): [[MalinName, string], string] => [m, m[1]]))) {
      if (!a) continue;
      out.push(["griot", b ? `${MALIN_TITLES[a[0]][L]}, ${MALIN_TITLES[b[0]][L].replace(/^./, (x) => x.toLowerCase())}` : MALIN_TITLES[a[0]][L], b ? [ref(a[0], a[1]), ref(b[0], b[1])] : [ref(a[0], a[1])]]);
    }
    return out;
  };
  const extra = [...groups.values()].slice(1).flatMap((g, i): PlusSpec[] => {
    const games = more(g.chapters); if (!games.length) return [];
    const first = g.chapters[0]!;
    return [{ slug: `defis-${first.slug}`, order: 851 + i, gens: [], subject: g.subject, tracks: g.tracks, games, title: g.chapters.length === 1 ? t(`Méthode et calcul malin : ${first.title}`, `Method and clever maths: ${first.title}`) : t(`Méthode et calcul malin, séries ${g.tracks.join(", ")}`, `Method and clever maths, series ${g.tracks.join(", ")}`), summary: t("Remettre une méthode dans l'ordre, calculer de tête avec une astuce.", "Put a method in order, work it out in your head with a trick.") }];
  });
  const all: PlusSpec[] = [...memos, {
    slug: "defis", order: 850, gens: [], subject: main.subject, tracks: main.tracks, games: [...etapes, ...mental, ...more(main.chapters)],
    title: t("Méthode et calcul malin", "Method and clever maths"), summary: t("Remettre une solution dans l'ordre, calculer de tête, estimer un résultat.", "Put a solution in order, work in your head, estimate a result."),
  }, ...extra];
  return all.map((p) => keepPublished(c.level, p, t(" (suite)", " (continued)")));
}

/**
 * Un jeu déjà publié garde sa place, son nom et ses manches : les ajouts d'un
 * programme ne décalent ni ne changent aucun jeu joué par les élèves. Ce qui
 * est nouveau vient après : un jeu neuf, ou la « suite » d'un jeu publié avec
 * les seules compétences qu'il n'avait pas.
 */
function keepPublished(level: string, p: PlusSpec, suite: string): PlusSpec {
  const old = FROZEN_PLUS[`${level}/${p.slug}`];
  if (!old) return p;
  const byName = new Map(old.games.map((g) => [g[1], g]));
  const seen = new Set(old.games.flatMap((g) => g[2]));
  const added: GameSpec[] = [];
  for (const g of p.games) {
    const was = byName.get(g[1]);
    const fresh = g[2].filter((x) => !seen.has(x));
    if (was && !fresh.length) continue;
    if (!was && !fresh.length) continue;
    fresh.forEach((x) => seen.add(x));
    // une suite reprend aussi des compétences du jeu d'origine : une partie ne repose pas cinq fois la même manche
    // une suite reprend des compétences de son propre jeu, jamais d'une autre leçon
    const mix = was ? [...new Set([...fresh, ...g[2]])].slice(0, Math.max(fresh.length, 5)) : [...g[2]];
    const taken = new Set([...old.games, ...added].map((x) => x[1]));
    let name = was ? `${g[1]}${suite}` : g[1];
    for (let k = 2; taken.has(name); k++) name = `${g[1]}${suite} ${k}`;
    added.push([g[0], name, mix]);
  }
  return { ...p, order: old.order, games: [...old.games, ...added] };
}
