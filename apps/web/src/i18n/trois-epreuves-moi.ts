/**
 * Le récit d'une manche nomme les joueurs. Quand il s'agit de l'élève lui-même, son nom est
 * remplacé par MOI, puis la phrase entière passe à la deuxième personne : « Awa voit vaciller la
 * jarre » devient « Tu vois vaciller la jarre », « Ben aide Awa » devient « Ben t'aide ».
 */
export const MOI = "\u0001";
const FR: Record<string, string> = { a: "as", est: "es", fait: "fais", répond: "réponds", met: "mets", suit: "suis", court: "cours", ressort: "ressors", tient: "tiens", voit: "vois", prend: "prends", réussit: "réussis" };
const second = (verb: string) => FR[verb] ?? (verb.endsWith("e") ? `${verb}s` : verb);

export function tu(line: string): string {
  let s = line.replace(/^\u0001 (?!et )(n'|ne |se |s'|l')?([\p{L}]+)/u, (_, p: string | undefined, verb: string) => `Tu ${p === "se " ? "te " : p === "s'" ? "t'" : p ?? ""}${second(verb)}`);
  if (s !== line) s = s.replace(/ et (réussit|regarde)\b/u, (_, v: string) => ` et ${second(v)}`).replace(" repris son souffle", " repris ton souffle").replace(" as sa place", " as ta place");
  return s.replace(/^Le faux pas de \u0001/u, "Ton faux pas").replace(/\b(rattrape|relève|surprend) \u0001/gu, "te $1").replace(/\baide \u0001/gu, "t'aide").replace(/^\u0001/u, "Toi").replaceAll(MOI, "toi");
}

const EN: Record<string, string> = { is: "are", copies: "copy", carries: "carry", catches: "catch", watches: "watch" };
const plain = (verb: string) => EN[verb] ?? (/[^s]s$/.test(verb) ? verb.slice(0, -1) : verb);
export function you(line: string): string {
  let s = line.replace(/^\u0001 ([a-z]+)(?=[ ,:]|$)/, (_, verb: string) => `You ${verb === "and" ? verb : plain(verb)}`);
  if (s !== line) s = s.replace(/ and (makes|watches)\b/, (_, v: string) => ` and ${plain(v)}`).replace(" caught their breath", " caught your breath");
  return s.replace(/^\u0001's/, "Your").replace(/^\u0001/, "You").replaceAll(MOI, "you");
}
