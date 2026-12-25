const V = "\u20d7";
/** Une écriture qui ne peut pas être une formule : elle a été mal lue, même si toutes les lectures s'accordent. */
const IMPOSSIBLE = [
  /10\^\(?-?[A-Z]/, // 10^(-M)
  /[=≤≥<>≠] ?[=≤≥<>≠]/, // deux relations de suite
  /\(\)|\?\)|[+×=≠≤≥] ?[)\]}]|[([{] ?[+×=≠≤≥]/, // opération sans terme
  /(?<![\p{L}])\p{L} ?-[A-Z] ?\p{L}(?![\p{L}])/u, // x -F y
  /(?<![\p{L}])\p{L}[ˆ`~]|~|[«»]\)|[\p{L}\d]ˆ/u,
  /[-=+] U(?![\p{L}\d_^])/u,
  /[a-z]_[zε7J](?: |[\p{L}=])/u,
  /\p{L}_\((?:[\p{Ll}][A-Z1l|]|II)\)|_\([,.' ]+\)|\^\(-+\)/u, // indice fait de deux casses
  /(?<=[\s(])[1l]J\b|\([1l|]\/|\([A-Z]\/\)/, // (1J), (1/)
  /(?:^|[\p{L}\d)] )-(?: ?$| (?:de|des|du|et|puis|ou|en|of|and|the|for)(?![\p{L}]))/u, // trait de fraction resté seul
  /(?<![\p{L}])(?:mol|kg|cm|dm|mm|m|s|g|L|K|C|N|J)[-_](?=[.\s,;]|$)/u, // exposant d'unité perdu
  /[\d.,][.·× ]{0,2} ?[.·×] ?10(?![\d^,.])/, // 6,62.10 : exposant perdu
  /(?<![\d.,\p{L}])0\(\p{L}\)|(?<![\p{L}\d^_.,])\d = [\p{L}]/u, // 0(t), 6 = ω
  /[+×=] -[\p{Ll}\d]\^[a-z]|\d ?(?:cm|dm|mm|m|km) ?["”“*]|\d m s(?= )/u,
  /10\*|\p{L}_\p{L}_\(|\^\(\)|_\(\)|\d-\d?\+\)|\^\(\d-\+/u,
  /10-(?!\d)|[A-Za-z]\d?[+-]{2}|\d[-+]\+/, // 10-, Na++
  /\d[a-zà-ÿ]\d[a-zà-ÿ]|\p{Ll}\d\p{Ll}{2}|\p{L}[_\]]\p{Ll}{3}/u, // int4r4t, f]aiusse
  /[(,;] ?'\d|\d'\d ?[;,)]|\([,.;]/, // (3,'2), (,S)
  /\(\d+\/\d+\) ?\d(?![\d.,]*[\p{L}(])/u, // (3/2) 2 : exposant tombé
  /pK(?![_aeb])/,
  /(?<![\p{L}])l[ir1]m(?! ?_|[\p{L}(])/u, // limite sans son point
  /\(O ?[,;][^()]*-\d/, // (O,e-1,e-2)
  /(?<![\p{L}'’])\p{L}, ?=/u, // θ, = 18 : indice pris pour une virgule
  /\p{Lu} [⇒⇔] \p{Lu} (?:est|et|sont)(?![\p{L}])/u, // chapeau d'un angle collé à sa lettre
  /(?:[Cc]alculer|[Dd]éterminer|[Rr]ésoudre) -(?= ?\p{Ll})/u, // trait de fraction resté seul
  /(?<![\p{L}])(?:fonctions?|courbes?|suites?|droites?|vecteurs?) \//u,
];
/** Constantes de physique : mantisse, puissance de dix, et l'unité qui la suit quand elle ne laisse aucun doute. */
const CONSTANTES: readonly (readonly [RegExp, number])[] = [[/6,0[23]/, 23], [/6,6(?:2|3|26)/, -34], [/1,60?2?/, -19], [/6,67/, -11], [/8,85/, -12], [/9,1(?:1|09)?/, -31], [/1,67\d?/, -27], [/1,66\d?/, -27]];
const PUISSANCE = /(?<![\d,.])(\d,\d{1,3}) ?[.·×x] ?10\^\(?(-?\d{1,2})\)?/g;
/** 6,62·10^34 ne peut être que 6,62·10^(-34) ; un autre écart est signalé. */
const constante = (m: string, e: string): number | null => { const c = CONSTANTES.find(([r]) => new RegExp(`^(?:${r.source})$`).test(m)); return c && Number(e) !== c[1] ? c[1] : null; };
const constanteFausse = (s: string) => [...s.matchAll(PUISSANCE)].some((m) => (m[1]!.startsWith("6,0") || m[1]!.startsWith("6,6")) && constante(m[1]!, m[2]!) !== null);
const PAIRE: Record<string, string> = { "(": ")", "{": "}" };

/** Parenthèses et accolades qui ne vont pas ensemble. Les crochets d'un intervalle, ]1 ; +∞[, se ferment dans les deux sens. */
function bancale(s: string): boolean {
  const pile: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    // une parenthèse de phrase peut se fermer à la ligne suivante
    if (c === "(" && /^\(\p{L}{3,}/u.test(s.slice(i)) && !s.includes(")", i) && !s.includes("}", i)) return false;
    if (c === "(" || c === "{") pile.push(c);
    else if (c === ")" || c === "}") {
      // « a) », « 2) », « ii) » : un numéro, pas une formule
      if (!pile.length) { if (c === ")" && /(?:^|\s|[-.'’])(?:\d{1,2}|[a-kA-H]|[ivxIVX]{1,4}|\p{L}{3,})\s?$/u.test(s.slice(0, i))) continue; return true; }
      if (PAIRE[pile.pop()!] !== c) return true;
    }
  }
  return pile.length > 0 || ((s.match(/[[\]]/g)?.length ?? 0) % 2 === 1 && /[=+×∈]/.test(s));
}

/** Vecteurs d'une base : avec i⃗ ou j⃗ sur la ligne, un t⃗ ou un g⃗ est un i⃗ ou un j⃗ mal lu. */
const baseDouteuse = (s: string) => /[ij]\u20d7/.test(s) && /(?<![\p{L}])\p{L}?[trlgyfş]\u20d7/u.test(s);

export function malFormee(s: string): boolean {
  return IMPOSSIBLE.some((r) => r.test(s)) || bancale(s) || baseDouteuse(s) || constanteFausse(s);
}

/** Le vecteur qui suit i⃗ dans une base est j⃗, et un repère a pour origine O. */
function vecteurs(s: string): string {
  if (!s.includes(V)) return s;
  return s
    .replace(/\((i\u20d7 ?[;,] ?)[7Jjy1]\)/g, `($1j${V})`)
    .replace(/\([0Oo]( ?[,;] ?)[irt]\u20d7( ?[,;] ?)[jJgyȷ]\u20d7/g, `(O$1i${V}$2j${V}`)
    .replace(/(?<![\p{L}\u20d7])[ıI]\u20d7/gu, `i${V}`)
    .replace(/(?<![A-Z])J\u20d7/g, `j${V}`)
    .replace(/(?<=i\u20d7.*)(?<!\p{L}{2})[gȷ]\u20d7/gu, `j${V}`)
    .replace(/(?<=\p{L})[tı]\u20d7(?=.*j\u20d7)/gu, `i${V}`);
}

/** Remet une ligne lue dans l'écriture d'usage : ce qui n'est possible que d'une seule façon est écrit ainsi. */
export function redresser(ligne: string): string {
  let s = ligne
    // accent resté à côté de sa majuscule, puce lue comme un signe, trace devant un numéro
    .replace(/´ ?(\p{L})/gu, (_, c: string) => (/[aeiouAEIOU]/.test(c) ? (c + "\u0301").normalize("NFC") : c)).replace(/^\s*[∞→~»•·] ?(?=\p{Lu}|\p{Ll}{3})/u, "- ").replace(/^[:;.,'’~]\s*(?=\d{1,2}\s?[.)] )/, "")
    // chiffres vus comme des lettres : 1o^(-6), 6o, ipt
    .replace(/(?<=\d[.,]?)[oO](?=[\d.,^)]|\b(?!\)))|(?<![\p{L}\d])[oO](?=[.,]\d)/gu, "0").replace(/(?<=\d ?[.·×x*] ?)[rIlti|][oO0](?=\^|_)/g, "10").replace(/(?<=(?:^|[\s(\[]))[iIltA|](?=pts?\)?\.?$)/g, "1").replace(/^(exercice|exercise|partie|part|situation|question|sujet) [iIlt|](?=\s?(?:[:.(\-–/]|$))/i, "$1 1")
    .replace(/(?<=(?:^|[\s(\[])\d{1,2}(?:[.,]\d{1,2})?) ?[≠#]$/, " pt").replace(/(?<=\d) [xX] (?=\d)/g, " × ").replace(/(\d) ∘ ?(?=\))/g, "$1°")
    // fonctions et signes composés
    .replace(/(?<![\p{L}])s[1l|]n(?![\p{L}])/gu, "sin").replace(/(?<![\p{L}\d,])1n(?= ?[\dx(])/gu, "ln").replace(/(?<![\p{L}])In(?= ?[({]| [xt\d]\b)/gu, "ln")
    .replace(/(?<![\p{L}])ln(?=[xt](?![\p{L}]))/gu, "ln ")
    .replace(/(?<=[\p{L}\d)]) ?ˆ ?(\d)/gu, "^$1").replace(/(?<=[\p{L}\d]) ?-[FfEt] (?=[\p{L}\d])(?=\S+[)\s])/gu, " + ").replace(/[-~][~≈]/g, "≈").replace(/ ?(?:-·|·-) ?/g, " ÷ ").replace(/(?<=[\p{L}\d)]) ?~ ?(?=[\p{L}\d(])/gu, " - ").replace(/,(?=\))/g, "")
    .replace(/(?<![\p{L}\d|])l(\d*[a-z] ?[-+] ?\d*[a-z]?)l(?![\p{L}])/gu, "|$1|")
    // un indice ou un exposant suit une lettre, un chiffre ou une parenthèse, jamais une opération
    .replace(/(?<=[-+=×([{,;] ?)[_^](?=[\p{L}\d])/gu, "")
    .replace(/(\d,\d{1,3})10(?=\^\(?-?\d)/g, "$1·10")
    .replace(/(?<=[A-Z])\/(?= ?[=,)])/g, "I").replace(/(?<![\p{L}])([UVW])[Oo](?= ?[=;])/gu, "$10").replace(/(?<![\p{L}\d])JO(?= ?[;,])/gu, "]0")
    // unités : un exposant 1 ne s'écrit jamais, c'est un -1 dont le trait est perdu
    .replace(/(?<=(?<![\p{L}])(?:mol|kg|cm|dm|m|s|g|[LKCNJV]))\^\(?-?[1lIı]\)?(?![\d\p{L}+)])/gu, "^(-1)").replace(/(?<=\d ?)gmo[l1](?=\s*(?:[,;.:]|$))/g, "g/mol").replace(/(?<=\d ?)gmol(?=\^)/g, "g.mol")
    // formules chimiques : la lettre O et le chiffre zéro
    .replace(/(?<![\p{L}])H_?[3z]_?[O0]\^?\+?(?=[\s.,;:)+]|$)/gu, (m) => (/\+$/.test(m) ? "H_3O^+" : "H_3O")).replace(/(?<![\p{L}])H_20(?!\d)/gu, "H_2O").replace(/COO-(?=[\s.,;:)\/]|$)/g, "COO^-").replace(/(?<![\p{L}])C[s6]H[s5](?=[-\s.,;)])/gu, "C_6H_5").replace(/(?<=(?:NO_3|HSO_4|MnO_4|HCO_3|OH|Cl|Br)) -(?= (?:→|\+|$))/g, "^-")
    // dérivées et vecteurs : l'apostrophe et la flèche lues comme un exposant
    .replace(/(?<=[\p{L}\d)])\^\(?(\/{1,2})\)?(?=[\s(=)]|$)/gu, (_, t: string) => "'".repeat(t.length)).replace(/(?<![\p{L}])([iIıjJuvw]) ?\^\(→\)/gu, (_, c: string) => `${({ I: "i", ı: "i", J: "j" } as Record<string, string>)[c] ?? c}${V}`)
    .replace(/\(([O0AΩ]) ?[^\p{L}\d\s(]? ?([iu]\u20d7) ?[;,.]? ?([jv]\u20d7)(?=[)\s;,])/gu, (t, o: string, a: string, b: string) => (/^\([^0] ?[;,] ?\S+ ?[;,]/u.test(t) ? t : `(${o === "0" ? "O" : o}; ${a}, ${b}`))
    // constantes de physique : seul le trait du moins a pu se perdre
    .replace(PUISSANCE, (t, m: string, e: string) => { const v = constante(m, e); return v !== null && v === -Number(e) ? t.replace(/\^\(?-?\d{1,2}\)?$/, `^(${v})`) : t; })
    // une racine ne contient pas de virgule : c'est la parenthèse d'une base, (u⃗, v⃗)
    .replace(/√(\p{L}\u20d7?)( ?[,;] ?)(\p{L}\u20d7)\)/gu, (_, a: string, v: string, b: string) => `(${a[0]}${V}${v}${b})`)
    .replace(/(\[[^[\]]*[π\d∞])L(?![\p{L}\d])/gu, "$1[").replace(/°\/ ?[oO0](?![\p{L}\d])/gu, "%").replace(/(?<=\(en)%/, " %")
    .replace(/(?<=(?<![\p{L}])t(?:_[\p{L}\d])? = \d+(?:[.,]\d+)? ?)S(?![\p{L}\d_^])/gu, "s").replace(/^i-(?= ?\d)/, "I-")
    // entre deux crochets, deux nombres sont séparés par un point-virgule
    .replace(/(?<=[[\]] ?-?[\d,∞]+ ?):(?= ?[-+]?[\d∞][\d,]* ?[[\]])/g, ";")
    // zéro et un lus comme des lettres
    .replace(/(?<== ?)[oO](?=s\b|[,;.]|$| (?:et|ou|dans|where|and|is|est)(?![\p{L}]))/gu, "0").replace(/([[(])0_(\d)[O0]_(\d)/g, "$1O_$2O_$3").replace(/(?<=(?<![\p{L}])[mSVRCLxytF])_I(?![\p{L}\d])/gu, "_1")
    .replace(/(?<![\p{L}'\d])ll(?= )/gu, "Il").replace(/^l[-–] ?(?=\p{Lu}\p{Ll})/u, "1-").replace(/^Il-(?= )/, "II-")
    .replace(/(?<=(?<![\p{L}])[\p{L}]\u20d7?)_[oO](?= ?[=;,)]| \p{Ll})/gu, "_0").replace(/\(0(?=[,;] ?[IiAu]\u20d7?[,;])/g, "(O").replace(/(?<=\d )J\.S(?![\p{L}])/gu, "J.s").replace(/\^\(2-\+\)/g, "^(2+)").replace(/·(?=\))/g, "").replace(/(?<=\d) ∘ C(?![\p{L}])/gu, "°C").replace(/(?<=\))·(?=\s)/g, ".")
    .replace(/(?<=[\p{L}])_\(?∘\)?/gu, "_0")
    // ions et particules
    .replace(/([A-Z][a-z]?\d)0(?=\d\^)/g, "$1O").replace(/(?<=[A-Z][a-z]?\d*)\^(\d) ?([-+])(?=\s*(?:$|[/.,;:)(])|\s{2})/g, "^($1$2)").replace(/(?<=[A-Z][a-z]?[A-Z]\d) ([-+]) ?(?=\/)/g, "^$1").replace(/(?<![\p{L}])([αβ]) ?([-+])(?=[ .,;)])/gu, "$1^$2")
    // un mot coupé par un faux indice, un barème mal terminé
    .replace(/(?<=\p{Ll}{1,2})_[l1I](?=\p{Ll}{3})/gu, "i").replace(/(?<=\p{L}{2})_\(?[1lIı]\)?(?=[\p{Ll}-])/gu, "i").replace(/(?<![\p{L}\d])(\p{Ll})_[1lIı](?=\p{Ll}{4})/gu, "$1i").replace(/(?<=\p{Ll}{2})_(?=\p{Ll}{2})|(?<![\p{L}\d])(?<=\p{Ll})_(?=\p{Ll}{4})/gu, "").replace(/(?<=\d ?)p\^?[flt]$/, "pt").replace(/(?<![\p{L}])([a-z])_[zε] ([a-z]) et ([a-z])(?![\p{L}])/gu, "$1, $2 et $3").replace(/(?<= )0,2[^\d\s]\S*(?= ?pts?$)/, "0,25")
    // numéros en tête de ligne et ponctuation
    .replace(/ ([.,])(?=\s|$)/g, "$1").replace(/^[.,·'`\-\s]+(?=\p{Lu}|\d|[a-h]\))/u, "").replace(/^([1l|])(?= et [A-Z]\b)/, "I").replace(/(?<=\d ?pts?)['`.,]+$/, "").replace(/^\[1(?=\.\d)/, "I.1").replace(/^(I{1,3}(?:\.\d)*)\.[Ll](?= )/, "$1.1")
    .replace(/(?<!\.)\.{2}(?= [+])/g, "...").replace(/(?<!\.)\.{2}(?=\s)/g, ".").replace(/^(\d{1,2}), (?=\p{Lu})/u, "$1. ")
    .replace(/(?<=[(,;] ?)[l|](?=[,;)] ?[A-Z)])/g, "I").replace(/(?<=[A-Z], [A-Z] et )([cosvwxz])(?![\p{L}'])/gu, (c) => c.toUpperCase());
  s = s
    // barème : 2p_t, 1_(pt), 0,(5pt)
    .replace(/(?<=\d ?)[_^]?\(?p_?[tl1I]\)?(?= *$)/, (m, _i: number, t: string) => (/[([]\d[\d.,]* ?$/.test(t.slice(0, t.length - m.length)) ? "pt)" : "pt")).replace(/(\d),_?\(,?(\d{1,2}) ?pt\)? *$/, "$1,$2pt")
    // intégrales, noyau et image
    .replace(/(?<![\p{L}])lm(?= ?[φψ(])/gu, "Im").replace(/J(?=_(?:[\p{L}\d]|\([^()]*\))\^.*(?<![\p{L}])d[txu](?![\p{L}]))/gu, "∫")
    // unités et ions
    .replace(/mol,(?=L)/g, "mol.").replace(/mo\/(?=\^)/g, "mol").replace(/(?<=(?:mol|[Lsmg]))\^\(-[Il|]\)/g, "^(-1)").replace(/(?<=[=×.] ?)[l\]I]0(?=\^\()/g, "10").replace(/(?<=(?<![\p{L}])[A-Z])_l(?= ?=)/gu, "_1")
    .replace(/(?<=[A-Z][a-z]?)\^(\d)([-+])(?= [-+→])/g, "^($1$2)").replace(/(?<![\p{L}])(Ag|Na|Li|H_3O|NH_4)\+(?= [+→]|[/|,;)]|$)/gu, "$1^+").replace(/(?<![\p{L}])MnO_4(?=[ ,;/)])(?! ?\^)/gu, "MnO_4^-").replace(/(?<![\p{L}\d])H20(?![\p{L}\d])/gu, "H_2O").replace(/CaCz(?![\p{L}])/gu, "CaC_2")
    .replace(/(?<![\p{L}\d])([VCn])([12])(?= (?:de|du|d['’])| ?=)/gu, "$1_$2")
    // exposants, sinus, pourcentages, degrés
    .replace(/\^\(×\)/g, "^x").replace(/(?<![\p{L}])s_?[t1i]n(?=\^\d|\()/gu, "sin").replace(/(?<=[\p{L}\d)]) ?[°∘] ?(?:\/_?|%)[oO0]/gu, "%").replace(/(?<=\d) ?∘ ?(?=[cC](?![\p{L}]))/gu, "°")
    .replace(/(?<![\p{L}])lrm(?![\p{L}])/gu, "lim").replace(/^(\d{1,2})[∞=≈](\d{1,2}) ?[-.](?= )/, "$1-$2-").replace(/(?<=[≤≥] ?)Un,?(?= ?[≤≥])/g, "u_n").replace(/(?<![\p{L}])([xyn]);(?= de \p{L}(?![\p{L}]))/gu, "$1_i")
    // flèche lue comme un tiret : t_(A-B), (A-B⃗, AD⃗), (O,e-1,e-2)
    .replace(/_\(([A-Z])-([A-Z])\)/g, `_($1$2${V})`).replace(/(?<=[(,; ])([A-Z])-([A-Z])\u20d7/g, `$1$2${V}`).replace(/\(O([,;]) ?([eiu])-1 ?([,;]) ?\2-2\)/g, `(O$1 $2${V}_1$3 $2${V}_2)`).replace(/\(O([,;]) ?ii\u20d7/g, `(O$1u${V}`)
    // déliés cassés : le crochet gauche d'un x devient un point
    .replace(/(?<=[(=+\-×:;] ?)[.·](?=\p{L}(?![\p{L}]))/gu, "").replace(/C'(?=_[a-z])/g, "C")
    .replace(/(?<=(?<!\d) )\/_?1(?=\(\p{L}\)| (?:est|sont|dans|sur|définie|et|aux|dans)(?![\p{L}]))|(?<= de )\/_?1(?=[.,]? *$|\.)/gu, "h").replace(/(?<=(?<![\p{L}])(?:centre|point) )\/(?= )/gu, "I")
    // intervalles et quantificateur
    .replace(/(?<=[\][] ?)l(?= ?[;,])/g, "1").replace(/(?<=[\][] ?-?[\d,]+),(?= ?\+ ?∞)/g, ";").replace(/(?<=∈ ?\[-?\d),(?=\d\])/g, ";").replace(/(?<=[\s(])V(?=[a-z] ?∈)/g, "∀")
    .replace(/(?<=[=+-] ?)l(?=\)|[.;,]? *$|[.;,]? {2,}|[.;,]? \p{Ll}{2})/gu, "1").replace(/(?<=x)1n(?= ?[x(])/g, "ln")
    .replace(/(?<=(?<![\p{L}])[nkp] (?:de|dans|∈) )N(?![\p{L}])/gu, "ℕ").replace(/(?<=(?<![\p{L}])x (?:de|dans|∈) )R(?![\p{L}])/gu, "ℝ").replace(/(?<=ensemble )C(?= des nombres)/g, "ℂ").replace(/(?<=ensemble )R(?= des nombres)/g, "ℝ")
    // indice lu à part, (U ; n) ; intensité lue comme un l ; repère (O ; I, J)
    .replace(/\(([UVW]) ?; ?n\)/g, "($1_n)").replace(/(?<![\p{L}\d])l(?= ?= ?\d[\d.,]* ?m?A(?![\p{L}]))/gu, "I").replace(/\([0oO] ?([;,]) ?[1lI|/] ?([;,]) ?J\)/g, "(O$1I$2J)")
    .replace(/\(O ?([;,]) ?-[IiıTlr] ?([;,]) ?-[JjȷT]\)/g, `(O$1 i${V}$2 j${V})`).replace(/(?<![\p{L}])θ([a-z])(?![\p{L}])/gu, "θ_$1")
    // barème : (2P^t}, (2tt), 1,5p^t)
    .replace(/(?<=(?:^|[\s(\[])\d{1,2}(?:[.,]\d{1,2})? ?)(?:[pP]\^?\(?[tl]|tt|t\^t)\)?[)}\]]?[·.]?$/, (m, i: number, t: string) => (m.endsWith("]") ? m : `pt${{ "(": ")", "[": "]" }[/([(\[])\d[\d.,]* ?$/.exec(t.slice(0, i))?.[1] ?? ""] ?? ""}`))
    // un indice 1 lu comme une virgule, quand le 2 est sur la même ligne
    .replace(/(?<![\p{L}'’])(\p{L}),(?= ?=)/gu, (t, c: string, _i: number, l: string) => (l.includes(`${c}_2`) ? `${c}_1` : t));
  if (/x/.test(s) && !/z(?!$)/.test(s.replace(/\)\^z/g, ""))) s = s.replace(/\)\^z/g, ")^2");
  if (/\p{L}_\d/u.test(s)) s = s.replace(/(?<=\p{L})_I(?![\p{L}\d])/gu, "_1").replace(/(?<=\p{L})_[oO](?= ?[=;,)])/gu, "_0").replace(/(?<=\p{L})_\(I(\d)\)/gu, "_(1$1)");
  if (/(?<![\p{L}])x(?![\p{L}])/u.test(s) && !/[PEVF]\(X|al[ée]atoire|random/u.test(s)) s = s.replace(/(?<![\p{L}])X(?![\p{L}'])/gu, "x");
  if (/(?<![\p{L}])z(?![\p{L}])|complexe|affixe/u.test(s)) s = s.replace(/(?<![\p{L}])[Zz]_?([A-DGHM])(?![\p{L}])/gu, "z_$1");
  if (/√/.test(s)) s = s.replace(/(?<=[-+=(] ?)V(?=\d)/g, "√");
  return vecteurs(s);
}
