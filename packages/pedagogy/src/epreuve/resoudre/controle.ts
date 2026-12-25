/**
 * Contrôle d'une réponse avant de la montrer. Un corrigé faux donné comme sûr
 * trompe l'élève : au moindre désaccord, P2 garde la réponse pour lui et montre
 * la méthode et un exemple proche.
 */
import type { Corrige } from "../extraire";
import { canon, plat } from "../texte";

const HAUT = "⁰¹²³⁴⁵⁶⁷⁸⁹⁻", BAS = "0123456789-";
/** Nombres d'un texte, puissances de dix comprises : « 2,5 × 10⁻³ » donne 0,0025 et 2,5. */
function nombres(t: string): number[] {
  const x = t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => `^${[...m].map((c) => BAS[HAUT.indexOf(c)]).join("")}`).replace(/[−–]/g, "-").replace(/(\d)[ \u202f\u00a0](?=\d{3}(?!\d))/g, "$1").replace(/_\(?[\w+-]+\)?/g, " ");
  const o: number[] = [];
  for (const m of x.matchAll(/(?<![\w.,^])(\d+(?:[.,]\d+)?)(?:\s*[×x·*]\s*10\^\(?(-?\d+)\)?)?/g)) { const v = Number(m[1]!.replace(",", ".")); o.push(v); if (m[2]) o.push(v * 10 ** Number(m[2])); }
  for (const m of x.matchAll(/(?<![×x·*]\s*)(?<!\d)10\^\(?(-?\d+)\)?/g)) o.push(10 ** Number(m[1]));
  for (const m of x.matchAll(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/g)) o.push(Number(m[1]!.replace(",", ".")) / Number(m[2]!.replace(",", ".")));
  return o.filter(Number.isFinite);
}
const proche = (a: number, b: number) => Math.abs(a - b) <= 1e-3 * Math.max(Math.abs(a), Math.abs(b), 1e-300);
/** Une donnée et ses écritures usuelles : changement d'unité, pourcentage, coefficient d'évolution. */
const formes = (v: number): number[] => [...Array.from({ length: 19 }, (_, k) => v * 10 ** (k - 9)), v * 60, v / 60, v * 3600, v / 3600, v / 3.6, v * 3.6, 1 + v / 100, 1 - v / 100, 180 - v, 90 - v, v + 273, v + 273.15, v * v, v * 7.3];

const MESURE = /(?<![\w.,^])(\d[\d ]*(?:[.,]\d+)?)(?:\s*[×x·]\s*10\^\(?(-?\d+)\)?)?\s*(?:%|°|fcfa\b|francs?\b|f\b|(?:k|m|c|d|µ|n|h)?(?:m|g|l|w|v|a|j|n|pa|hz|c|f|h|t)(?:\/|\b)|s\b|min\b|h\b|kwh|ω|ohms?|mol|heures?|hours?|minutes?|secondes?|seconds?|jours?|days?|ans?\b|years?|mois|months?|tr\/|litres?|metres?|kilo)/g;

/** Données écrites dans la question elle-même, sans les consignes d'arrondi, les rappels de constantes et les numéros. */
function donnees(question: string): number[] {
  const t = plat(question)
    .replace(/\((?:[^()]*(?:on (?:prendra|donne|rappelle)|prendre|take|give your answer|arrond|pts?\b|marks?)[^()]*)\)/g, " ")
    .replace(/(?:on (?:prendra|donne|rappelle)|prendre|donnees?|take|given|rappel)\b[^.;]*(?:[.;](?!\d)|$)/g, " ")
    .replace(/(?:a|au|to|correct to|arrondi\w*(?: a| au)?|pres)\s+(?:\d+ (?:decimal places?|d\.?p|significant figures?|s\.?f|chiffres?)|10\^\(?-?\d+\)?|0[.,]0*1)(?:\s*pres)?/g, " ").replace(/\d+[.,]?\d*\s*(?:cm|m|mm|km|°|kg|g|%)?\s*pres\b/g, " ")
    .replace(/(?:question|exercice|exercise|partie|part|figure|formule|consigne|tache|cas|tableau|etape|solution|machine|montage)s?\s*(?:n ?°? ?)?\d+/g, " ").replace(/\b\d+ ?(?:e|er|ere|eme|ieme|st|nd|rd|th|nde|ndes)\b/g, " ").replace(/(?<![\d.,])(?:19|20)\d\d\b(?!\s*(?:f|fcfa|j|w|v|kg|g|m|km|n|l)\b)/g, " ").replace(/\b[a-z]_?\(?\d{1,2}\)?(?![\d.,])/g, " ").replace(/\^\(?-?\w+\)?/g, " ").replace(/(?<![\d.,])(?:0|1|2|10|100)\b(?![.,]\d)/g, " ");
  // Seules les mesures comptent (« 5,4 g », « 8 % ») : les coefficients d'une expression n'ont pas à être recopiés dans les étapes.
  return [...t.matchAll(MESURE)].flatMap((m) => nombres(m[0]).slice(0, m[2] ? 2 : 1).slice(m[2] ? 1 : 0));
}

/** Toutes les données de la question servent-elles dans la résolution ? */
export function donneesUtilisees(c: Corrige, question: string): boolean {
  const vus = nombres(canon(`${c.reponse}\n${c.etapes.join("\n")}`));
  return donnees(question).every((v) => formes(v).some((x) => vus.some((y) => proche(x, y))));
}

const valeurFinale = (r: string): { v: number[]; u: string } => {
  const x = r.split(/→|:/).pop()!, m = /(?<=[\d⁰¹²³⁴⁵⁶⁷⁸⁹]\s?)([a-zA-Zµ°Ω%][\wµ°Ω%/·.⁻¹²³]*)\s*$/.exec(x.trim());
  return { v: nombres(canon(x)), u: m?.[1] ?? "" };
};
/** Un second calcul donne-t-il un autre résultat, dans la même unité ? */
export function contredit(a: Corrige, b: Corrige): boolean {
  const x = valeurFinale(a.reponse), y = valeurFinale(b.reponse);
  // Deux écritures d'une même expression ne se comparent pas chiffre à chiffre.
  if (!x.v.length || !y.v.length || x.u !== y.u || /[a-z]\(x\)|e\^|√.*x/.test(a.reponse + b.reponse)) return false;
  const petit = x.v.length <= y.v.length ? x.v : y.v, grand = petit === x.v ? y.v : x.v;
  return !petit.every((p) => grand.some((g) => Math.abs(p - g) <= 0.02 * Math.max(Math.abs(p), Math.abs(g))));
}

/** L'unité trouvée doit être celle de la grandeur demandée. */
const ENERGIE = /^(k|M|m)?J$|^(k|M)?Wh$|^(k|M|G)?eV$/;
const DEMANDES: readonly (readonly [RegExp, RegExp])[] = [
  [/volume(?! molaire| massique)/, /^(m?L|cL|dL|m³|dm³|cm³|mm³|litres?)$/], [/masse(?! molaire| volumique| atomique)|mass\b(?! number)/, /^(g|kg|mg|t|tonnes?|u|µg)$/], [/masse molaire|molar mass/, /^g\/mol$/], [/concentration massique/, /^(g\/L|kg\/m³|mg\/L|g\/dm³)$/], [/concentration/, /^(m?mol\/(?:L|dm³)|g\/L|g\/dm³)$/], [/quantite de matiere|nombre de moles|number of moles/, /^m?mol$/],
  [/aire|area|surface|superficie/, /^(m²|cm²|dm²|mm²|km²|ha|a)$/], [/temperature/, /^(°C|K)$/], [/resistance|impedance/, /^(k?Ω|MΩ|ohms?)$/], [/frequence|frequency/, /^(k|M|G|T)?Hz$/], [/longueur d'onde|wavelength|interfrange/, /^(m|cm|nm|µm|mm|km)$/],
  [/duree|temps(?! de demi)|combien de temps|how long|periode|period/, /^(s|min|h|ms|µs|j|jours?|days?|ans|years?|heures?|minutes?|hours?|mois|semaines?)$/], [/acceleration|deceleration/, /^(m\/s²|rad\/s²|m·s⁻²|g)$/], [/vitesse(?! angulaire| de rotation| (?:moyenne )?de (?:disparition|formation|reaction))|speed|velocity|celerite/, /^(m\/s|km\/h|cm\/s|km\/s)$/],
  [/puissance(?! de)|power/, /^(k|M|m)?W$/], [/(?:montant|prix|cout|depense|recette|benefice|somme (?:totale )?(?:a|que)|cost|price)/, /^(F|FCFA|francs?)$/], [/energie(?! cinetique moyenne)|travail|chaleur(?! massique| latente)|quantite de chaleur|energy|work|heat/, ENERGIE], [/intensite (?:du |efficace )?(?:courant)?|courant|current/, /^(m|µ|k)?A$|^m?N$|^N\/kg$|^m?T$|^V\/m$/], [/tension(?! de la corde| du fil)|force electromotrice|voltage|potential difference/, /^(m|k)?V$/], [/force(?! electromotrice)|poids|weight/, /^(m|k)?N$/], [/pression|pressure/, /^(k|h|M)?Pa$|^bars?$|^atm$|^cmHg$|^mmHg$/], [/vergence/, /^(δ|dioptries?)$/],
];
/** Ce que la réponse doit contenir pour certaines demandes, où que la demande soit dans la question. */
const FORMES: readonly (readonly [RegExp, RegExp])[] = [
  [/(?:a|vers) quelle heure|at what time|a quel moment de la journee/, /\d ?h(?:\b| )|\d:\d\d/], [/(?:ecriture|notation) scientifique|standard form|scientific notation/, /10[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/], [/(?:forme|sous forme) d'une (?:seule )?puissance/, /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/],
  [/^(?:quelle est |calculer |determiner |trouver )?(?:la |the )?(?:distance focale|focal length)/, /f/], [/\bpka\b/, /pKa/], [/^(?:.*[.;] )?(?:calculer|determiner|trouver|quelle est|find|calculate)\s+(?:la |the )?(?:diminution de |variation de |perte de |decrease in |loss of )?mass?e?\b(?! molaire| volumique| molar)/, /\d ?(?:k|m|µ)?g\b|\d ?t\b|\bu\b|moyenne|mean/], [/mesure (?:en degres )?(?:principale )?de l'angle(?! au centre en rad)|angle[^.;]{0,30}en degres/, /°|π|rad/], [/equation (?:cartesienne|reduite)|equation of the (?:line|circle)/, /=/], [/^(?:determiner |donner |calculer |trouver |find )?(?:les |the )?coordo?n/, /[;,]/],
];
/** Au-delà, l'unité serait mal choisie ou la donnée mal lue : « 80 000 mm » pour un interfrange. */
const PLAFOND: Record<string, number> = { mm: 1e4, cm: 1e5, nm: 1e5, g: 1e6, mL: 1e5, "cm³": 1e8, "°C": 6e3, "m/s": 3.01e8, "km/h": 2e5, "%": 1e4, mA: 1e5, "mg": 1e7 };
const UNITE_FIN = /(?<=[\d⁰¹²³⁴⁵⁶⁷⁸⁹]\s)([a-zA-Zµ°Ω%][a-zA-Zµ°Ω²³⁻¹\/().·]*)$/;
const TETE = /^(?:en deduire |deduire |hence |then )?(?:pendant |for )?(?:calcule[rz]?|determine[rz]?|trouve[rz]?|quel(?:le)?s?(?: est| sera| sont)?|find|calculate|work out|what(?: is| was)?|donne[rz]?|how long|combien de temps)?(?:,? (?:en|in) [a-z^0-9/]+,?)? ?(?:la |le |l'|les |son |sa |the |a |its |his |her |their )?([a-z' ]{4,40})/;
/** La réponse est-elle du genre demandé : bonne unité, bonne lettre, probabilité entre 0 et 1 ? */
export function duBonGenre(c: Corrige, q: string, enonce = ""): boolean {
  if (FORMES.some(([re, att]) => re.test(q) && !att.test(c.reponse))) return false;
  // « Démontrer que… » : un calcul qui dit non a mal lu les données. « A-t-il raison ? » demande un avis, pas un nombre.
  if (/^(?:en deduire |deduire |puis )?(?:de|)?(?:montrer|montre|justifier|justifie|verifier|verifie|prouver|show|prove|verify)[a-z]* (?:que|that)/.test(q) && /^(?:non|no)\b/.test(c.reponse)) return false;
  if (/(a-t-(?:il|elle|on) raison|is (?:he|she|it) (?:right|correct)|vrai ou faux|true or false)/.test(q) && !/^(?:oui|non|vrai|faux|yes|no|true|false)\b/i.test(c.reponse)) return false;
  // La vitesse après un choc ne répond qu'à une question qui parle de ce choc.
  if (c.competence === "p-choc-vitesse" && !/(choc|ensemble|apres|collision|systeme|common|commune|repart|recul|heurt|accroch|impact)/.test(q)) return false;
  // Équation différentielle : si une condition est donnée, la constante doit être calculée.
  if (c.competence === "equa-diff" && /\bC(?:e|os)?\b|[AB](?:e|x| |cos|sin)/.test(c.reponse) && /(prend la valeur|telle que|verifi\w+ |such that|condition|\( ?0 ?\) ?=)/.test(q)) return false;
  // « Au moins un » demande de compter le contraire ou d'additionner des cas.
  if (/(au moins|au plus|at least|at most)/.test(q) && /combien|nombre|how many|probab/.test(q) && c.etapes.length && !/−|\+|contraire|complement|none/.test(c.etapes.join(" "))) return false;
  // « Remplie aux trois quarts » : la fraction doit servir quand on demande ce que contient le récipient.
  if (/(rempli|plein|filled|full)\w*[^.;]{0,20}(trois quarts|tiers|moitie|quart|three quarters|half|third)/.test(`${enonce} ${q}`) && /(quantite|volume|litres?|capacity|combien de)/.test(q) && !/[34]\s*[/÷]\s*4|[12]\s*[/÷]\s*3|[/÷]\s*[234]\b|0,(?:75|5|25)/.test(c.etapes.join(" "))) return false;
  // Changement d'état : la chaleur sensible seule n'est pas toute la chaleur.
  if (c.competence === "t-calorimetrie" && /(latent|fusion|vaporis)/.test(enonce) && /(total|gel|glace|freez|frozen|ice|fond|solid)/.test(q) && !/[lL][fv]?\b.*[×=]|latent/.test(c.etapes.join(" "))) return false;
  const r = c.reponse.split(" ; ")[0]!.trim(), u = UNITE_FIN.exec(r)?.[1], m = TETE.exec(q)?.[1] ?? "";
  // « y = 2 » ne répond qu'à une question qui parle de y.
  const lettre = /^([a-zA-Z]) = [−-]?\d[\d ,.]*$/.exec(r)?.[1]; if (lettre && !new RegExp(`(?<![a-z])${lettre.toLowerCase()}(?![a-z])`).test(q)) return false;
  if (/^(?:le )?pourcentage|^percentage|^(?:le )?taux d'(?:evolution|augment|interet)/.test(m) && !/%/.test(c.reponse)) return false;
  if (/^probab/.test(m)) { const v = nombres(canon(c.reponse.split(/=|≈/).pop()!)); if (!/%/.test(c.reponse) && v.some((x) => x > 1) && !/\//.test(c.reponse)) return false; }
  if (/^equations?[- ]bilan|^balanced (?:chemical )?equation/.test(m) && !/→|⇌/.test(c.reponse)) return false;
  if (!u) return true;
  const val = nombres(canon(r.split(/[=≈]/).pop()!)), max = val.length ? Math.max(...val) : 0;
  if (max > (PLAFOND[u] ?? Infinity) || (u === "m/s" && max > 5e4 && !/(lumiere|light|electron|proton|particule|ion|satellite|planete|celerite|photo)/.test(`${q} ${enonce}`))) return false;
  const d = DEMANDES.find(([re]) => new RegExp(`^(?:${re.source})`).test(m)); return !d || d[1].test(u);
}
