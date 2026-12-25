import { check, done, get, post, text } from "./lib.mjs";

// Jeux de manipulation du lycée : chaque partie s'ouvre sur un vrai plateau, sans la réponse
const form = (code) => (f) => f.includes(`value="${code}"`);
const PLATEAU = /data-jeu="(courbe|droite|cercle|barres)"/;
for (const [who, prefix, lang] of [["jeux.seconde", "jeux-seconde-", "fr"], ["jeux.lsixth", "jeux-lower-sixth-", "en"]]) {
  const r = await get("/eleve/jeux", who);
  check(`${who} : arène de sa classe`, r.status === 200 && r.html.includes(`<html lang="${lang}"`), String(r.status));
  const codes = [...new Set([...r.html.matchAll(/value="(jeux-[a-z0-9-]+)"/g)].map((m) => m[1]))].filter((c) => c.startsWith(prefix) && !/-(phy|chi)-/.test(c));
  let boards = 0, opened = 0, leaks = 0;
  const kinds = new Set();
  for (const c of codes) {
    const o = await post("/eleve/jeux", who, form(c), { level: "1" });
    if (o.status !== 303) { console.log("   ", c, o.status, o.loc); continue; }
    const p = await get(o.loc, who);
    if (p.status !== 200) { console.log("   ", c, p.status); continue; }
    opened++;
    const m = PLATEAU.exec(p.html);
    if (m) { boards++; kinds.add(m[1]); }
    if (/\\?"(expected|target|coeffs|given|answerSpec|seed)\\?":/.test(p.html)) leaks++;
  }
  check(`${who} : ${codes.length} jeux s'ouvrent`, opened === codes.length && codes.length > 10, `${opened}/${codes.length}`);
  check(`${who} : jeux de l'atelier sur un plateau (${[...kinds].join(", ")})`, boards >= 5 && kinds.size >= 3, String(boards));
  check(`${who} : aucune page ne contient la réponse ni la graine`, leaks === 0, String(leaks));
}
// le texte d'aide du plateau est dans la langue de la classe
const en = await get("/eleve/jeux", "jeux.lsixth");
const code = [...en.html.matchAll(/value="(jeux-lower-sixth-differentiation-3)"/g)][0]?.[1];
const o = await post("/eleve/jeux", "jeux.lsixth", form(code), { level: "1" }), p = await get(o.loc, "jeux.lsixth");
check("tangente en anglais : plateau, consigne, aucun mot français", p.status === 200 && text(p.html).includes("Turn the line about A") && text(p.html).includes("Drag the handles") && !text(p.html).includes("Fais glisser"), String(p.status));
await done("08 manipulation");
