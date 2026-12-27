import type { ReactNode } from "react";
import type { Look } from "@p2/pedagogy";
import { cn } from "@/lib/cn";

/**
 * Visages des combattants : personnages originaux, dessinés à plat, trait d'encre épais.
 * Grille de 100 × 100, buste de face légèrement tourné. Chaque coiffure, regard, marque et
 * tenue est une pièce ; la graine du combattant choisit l'assemblage.
 */
const INK = "#15181d";
const SKIN = [["#8a5230", "#6d3d20"], ["#6b3e26", "#512c18"], ["#a9683f", "#874d2a"], ["#4f2d1e", "#3a1f13"]] as const;
const HAIR = [["#1d2230", "#39425c"], ["#f3f5f0", "#c3cbd6"], ["#d3333d", "#f07a72"], ["#f6d055", "#fdeaa3"], ["#2f58bb", "#7fa5ee"], ["#1f8248", "#6cc48d"]] as const;
const CLOTH = [["#2f58bb", "#f6d55c"], ["#b72731", "#f3f5f0"], ["#2c3a36", "#8fc7ee"], ["#f3f5f0", "#d3333d"], ["#196c3b", "#f6d55c"]] as const;
/** Éclat de l'aura selon le palier : rien, craie, jaune, bleu électrique. */
export const AURA = ["transparent", "#f3f5f0", "#f6d55c", "#8fc7ee"] as const;

const P = ({ d, f, s = 2.6, o }: { d: string; f?: string; s?: number; o?: number }) => <path d={d} fill={f ?? "none"} stroke={INK} strokeWidth={s} strokeLinejoin="round" strokeLinecap="round" opacity={o} />;
const Flat = ({ d, f, o }: { d: string; f: string; o?: number }) => <path d={d} fill={f} opacity={o} />;

/** [derrière la tête, devant le front] : a couleur, b reflet. */
const HAIRS: ((a: string, b: string) => [ReactNode, ReactNode])[] = [
  // flammes couchées par le vent
  (a, b) => [<P key="b" f={a} d="M27 52 12 47 21 40 8 30 23 28 15 13 32 18 36 4 47 14 60 2 63 15 79 8 76 22 92 22 82 33 94 42 79 46 74 56Z" />,
    <g key="f"><P f={a} d="M28 47C27 33 36 24 51 24S74 33 73 47L66 37 61 45 54 34 47 45 42 35 35 44Z" /><Flat f={b} d="M36 15 41 25 34 22ZM60 9 60 21 54 16ZM77 15 70 25 68 19Z" /></g>],
  // longues tresses à perles
  (a, b) => [<g key="b"><P f={a} d="M27 34C16 44 21 64 15 82L24 85C31 68 28 52 33 42ZM73 34C84 44 79 64 85 82L76 85C69 68 72 52 67 42Z" /><P f={a} d="M25 46C22 24 33 13 50 13S78 24 75 46Z" />{[[17.5, 70], [16, 78], [82.500, 70], [84, 78]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.2" fill={b} stroke={INK} strokeWidth="1.8" />)}</g>,
    <g key="f"><P f={a} d="M27 43C28 27 37 18 50 18S72 27 73 43C66 33 60 30 50 30S34 33 27 43Z" /><P s={1.8} d="M50 18V30M41 20 38 32M59 20 62 32M33 26 31 36M67 26 69 36" /></g>],
  // afro rond et bandeau
  (a, b) => [<P key="b" f={a} d="M50 5C61 1 71 8 73 14 84 15 90 26 86 35 93 45 87 57 77 58H23C13 57 7 45 14 35 10 26 16 15 27 14 29 8 39 1 50 5Z" />,
    <g key="f"><P f={a} d="M28 42C29 30 38 26 50 26S71 30 72 42C66 37 34 37 28 42Z" /><P f={b} d="M27 43C35 36 65 36 73 43L73 36C64 29 36 29 27 36Z" /></g>],
  // crête
  (a, b) => [<P key="b" f={a} d="M40 26 33 9 45 14 49 0 56 12 68 4 63 19 74 18 62 32Z" />,
    <g key="f"><Flat f={a} o={0.55} d="M28 42C28 28 37 23 50 23S72 28 72 42L69 38C66 31 60 28 50 28S34 31 31 38Z" /><P f={a} d="M42 30 40 18 47 21 50 9 55 20 63 15 59 30 52 37Z" /><Flat f={b} d="M50 13 52 25 48 25Z" /></g>],
  // cheveux longs attachés haut, mèche sur l'œil
  (a, b) => [<g key="b"><P f={a} d="M62 14C78 4 96 16 92 40 90 56 94 66 84 80 84 62 76 52 74 36Z" /><P f={a} d="M26 48C22 24 34 12 52 12S78 26 74 48Z" /></g>,
    <g key="f"><P f={a} d="M27 46C26 28 36 18 51 18S74 28 73 44C68 36 64 31 58 28 57 40 46 47 36 52 39 44 40 39 38 34 33 37 29 41 27 46Z" /><P f={b} s={2} d="M60 13 70 9 73 19 63 21Z" /></g>],
  // casque de pointes tombantes
  (a, b) => [<P key="b" f={a} d="M24 40C20 18 34 7 51 8S81 20 76 42L83 66 73 60 70 70 66 56H33L29 71 26 59 16 65Z" />,
    <g key="f"><P f={a} d="M26 45C25 26 36 16 51 16S76 26 74 45L68 34 66 47 58 34 53 48 47 34 39 47 36 35Z" /><Flat f={b} d="M36 22C42 17 48 16 54 17 48 19 43 22 39 27Z" /></g>],
  // locks fines, jetées d'un côté
  (a, b) => [<g key="b"><P f={a} d="M26 47C22 28 32 14 50 13S79 27 74 46L88 58 79 55 84 69 74 58 72 50Z" />{[[31, 23, -52], [36, 16, -34], [43, 12, -16], [51, 10, 2], [59, 11, 20], [67, 15, 40], [73, 23, 60]].map(([x, y, r]) => <path key={x} transform={`translate(${x} ${y}) rotate(${r})`} d="M-4.500 8C-5-2-3-9 0-14 3-9 5-2 4.500 8Z" fill={a} stroke={INK} strokeWidth="2.300" strokeLinejoin="round" />)}</g>,
    <g key="f"><P f={a} d="M27 45C27 29 37 20 51 20S74 29 73 45L69 36 64 47 60 34 55 45 50 33 44 43 41 33 34 41 33 35Z" /><P s={1.600} d="M38 24 36 33M46 21 46 31M55 21 57 31M64 25 67 34" /><Flat f={b} d="M50 0 52 10H48ZM40 5 44 13 41 13Z" /></g>],
  // carré plaqué, frange nette
  (a, b) => [<P key="b" f={a} d="M22 66C18 30 28 11 50 11S82 30 78 66L69 69 66 50H34L31 69Z" />,
    <g key="f"><P f={a} d="M26 47C25 28 35 17 50 17S75 28 74 47L66 45 65 38 57 45 50 38 42 45 35 38 34 46Z" /><P s={2} d="M33 27C38 22 44 21 48 21" /><Flat f={b} d="M52 20C60 21 66 26 69 33 64 28 58 25 52 24Z" /></g>],
];

/** Regards : iris, paupière et sourcil. Yeux à (40, 52) et (61, 52). */
const eye = (x: number, m: 1 | -1, kind: number, c: string) => {
  const t = `translate(${x} 53) scale(${m} 1)`;
  const white = kind === 1 ? "M-7-1.5 7 1 5 4H-4Z" : kind === 3 ? "M-6.500 0C-5-6 5-6 6.5 1 4 5-4 5-6.500 0Z" : "M-7-3.500 7 0.5C6 5-4 5.500-7-3.500Z";
  return <g key={x} transform={t}><path d={white} fill="#fff" stroke={INK} strokeWidth="1.4" /><circle cx="-.3" cy={kind === 1 ? 1.2 : 0.8} r={kind === 3 ? 3.4 : 2.7} fill={c} /><circle cx="-.3" cy={kind === 1 ? 1.2 : 0.8} r="1.2" fill={INK} /><path d={kind === 3 ? "M-7.500-1C-5-7 5-7 7.500 0" : "M-8-4.500 7.500 0"} fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
    <path d={kind === 2 ? "M-9-9 6-5.500" : kind === 3 ? "M-8-10C-3-12.500 3-12 7-9" : "M-9-11.500 7-5.500"} fill="none" stroke={INK} strokeWidth={kind === 2 ? 4 : 3} strokeLinecap="round" /></g>;
};
const IRIS = ["#d3333d", "#dcab1e", "#2f58bb", "#1f8248"];

const MARKS: ((hair: string) => ReactNode)[] = [
  () => null,
  () => <path d="M66 41 62 63M61 47l7 2M60.500 54l7 2" fill="none" stroke="#f0b9a4" strokeWidth="1.900" strokeLinecap="round" />,
  () => <path d="M33 60l8 1.500M33 64l7 .5M68 60l-8 1.500M68 64l-7 .5" stroke="#f3f5f0" strokeWidth="2.200" strokeLinecap="round" />,
  () => <path d="M45.500 60.500h11" stroke="#f3f5f0" strokeWidth="4.500" strokeLinecap="round" transform="rotate(-6 51 60)" />,
  () => <path d="m50.500 35.500 3 4.500-3 4.500-3-4.500Z" fill="#8fc7ee" stroke={INK} strokeWidth="1.400" />,
];

const OUTFITS: ((a: string, b: string) => ReactNode)[] = [
  // kimono croisé
  (a, b) => <><P f={a} d="M10 104C12 88 24 82 38 79L50 90 63 79C77 82 89 88 91 104Z" /><path d="M37 80 55 104M64 80 47 97" stroke={b} strokeWidth="5" /><P s={2} d="M34 80 51 104M67 80 49 101" /></>,
  // cape à col haut
  (a, b) => <><P f={a} d="M8 104C10 88 20 80 31 77L28 64 42 80H59L73 64 70 77C81 80 91 88 93 104Z" /><circle cx="50.500" cy="89" r="4.500" fill={b} stroke={INK} strokeWidth="2" /></>,
  // écharpe au vent
  (a, b) => <><P f={b} d="M10 104C12 90 24 84 36 82H65C78 84 89 90 91 104Z" /><P f={a} d="M31 75C40 82 61 82 70 75L74 84C62 92 39 92 28 84Z" /><P f={a} d="M68 84 92 78 86 87 97 93 70 92Z" /></>,
  // plastron
  (a, b) => <><P f={a} d="M8 104C8 88 18 82 34 80L41 86H60L67 80C83 82 93 88 93 104Z" /><P f={b} d="M35 88H66L62 104H39Z" /><P f={b} d="M6 96C8 84 19 79 29 83L25 98ZM95 96C93 84 82 79 72 83L76 98Z" /></>,
  // veste d'école ouverte
  (a, b) => <><P f={a} d="M10 104C12 88 24 82 37 79L50 88 64 79C77 82 89 88 91 104Z" /><path d="M40 81 50.500 91 61 81 58 104H43Z" fill="#fff" stroke={INK} strokeWidth="2" /><path d="M50.500 91 47 96 50.500 104 54 96Z" fill={b} stroke={INK} strokeWidth="1.600" /></>,
];

export function Portrait({ look, aura = 0, className, title }: { look: Look; aura?: 0 | 1 | 2 | 3; className?: string; title?: string }) {
  const [skin, shade] = SKIN[look.skin % SKIN.length]!, [ha, hb] = HAIR[look.hairColor % HAIR.length]!, [ca, cb] = CLOTH[look.outfit % CLOTH.length]!;
  const [back, front] = HAIRS[look.hair % HAIRS.length]!(ha, hb), iris = IRIS[(look.eyes + look.hairColor) % IRIS.length]!;
  return (
    <svg viewBox="0 0 100 100" className={cn("block overflow-visible", className)} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {aura ? (
        <g className="animate-aura" style={{ transformOrigin: "50px 90px" }}>
          <path d="M4 104C-4 82 6 70 2 50 12 56 12 44 10 28 22 34 24 20 28 4 36 12 44 4 52-12 58 2 66 8 74 2 76 18 80 28 92 24 88 42 90 54 100 50 94 70 104 84 97 104Z" fill={AURA[aura]} opacity={0.28} />
          <path d="M14 104C8 84 16 74 13 58 21 60 21 48 22 34 31 36 33 24 38 14 45 18 50 8 54 0 58 12 66 16 71 16 72 28 77 36 85 38 82 50 84 60 90 62 86 76 93 88 87 104Z" fill={AURA[aura]} opacity={0.45} />
        </g>
      ) : null}
      {back}
      <P f={shade} d="M41 68V84C46 90 56 90 60 84V68Z" />
      {OUTFITS[look.outfit % OUTFITS.length]!(ca, cb)}
      <P f={skin} d="M27 48C22 45 21 55 27 60ZM74 48C79 45 80 55 74 60Z" s={2.2} />
      <P f={skin} d="M28 42C28 30 38 24 50.500 24S73 30 73 42V56C72 66 61 77 50.500 78 40 77 29 66 28 56Z" />
      <Flat f={shade} o={0.55} d="M71.700 44V56C71 65 61 75.500 51 76.700 60 70 66 62 67 50Z" />
      {eye(40, 1, look.eyes, iris)}{eye(61, -1, look.eyes, iris)}
      <P s={1.900} d="M51 57 49.500 62H52" />
      <P s={2.200} d={look.eyes === 3 ? "M45 68.500C48 71 53 71 56 68.500" : look.eyes === 1 ? "M46 69H55.500" : "M45.500 68.500 56 67"} />
      {MARKS[look.mark % MARKS.length]!(ha)}
      {front}
    </svg>
  );
}
