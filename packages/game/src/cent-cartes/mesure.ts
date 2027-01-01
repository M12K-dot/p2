/** Largeurs des lettres d'Andika gras, en centièmes de la taille : de quoi couper un texte sans navigateur, et sans jamais le tronquer. */
const T = "!38\"53#61%76&66'31(42)42*51+59,32-44.35/53:35;35<59=59>59?53@85A73B68C68D73E59F59G72H74I51J50K70L55M91N75O73P62Q75R67S61T62U73V72W104X67Y67Z61[42]42_63|34a61b59c50d62e54f39g58h60i31j33k56l31m86n61o57p60q59r49s51t43u61v54w77x58y54z52«64»64·37°35×59÷59²41³41½84œ88æ87…81–54—87−59’38“64”62→68←68≥68≤68≠68√68";
const LARGE = new Map<string, number>([[" ", 28], ["\u00a0", 28], ["\u202f", 20]]); for (const m of T.matchAll(/(\D)(\d+)/gu)) LARGE.set(m[1]!, Number(m[2])); for (let i = 0; i < 10; i++) LARGE.set(String(i), 61);
const lettre = (c: string): number => LARGE.get(c) ?? LARGE.get(c.normalize("NFD")[0]!) ?? (/[\u2070-\u209c\u1d2c-\u1dbf\u02b0-\u02ff]/.test(c) ? 42 : 76);
export const largeur = (t: string, taille: number): number => { let n = 0; for (const c of t) n += lettre(c); return (n * taille) / 100; };

const HAUT: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻", "−": "⁻", "+": "⁺", n: "ⁿ", x: "ˣ", m: "ᵐ", a: "ᵃ", b: "ᵇ", p: "ᵖ", k: "ᵏ", "(": "⁽", ")": "⁾", "=": "⁼" };
/** « 3^8 » s'écrit 3⁸ sur une carte. Un exposant qu'on ne sait pas écrire petit reste tel quel. */
export const exposants = (t: string) => t.replace(/\^(\([^()]*\)|[−-]?[\p{L}\d]+)/gu, (tout, e: string) => { const s = e.startsWith("(") ? e.slice(1, -1).replace(/ /g, "") : e; return [...s].every((c) => HAUT[c]) ? [...s].map((c) => HAUT[c]).join("") : tout; });

/** Coupe un texte en lignes de `max` pixels. Un mot trop long se coupe après un tiret ou une barre, sinon au milieu. */
export function coupe(t: string, taille: number, max: number): string[] {
  const out: string[] = []; let ligne = "";
  const pose = (m: string, colle = false) => { const e = ligne ? ligne + (colle ? "" : " ") + m : m; if (largeur(e, taille) <= max) ligne = e; else { if (ligne) out.push(ligne); ligne = m; } };
  for (const mot of exposants(t).split(/[ \n]+/).filter(Boolean)) {
    if (largeur(mot, taille) <= max) { pose(mot); continue; }
    let premier = true; for (const bout of mot.split(/(?<=[-–/=@.])/)) { if (largeur(bout, taille) <= max) { pose(bout, !premier); premier = false; continue; } let r = bout; while (r) { let n = r.length; while (n > 1 && largeur(r.slice(0, n), taille) > max - taille * 0.3) n--; const fin = n >= r.length; pose(fin ? r : `${r.slice(0, n)}`, !premier); premier = false; r = r.slice(n); } }
  }
  if (ligne) out.push(ligne); return out;
}
