/**
 * Découpe d'une épreuve en questions : les repères « Exercice 2 », « 1. »,
 * « 2.1 », « b) », « (ii) » forment un arbre ; les feuilles sont les questions
 * et tout ce qui les précède dans leur branche est leur énoncé.
 */
import { plat, propre } from "./texte";

export type QuestionLue = {
  /** Repère lisible : « Exercice 2, 1. b) ». */
  repere: string;
  /** Énoncé commun : ce qu'il faut savoir avant de lire la question. */
  enonce: string;
  texte: string;
  points: number | null;
  /** Rang de l'exercice dans l'épreuve, à partir de 0. */
  exercice: number;
};

type Genre = "titre" | "exercice" | "ROMAIN" | "MAJ" | "deci" | "num" | "alpha" | "alphaP" | "roman" | "tache";
type Noeud = { genre: Genre; rang: number; marque: string; texte: string; enfants: Noeud[]; /** Nombre de chiffres du repère : 2.2.1 en a trois. */ prof: number };

const RANG: Record<Genre, number> = { titre: 0, exercice: 1, MAJ: 2, ROMAIN: 3, tache: 4, deci: 5, num: 5, alpha: 6, alphaP: 6, roman: 7 };
const ROMAINS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];

const TITRE = /^(?:(?:premi[èe]re|deuxi[èe]me|seconde|troisi[èe]me|quatri[èe]me|first|second|third)\s+)?(partie|part|section|volet)\b\s*[:\-–]?\s*([A-Z0-9]{1,4})?/i;
const EXO = /^(?:(?:premi[èe]re?|deuxi[èe]me|troisi[èe]me|quatri[èe]me|cinqui[èe]me|sixi[èe]me|first|second|third|fourth|fifth)\s+(?=(?:exercice|exercise|probl|question|situation)))?(exercice|exercise|probl[èe]me|question|situation(?=\s*\d)|sujet)(?![a-zà-ÿ])\s*(?:n\s*°\s*)?([0-9]{1,2}|[IVX]{1,4}|[A-D]|one|two|three|four|five|six|seven|eight|nine|ten)?\b/i;
/** Titres de parties courants, avec ou sans numéro : « II/ ÉVALUATION DES COMPÉTENCES 9 pts ». */
const RUBRIQUE = /^(?:(?:[ivx]{1,4}|[a-d1-4])\s*[\/.):\-–]+\s*)?(?:evaluation (?:des (?:ressources|competences|savoirs)|de l'agir)|situation[- ]?(?:de )?(?:probleme|vie|integration)|agir competent|competences?\b|ressources\b|travaux (?:numeriques|geometriques)|activites (?:numeriques|geometriques)|(?:restitution|verification|application|utilisation) (?:des|directe|de)\b|applications? directes?|exploitation d)[^.?]{0,70}$/;
const TACHE = /^(t[âa]che|task|consigne)\s*(?:n\s*°\s*)?(\d{1,2}|[A-F](?=\s*[:.)\-–]))\s*[:.)\-–]*\s*/i;

const POINTS = /[\s/,;.:]*[([]?\s*(?:\/\s*)?(\d{1,2}(?:[.,]\d{1,2})?|\d{1,2}, \d{1,2})\s*(?:pts?|points?|marks?|mks?)\b\.?\s*[)\]]?\s*\.?$/i;
/** Barème en fin de question : « (1,5 pt) », « [2pts] », « 0,75pt », « (3 marks) ». */
export function bareme(s: string): { texte: string; points: number | null } {
  // « [3] » : le barème des épreuves anglophones.
  const c = /\s*\[\s*(?:\/\s*)?(\d{1,2}(?:[.,]\d{1,2})?)\s*\]\s*\.?$/.exec(s); if (c) return { texte: s.slice(0, c.index).trim() || s.trim(), points: Number(c[1]!.replace(",", ".")) };
  // « 0,5 × 2 pt » : deux réponses à un demi-point
  const d = /[\s/,;.:]*[([]?(\d(?:[.,]\d{1,2})?) ?[×x*] ?(\d) ?pts?\b\s*[)\]]?\s*\.?$/i.exec(s); if (d) return { texte: s.slice(0, d.index).trim() || s.trim(), points: Number(d[1]!.replace(",", ".")) * Number(d[2]) };
  const m = POINTS.exec(s);
  if (!m) return { texte: s.trim(), points: null };
  return { texte: s.slice(0, m.index).trim() || s.trim(), points: Number(m[1]!.replace(/, ?/, ".")) };
}
/** Barème d'une question suivie d'une donnée ou d'un pied de page : il est au bout d'une de ses lignes. */
function baremeDe(s: string): { texte: string; points: number | null } {
  const ls = s.split("\n"), fin = bareme(s); if (fin.points !== null && !(ls.length > 1 && /pr[ée]sentation/i.test(ls[ls.length - 1]!))) return fin;
  const k = ls.map((l, i) => (i > 0 || !/\/ ?\d+(?:[.,]\d+)? ?points?$/i.test(l) ? bareme(l).points : null)); let i = -1; k.forEach((x, j) => { if (x !== null && !(i >= 0 && /pr[ée]sentation|soin/i.test(ls[j]!))) i = j; });
  if (i < 0) { const t = bareme(ls[0]!); return ls.length > 1 && t.points !== null ? { texte: s.trim(), points: t.points } : fin; }
  const l = bareme(ls[i]!), seul = /^[([/\s]*\d[\d.,]*\s*(?:pts?|points?|marks?)?[)\]\s.]*$/i.test(ls[i]!);
  return { texte: [...ls.slice(0, i), ...(seul ? [] : [l.texte]), ...ls.slice(i + 1)].join("\n").trim(), points: l.points };
}

/** « 0,5pt    → | », « 3pS », « 1,^(5pt) » : le barème reste, les restes de dessin d'à côté s'en vont. */
const finDeLigne = (l: string) => l
  .replace(/(\d)[,.'] ?\^\(?(\d{1,2}) ?(pts?)\)?/g, "$1,$2$3").replace(/(\d ?)p[S5$](?=\s*\)?\s*$)/, "$1pts").replace(/(\d ?)poin[tl]?[S5](?=\s*\)?\s*$)/i, "$1points")
  .replace(/((?:^|[\s(\[.])\d{1,2}(?:[.,]\d{1,2})? ?(?:pts?|points?|marks?)\b\)?)[\s_](?!.*(?:\p{L}{3}|\d ?pt))(?=\s*\S).{1,24}$/iu, "$1");
type Marque = { genre: Genre; rang: number; marque: string; reste: string; prof?: number };

function lireMarque(l: string): Marque[] {
  let m: RegExpExecArray | null;
  if ((m = TACHE.exec(l))) return [{ genre: "tache", rang: /\d/.test(m[2]!) ? Number(m[2]) : m[2]!.toUpperCase().charCodeAt(0) - 64, marque: m[0].replace(/[\s:.)\-–]+$/, ""), reste: l.slice(m[0].length) }];
  // « 1-a) », « 3.b. » : le numéro puis sa lettre.
  if ((m = /^(\d{1,2})\s?[.\-–]?\s?(?=[a-k]\s?[).]\s)/.exec(l))) return [{ genre: "num", rang: Number(m[1]), marque: m[1]!, reste: l.slice(m[0].length) }];
  if ((m = /^(\d{1,2}(?:\s?\.\s?\d{1,2}){1,3})\s*[.)\-–:]*\s+(?=\S)/.exec(l) ?? /^(\d{1,2}(?:[\-–]\d{1,2}){1,2})\s*[.)\-–:]*\s+(?=[A-ZÀ-Ý«(])/.exec(l) ?? /^(\d{1,2}(?:\.\d{1,2}){1,3})[.)\-–:]+(?=[A-ZÀ-Ý][\p{Ll}'’])/u.exec(l) ?? /^(\d{1,2}(?:\.\d{1,2}){2,3})(?=[A-ZÀ-Ý][\p{Ll}'’])/u.exec(l))) {
    const p = m[1]!.split(/[.\-–]/).map((x) => Number(x));
    return [{ prof: p.length, genre: "deci", rang: p[p.length - 1]!, marque: m[1]!.replace(/\s/g, ""), reste: l.slice(m[0].length) }];
  }
  if ((m = /^(?:q\s?)?(\d{1,2})\s*(?:[°º]\s*(?=[.)\-–\/]))?(?:[.)]\s*[\-–]?|[°º](?=\s)|[\-–](?=\s+[^\d\s√(]|\s+\d{1,2}[\-–.]\d|\p{L}['’]?\p{L})|\/(?=\s)|\)-)\s*(?=\D|\d{1,2}[\-–.]\d)/iu.exec(l)) && Number(m[1]) < 60 && !(/^\d{1,2}[\-–]\p{Ll}/u.test(l)) && !/^\s*:\s*\d[\d.,]*\s*pts?/i.test(l.slice(m[0].length)))
    return [{ genre: "num", rang: Number(m[1]), marque: m[1]!, reste: l.slice(m[0].length) }];
  // « I.1 », « A-1-1 », « B-2 » : la fin du repère donne le numéro de la question dans sa partie.
  if ((m = /^([IVX]{1,4}|[A-H])\s?[.\-–]\s?(\d{1,2})((?:\s?[.\-–]\s?\d{1,2})*)\s*[.):\-–]*\s+(?=\S)/.exec(l))) return [{ prof: (m[3]!.match(/\d+/g)?.length ?? 0) + 1, genre: m[3] ? "deci" : "num", rang: Number(/(\d+)$/.exec(m[2]! + m[3]!)![1]), marque: `${m[1]}${m[2] ? `-${m[2]}` : ""}${m[3]}`.replace(/\s/g, ""), reste: l.slice(m[0].length) }];
  // « 3  In a titration… » : numéro suivi d'au moins deux espaces.
  if ((m = /^(\d{1,2})(?:\s{2,}|\t)(?=[A-ZÀ-Ý(])/.exec(l)) && Number(m[1]) < 40) return [{ genre: "num", rang: Number(m[1]), marque: m[1]!, reste: l.slice(m[0].length) }];
  // « A1) », « B3. » : la lettre dit la partie, le chiffre la question.
  if ((m = /^([A-H])\s?(\d{1,2})\s*(?:[.)]|[\-–:](?=\s))\s*(?=\S)/.exec(l))) return [{ genre: "num", rang: Number(m[2]), marque: m[1]! + m[2]!, reste: l.slice(m[0].length) }];
  if ((m = /^\(([ivx]{1,4})\)\s*/.exec(l)) && ROMAINS.includes(m[1]!)) return [
    { genre: "roman", rang: ROMAINS.indexOf(m[1]!) + 1, marque: m[1]!, reste: l.slice(m[0].length) },
    ...(m[1]!.length === 1 ? [{ genre: "alphaP" as const, rang: m[1]!.charCodeAt(0) - 96, marque: m[1]!, reste: l.slice(m[0].length) }] : []),
  ];
  if ((m = /^([ivx]{1,4})\s?[.)]\s+/.exec(l)) && ROMAINS.includes(m[1]!)) return [
    { genre: "roman", rang: ROMAINS.indexOf(m[1]!) + 1, marque: m[1]!, reste: l.slice(m[0].length) },
    ...(m[1]!.length === 1 ? [{ genre: "alpha" as const, rang: m[1]!.charCodeAt(0) - 96, marque: m[1]!, reste: l.slice(m[0].length) }] : []),
  ];
  if ((m = /^\(([a-k])\)\s*/.exec(l))) return [{ genre: "alphaP", rang: m[1]!.charCodeAt(0) - 96, marque: m[1]!, reste: l.slice(m[0].length) }];
  if ((m = /^([a-k])\s?(?:[)]|[.](?=\s)|\/(?=\s)|[\-–](?=\s)|°\)?)\s*/.exec(l))) return [{ genre: "alpha", rang: m[1]!.charCodeAt(0) - 96, marque: m[1]!, reste: l.slice(m[0].length) }];
  if ((m = /^([IVX]{1,4})\s?(?:[.)]|[\-–])\s*(?=\S)/.exec(l)) && ROMAINS.includes(m[1]!.toLowerCase()))
    return [{ genre: "ROMAIN", rang: ROMAINS.indexOf(m[1]!.toLowerCase()) + 1, marque: m[1]!, reste: l.slice(m[0].length) }];
  if ((m = /^([A-H])\s?(?:[.)\/]|[\-–])\s+(?=\S)/.exec(l))) return [{ genre: "MAJ", rang: m[1]!.charCodeAt(0) - 64, marque: m[1]!, reste: l.slice(m[0].length) }];
  if (l.length < 110 && RUBRIQUE.test(plat(l))) return [{ genre: "titre", rang: 0, marque: l.slice(0, 60), reste: "" }];
  // « Partie A. Résoudre l'équation… » : la question commence sur la ligne du titre.
  if ((m = /^(?:partie|part)\s+[A-Z0-9]{1,4}\s*[.:)\-–]\s*(?=\S)/i.exec(l)) && CONSIGNE.test(plat(l.slice(m[0].length))) && !/^\s*(evaluation|competences|ressources)/.test(plat(l.slice(m[0].length)))) return [{ genre: "titre", rang: 1, marque: m[0].replace(/[\s:.)\-–]+$/, ""), reste: l.slice(m[0].length) }];
  if ((m = /^(?:partie|part)\s+[A-Z0-9]{1,4}\s*[.:)\-–]\s*(?=\S)/i.exec(l)) && (/[=;]|soit |on (?:consid|donne|pose)/i.test(l) || (l.length > 70 && /[.:]$/.test(l)))) return [{ genre: "titre", rang: 0, marque: m[0].replace(/[\s:.)\-–]+$/, ""), reste: l.slice(m[0].length) }];
  if ((m = TITRE.exec(l)) && l.length < 160) return [{ genre: "titre", rang: 0, marque: l.slice(0, 60), reste: "" }];
  if ((m = EXO.exec(l)) && !/^question\b\D{0,6}\d(?:\s+\d){1,}/i.test(l) && ((l.length < 160 && !/[?]/.test(l)) || (m[2] && /^\s*[:.)\-–/]/.test(l.slice(m[0].length))))) {
    const reste = l.slice(m[0].length);
    if (m[2] || /^\s*([:/(\-–]|$)/.test(reste)) {
      const pts = bareme(l).texte, fait = reste.replace(/(points?\)?)\s{3,}\S.{0,10}$/i, "$1");
      return [{ genre: "exercice", rang: 0, marque: /^(?:premi|deuxi|troisi|quatri|cinqui|sixi|first|second|third|fourth|fifth)/i.test(l) ? `${l[0]!.toUpperCase()}${l.slice(1, m[0].length).trim().toLowerCase()}` : `${m[1]![0]!.toUpperCase()}${m[1]!.slice(1).toLowerCase()}${m[2] ? ` ${m[2]}` : ""}`, reste: bareme(fait).texte.replace(/^[\s:.)(/\-–]+/, "").replace(/^\d+(?:[.,]\d+)?\s*(?:pts?|points?)\b\s*\)?[\s.:]*/i, "") }];
    }
  }
  return [];
}

const ENTETE = /^[ée]preuve\s*:|^s[ée]rie\s*:|\b(dur[ée]e|coef|coefficient|time allowed|ann[ée]e scolaire|[ée]preuve de|session|classe|minist[èe]re|r[ée]publique|d[ée]l[ée]gation|lyc[ée]e|coll[èe]ge|high school|d[ée]partement|paix|baccalaur[ée]at|probatoire|bepc|mock|dur[ée]e|duration|time|subject|mati[èe]re|niveau|professeur|teacher|examinat(?:ion|eur)|s[ée]quence|trimestre|trimestrielle|sommative|devoir|composition|contr[ôo]le|groupe scolaire|institut|complexe scolaire|school|college)\b/i;
const PIED = /^(pr[ée]sentation( g[ée]n[ée]rale)?|bonne chance|good luck|end( of paper)?|fin|examinateur|page \d+)\b.{0,40}$/i;
/** Verbes et tournures d'une vraie question. */
export const CONSIGNE = /\b(est demand[ée]|d[ée]cri(?:re|s|vez)|r[ée]dige[rz]?|interpr[èée]te[rz]?|calcule[rz]?|d[ée]termine[rz]?|r[ée]sou(dre|s|dez)|montre[rz]?|d[ée]montre[rz]?|justifie[rz]?|donne[rz]?|[ée]cri(re|s|vez)|[ée]nonce[rz]?|d[ée]fini(r|s|ssez)|trouve[rz]?|cite[rz]?|nomme[rz]?|[ée]tudie[rz]?|trace[rz]?|constru(ire|is|isez)|repr[ée]sente[rz]?|d[ée]velopp|factoris|simplifi|v[ée]rifie[rz]?|d[ée]dui|compl[èe]te|[ée]quilibre[rz]?|quel(le)?s?|combien|pourquoi|comment|convertir|convertis|range[rz]?|compare[rz]?|place[rz]?|explique[rz]?|[ée]value[rz]?|exprime[rz]?|pr[ée]cise[rz]?|indique[rz]?|identifie[rz]?|find|calculate|solve|show|state|define|prove|draw|sketch|write|determine|evaluate|simplify|factori[sz]e|expand|express|how (many|much|long|far)|what|which|why|explain|describe|give|name|copy|complete|balance|list|deduce|mention|suggest|effectue[rz]?|pose[rz]?|aide[rz]?|propose[rz]?|recopie[rz]?|r[ée]duire)\b/i;

export function decouper(source: string): QuestionLue[] {
  // « a) 32   b) −32   c) 64 » sur une ligne : une réponse par ligne.
  const lignes = propre(source).split("\n").map((l) => finDeLigne(l).replace(/^\s*[.·'`]\s*(?=(?:exercice|exercise|partie|part)\b|\d{1,2}\s?[).])/i, "").replace(/^\s*(\d{1,2})\s?[:,]\s+(?=[A-ZÀ-Ý]|[a-k]\s?[).])/, "$1. ").replace(/^\s*(\d{1,2})[-–]\.\s+/, "$1. ").replace(/^\s*i_i(?:_i)?(?=[.)]\s)/, (m) => m.replace(/_/g, "")).replace(/^\s*[▪•■□◦●►▶➢➤✓❖◆*]+\s*(?=(?:exercice|exercise|partie|part|probl|question|\d|[A-Z]\s?[).]))/i, "").replace(/\s*[.…_]{4,}\s*(?=(?:[\/(\[]?\s*\d|$))/, " ")).flatMap((l) => {
    const t = /^\s*a ?[-–] ?(\S.*?)\s+b ?[-–] ?(\S.*?)(?:\s+c ?[-–] ?(\S.*?))?(?:\s+d ?[-–] ?(\S.*?))?$/.exec(l); if (t) return t.slice(1).filter(Boolean).map((x, i) => `${"abcd"[i]}) ${x}`);
    const m = /^\s*(\(?)(a|i|A)([).])[-–]?\s/.exec(l); if (!m) return [l.trim()];
    const suite = m[2] === "a" ? ["b", "c", "d", "e"] : m[2] === "A" ? ["B", "C", "D", "E"] : ["ii", "iii", "iv", "v"], o: string[] = [];
    let r = l; for (const x of suite) { const k = r.search(new RegExp(`(?<=[\\s;,.])\\${m[1] || "b"}`.replace("\\b", "") + `${x}\\${m[3]}[-–]?\\s`)); if (k < 1) break; o.push(r.slice(0, k).trim()); r = r.slice(k); }
    return [...o, r.trim()];
  });
  // tableau « 1° … | … », « 2° … | … » : une ligne dont le numéro manque garde son rang
  for (let i = 2; i < lignes.length; i++) {
    const c = (l: string) => l.split(/ \| | {4,}/).length, n = (l: string) => Number(/^(\d{1,2}) ?[°º).]/.exec(l)?.[1] ?? NaN), a = lignes[i - 1]!, b = lignes[i - 2]!, l = lignes[i]!;
    if (c(l) >= 3 && c(l) === c(a) && c(a) === c(b) && n(a) === n(b) + 1 && !/^\W*\d/.test(l) && l.split(/ \| | {4,}/)[0]!.length > 20) lignes[i] = `${n(a) + 1}° ${l}`;
  }
  // « Exercice : », son numéro mal imprimé : il suit celui d'avant
  const nu = /^(exercice|exercise)(?=\s*[:/(\-–])/i, no = /^(?:exercice|exercise)\s*(\d{1,2})\b/i;
  if (lignes.filter((l) => nu.test(l) || no.test(l)).length > 1) { let k = 0; lignes.forEach((l, i) => { const m = no.exec(l); if (m) k = Number(m[1]); else if (nu.test(l)) lignes[i] = l.replace(nu, `$1 ${++k}`); }); }
  const racine: Noeud = { genre: "titre", rang: -1, marque: "", texte: "", enfants: [], prof: 0 };
  let pile: Noeud[] = [racine];
  let vuExo = false;

  const poser = (m0: Marque) => {
    // « A) 5√4   B) 4√5 » sous une question : des réponses proposées, pas une partie de l'épreuve.
    const haut = pile[pile.length - 1]!, choix = m0.genre === "MAJ" && m0.reste.length < 70 && !CONSIGNE.test(plat(m0.reste)) && ((m0.rang === 1 && /^(num|deci|alpha|alphaP|roman)$/.test(haut.genre) && haut.texte.trim()) || (haut.genre === "alpha" && /^[A-G]$/.test(haut.marque) && haut.rang === m0.rang - 1));
    const m: Marque = choix ? { ...m0, genre: "alpha" } : m0;
    const n: Noeud = { genre: m.genre, rang: m.rang, marque: m.marque, texte: "", enfants: [], prof: m.prof ?? 1 };
    // Même genre déjà ouvert : on revient à son parent si la numérotation avance ou recommence.
    let i = pile.length - 1;
    const chiffre = (g: Genre) => g === "num" || g === "deci";
    // « 2.2.1 » se range sous « 2.2 », pas à côté.
    const meme = (() => {
      if (!chiffre(m.genre)) { for (let k = pile.length - 1; k > 0; k--) if (pile[k]!.genre === m.genre) return k; return -1; }
      // « 5. » après « 4.2 » remonte jusqu'au niveau de « 4. ».
      let r = -1; for (let k = pile.length - 1; k > 0 && !["exercice", "titre", "ROMAIN", "tache"].includes(pile[k]!.genre) && !(pile[k]!.genre === "MAJ" && !chiffre(pile[k - 1]!.genre)); k--) if (chiffre(pile[k]!.genre) && pile[k]!.prof >= n.prof) r = k; return r;
    })();
    const mere = m.genre === "deci" ? (() => { for (let k = pile.length - 1; k > 0; k--) if (chiffre(pile[k]!.genre) && pile[k]!.prof < n.prof) return k; return -1; })() : -1;
    if (m.genre === "titre") i = 0;
    else if (m.genre === "exercice") { while (i > 0 && pile[i]!.genre !== "titre") i--; }
    else if (mere > meme) i = mere;
    else if (meme > 0) i = meme - 1;
    else while (i > 0 && RANG[pile[i]!.genre] >= RANG[m.genre]) i--;
    pile = pile.slice(0, i + 1);
    pile[i]!.enfants.push(n);
    pile.push(n);
  };

  for (const brute of lignes) {
    let l = brute;
    if (!l) { const n = pile[pile.length - 1]!; if (n.texte) n.texte += "\n"; continue; }
    if (PIED.test(l)) continue;
    let pris = false;
    for (let tour = 0; tour < 4; tour++) {
      const ms = lireMarque(l);
      if (!ms.length) break;
      // (i) ou i) : chiffre romain, sauf si la lettre « h » vient d'être vue.
      let m = ms[0]!;
      if (ms.length > 1) {
        const frere = [...pile].reverse().find((n) => n.genre === ms[1]!.genre);
        if (frere && frere.rang === ms[1]!.rang - 1) m = ms[1]!;
      }
      // « Exercice IV », puis « Question 1 », « Question 2 » : des questions de cet exercice
      const no = /^question (\d{1,2})$/i.exec(m.marque);
      if (no && m.genre === "exercice" && pile.some((n) => n.genre === "exercice" && !/^question/i.test(n.marque))) m = { ...m, genre: "num", rang: Number(no[1]), marque: no[1]! };
      if (m.genre === "exercice" || m.genre === "titre") vuExo = true;
      // « C- » ou « A. » au milieu d'une phrase d'en-tête, « 2 » isolé : pas un repère.
      if (m.genre === "num" && !m.reste.trim()) break;
      poser(m);
      pris = true;
      l = m.reste.trim();
      if (!l) break;
      if (m.genre === "exercice" && RUBRIQUE.test(plat(l))) { l = ""; break; } // « Exercice 1 : Vérification des savoirs » : le titre de l'exercice, pas une partie
    }
    if (!l) continue;
    if (!pris && !vuExo && pile.length === 1 && ENTETE.test(l)) continue;
    const n = pile[pile.length - 1]!;
    n.texte += (n.texte && !n.texte.endsWith("\n") ? "\n" : "") + l;
  }

  const out: QuestionLue[] = [];
  let exercice = -1;
  const aller = (n: Noeud, contexte: string[], chemin: Noeud[]) => {
    if (n.genre === "exercice") exercice++;
    let t = n.texte.trim();
    const ici = n === racine ? chemin : [...chemin, n];
    // QCM : la phrase commune est la question, a) b) c) sont les réponses proposées.
    const attend = /\b(?:est|sont|vaut|valent|[ée]gale?s? [àa])\s*:\s*$/i.test(bareme(t).texte), vraiFaux = /\b(vrai|faux|true|false)\b/.test(plat(t)), qcm = !vraiFaux && n.enfants.filter((e) => baremeDe(e.texte.trim()).points !== null).length < 2 && n.enfants.length >= 2 && n.enfants.length <= 5 && t && n.enfants.every((e) => !e.enfants.length && /^(alpha|alphaP|MAJ|roman)$/.test(e.genre) && e.texte.trim().length < 90 && !CONSIGNE.test(plat(e.texte))) && (attend || !/\b(effectu|calcul|resou|ecri[rst]|determin|donne[rz]?\b|factoris|develop|trouv|simplif|solve|find|evaluate|work out|convert|compar|range|express|write|complet|construi|trace)/.test(plat(t)) || /(choisi|bonne reponse|reponse juste|correct answer|choose)/.test(plat(t))) && (/(:|\?|…|=|est|is|\.)$/.test(bareme(t).texte) || /(choisi|bonne reponse|correct)/.test(plat(t)));
    if (qcm) {
      const b = baremeDe(t), texte = b.texte, points = b.points ?? bareme(n.enfants[n.enfants.length - 1]!.texte.trim()).points;
      out.push({ repere: repere(ici), enonce: contexte.map((x) => bareme(x).texte).join("\n").trim(), texte: `${texte}\n${n.enfants.map((e) => `${e.marque}) ${bareme(e.texte.trim()).texte.replace(/[;,.]\s*$/, "")}`).join("\n")}`, points, exercice: Math.max(0, exercice) });
      return;
    }
    if (n.enfants.length) {
      // Une question posée avant ses sous-questions reste de l'énoncé.
      const c = t ? [...contexte, t] : contexte;
      let suite = c;
      // « Définir : 0,5 × 2 pt » suivi de deux réponses à donner : 0,5 point chacune
      const part = / ?[×x*] ?(\d) ?pts?\b/i.exec(t.split("\n").pop() ?? ""), total = part ? bareme(t).points : null;
      const chacun = part && total && Number(part[1]) === n.enfants.length && n.enfants.every((e) => !e.enfants.length && baremeDe(e.texte.trim()).points === null) ? total / n.enfants.length : null;
      // « i) … ; ii) … 2 × 0,5 pt » : chaque réponse vaut un demi-point
      const der = n.enfants[n.enfants.length - 1]!, fois = /[\s([]*(\d) ?[×x*] ?(\d(?:[.,]\d{1,2})?) ?pts?\b[)\]]?\s*$/i.exec(der.texte);
      if (fois && Number(fois[1]) === n.enfants.length && n.enfants.length > 1 && n.enfants.every((e) => !e.enfants.length && (e === der || baremeDe(e.texte.trim()).points === null))) { der.texte = der.texte.slice(0, fois.index); for (const e of n.enfants) e.texte = `${e.texte.trim()} (${fois[2]} pt)`; }
      n.enfants.forEach((e, k) => {
        // Une nouvelle situation écrite sous une question annonce les questions suivantes.
        const ls = e.texte.trim().split("\n").map((x) => x.trim()).filter(Boolean), j = !e.enfants.length && k < n.enfants.length - 1 && ls.length > 1 && CONSIGNE.test(plat(ls[0]!)) ? ls.findIndex((x, i) => i > 0 && x.length > 60 && /^[A-ZÀ-Ý]/.test(x) && /[.:]$/.test(x) && !CONSIGNE.test(plat(x)) && !/^(on donne|donnees?|on prend|prendre|given|take|rappel|nb|n\.b)/.test(plat(x))) : -1;
        const neuf = j > 0 && ls.slice(j).every((x) => !CONSIGNE.test(plat(x)));
        aller(neuf ? { ...e, texte: ls.slice(0, j).join("\n") } : chacun ? { ...e, texte: `${e.texte.trim().replace(/^[\-–] ?/, "")} (${String(chacun).replace(".", ",")} pt)` } : e, suite, ici);
        if (neuf) suite = [...suite, ls.slice(j).join("\n")];
      });
      return;
    }
    if (!t || (n === racine && !CONSIGNE.test(plat(t)))) return;
    const utile = n.genre !== "exercice" && (n.genre !== "titre" || n.rang === 1) && (n.genre !== "MAJ" || (chemin[chemin.length - 1]?.genre === "exercice" && (chemin[chemin.length - 1]!.enfants.length > 1 || /\?/.test(t)))) && n.genre !== "ROMAIN";
    if (!utile && !CONSIGNE.test(plat(t))) return;
    const rep = repere(ici);
    // une situation, puis une seule consigne à puce : la situation est l'énoncé
    const lt = t.split("\n"), puce = lt.findIndex((l) => /^[\-–•]\s*[A-ZÀ-Ý]/.test(l));
    if (puce > 0 && lt.filter((l) => /^[\-–•]\s*\S/.test(l)).length === 1 && !lt.slice(0, puce).some((l) => CONSIGNE.test(plat(l))) && CONSIGNE.test(plat(lt.slice(puce).join(" "))) && lt.slice(0, puce).join(" ").length > 60) { contexte = [...contexte, lt.slice(0, puce).join("\n")]; t = lt.slice(puce).join("\n").replace(/^[\-–•]\s*/, ""); }
    const parts = morceaux(t);
    for (const [k, p] of parts.entries()) {
      const { texte, points } = baremeDe(p);
      if (!texte) continue;
      out.push({ repere: parts.length > 1 ? `${rep} (${k + 1})` : rep, enonce: contexte.map((x) => bareme(x).texte).join("\n").trim(), texte: texte.replace(/\s*[;.]?\s*$/, (x) => (x.includes(".") ? "." : "")), points, exercice: Math.max(0, exercice) });
    }
  };
  aller(racine, [], []);
  // « 1°) : 0,75 pt ; 2°) : 0,75 pt ; 3°) : 0,5 pt » dans la consigne : le barème de chaque question
  for (const q of out) if (q.points === null) {
    const no = /(\d{1,2})\.$/.exec(q.repere)?.[1], l = no && [...q.enonce.matchAll(/(?:^|[\s;,(])(\d{1,2}) ?[°º]? ?[).]? ?: ?(\d{1,2}(?:[.,]\d{1,2})?) ?pts?\b/gi)];
    if (l && l.length >= 2) q.points = Number(l.filter((x) => x[1] === no).pop()?.[2]!.replace(",", ".") ?? NaN) || null;
  }
  return out;
}

/** Une question faite d'une consigne puis d'expressions « A = … », « B = … » compte pour plusieurs. */
function morceaux(t: string): string[] {
  const ls = t.split("\n").map((x) => x.trim()).filter(Boolean);
  const nommees = ls.filter((l) => /^[A-Z]\s*=\s*\S/.test(l));
  // « Résoudre les équations : » puis une équation par tiret.
  const tirets = ls.slice(1).filter((l) => /^[\-–•*]\s+\S/.test(l));
  // un barème par tiret : une question par tiret
  if (tirets.length >= 2 && tirets.every((l) => bareme(l).points !== null)) { const k = ls.findIndex((l) => l === tirets[0]); return tirets.map((x) => `${ls.slice(0, k).join("\n")}\n${x.replace(/^[\-–•*]\s+/, "")}`.trim()); }
  if (tirets.length >= 2 && tirets.length === ls.length - 1 && /:$/.test(ls[0]!) && !(tirets.slice(0, -1).every((l) => bareme(l).points === null) && bareme(ls[ls.length - 1]!).points !== null)) return tirets.map((x) => `${ls[0]} ${x.replace(/^[\-–•*]\s+/, "")}`);
  if (nommees.length >= 2 && nommees.length === ls.length - 1 && /:$/.test(ls[0]!)) return nommees.map((x) => `${ls[0]} ${x}`);
  // Deux ordres à la suite, chacun sur sa ligne : deux questions.
  if (ls.length >= 2 && ls.length <= 6 && ls.slice(0, -1).every((l) => /[.;?:]$|pts?\)?$/.test(l)) && ls.every((l) => /^(calcul|determin|resou|montr|demontr|trouv|trac|constru|etudi|factoris|develop|simplifi|verifi|dedui|en deduire|ecri|donn|find|calculate|solve|show|hence|state|write|draw|describe|explain)/.test(plat(l)))) return ls;
  return [ls.join("\n")];
}

function repere(chemin: Noeud[]): string {
  const titre = chemin.filter((n) => n.genre === "exercice" || n.genre === "tache" || (n.genre === "titre" && n.rang === 0)).map((n) => n.marque.replace(/\s*[:(/].*$/, "").trim());
  const tete = titre.length ? titre[titre.length - 1]! : "";
  const suite = chemin.filter((n) => !["exercice", "titre", "tache"].includes(n.genre)).map((n) => (n.genre === "alpha" || n.genre === "alphaP" || n.genre === "roman" ? `${n.marque})` : n.genre === "deci" ? n.marque : `${n.marque}.`));
  // 2.1 dit déjà 2 : on ne répète pas.
  const nette = suite.filter((s, i) => !(suite[i + 1] && suite[i + 1]!.startsWith(s) && /^\d/.test(s)));
  return [tete, nette.join(" ")].filter(Boolean).join(", ");
}
