/** Noms de matières qui tiennent sur une étiquette de décor. Les autres sont déjà courts. */
const SHORT: Record<string, readonly [fr: string, en: string]> = {
  MATH: ["Maths", "Maths"], LANGUE_FRANCAISE: ["Français", "French"], ANGLAIS: ["Anglais", "English"], ENGLISH_LANGUAGE: ["Anglais", "English"], FRENCH: ["Français", "French"], ECM: ["Citoyenneté", "Citizenship"], CITIZENSHIP: ["Citoyenneté", "Citizenship"],
  SCIENCES: ["Sciences", "Science"], EPS: ["Sport", "Sport"], ICT: ["Informatique", "ICT"], CULTURES_NATIONALES: ["Cultures", "Cultures"], EDUCATION_ARTISTIQUE: ["Arts", "Arts"], HISTOIRE_GEOGRAPHIE: ["Histoire-géo", "Hist. and Geo."], PCT: ["Physique-chimie", "Physics-Chem."], SVTEEHB: ["SVT", "Life Sciences"],
  COMPUTER_SCIENCE: ["Informatique", "Computing"], ADD_MATH: ["Maths plus", "Add. Maths"], FURTHER_MATH: ["Maths plus", "Further Maths"], PURE_MATH: ["Maths pures", "Pure Maths"], PURE_MATH_MECH: ["Maths, méca", "Maths, mech."], PURE_MATH_STAT: ["Maths, stats", "Maths, stats"], LITERATURE_ENGLISH: ["Littérature", "Literature"], LITTERATURE: ["Littérature", "Literature"],
};
/** Nom à afficher dans une liste : le nom officiel, sauf s'il déborde (« Anglais » plutôt que « Anglais (sous-système francophone) »). */
export const listSubject = (s: { code?: string; name: string; nameEn: string | null }, locale: string) => { const full = locale === "en" ? s.nameEn ?? s.name : s.name; return full.length > 30 && s.code ? shortSubject(s.code, full, locale === "en" ? "en" : "fr") : full; };
export const shortSubject = (code: string, name: string, lang: "fr" | "en" = "fr") => SHORT[code]?.[lang === "en" ? 1 : 0] ?? name;
