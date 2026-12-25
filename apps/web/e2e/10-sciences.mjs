import { check, done, gamePages, get, post, text } from "./lib.mjs";

// Physique et chimie : chaque jeu de quatre classes s'ouvre sur un plateau à manipuler, dans la bonne langue, sans la réponse.
const PLATEAU = /data-jeu="(etiquettes|appareils|experience|fleches|graphique|angle|onde|optique|levier|niveaux|cases|equation|compteurs|molecule|tableau|circuit|logique|coups|barres|droite)"/;
const SCIENCE = /-(phy|chi|pct)-/;
const form = (code) => (f) => f.includes(`value="${code}"`);
const seen = new Set();
for (const [who, prefix, lang, least] of [["labo.4e", "jeux-quatrieme-", "fr", 25], ["labo.form2", "jeux-form-2-", "en", 55], ["labo.tlec", "jeux-terminale-", "fr", 50], ["labo.usixth", "jeux-upper-sixth-", "en", 150]]) {
  const t0 = Date.now(); await get("/eleve/jeux", who); const ms = Date.now() - t0;
  check(`${who} : page des jeux en ${ms} ms`, ms < 2000, String(ms));
  const { of, pages } = await gamePages(who), all = Object.keys(of).filter((c) => SCIENCE.test(c)), codes = all.filter((c) => c.startsWith(prefix));
  check(`${who} : aucun jeu d'une autre classe`, all.length === codes.length, String(all.length - codes.length));
  const top = pages.filter((p) => p.url.startsWith("/eleve/chapitre/")).sort((a, b) => b.codes.length - a.codes.length)[0], long = top.codes.length;
  for (const [quoi, url] of [["la plus longue page de jeux", top.url], ["la page de ce chapitre", top.url.replace(/\/jeux$/, "")]]) { const t = Date.now(), p = await get(url, who), d = Date.now() - t; check(`${who} : ${quoi} en ${d} ms, ${Math.round(p.html.length / 1024)} Ko`, p.status === 200 && d < 2000 && p.html.length < 600_000, `${p.status} ${d}`); }
  let opened = 0, boards = 0, leaks = 0, mixed = 0;
  await Promise.all(Array.from({ length: 4 }, async (_, w) => {
    for (const c of codes.filter((_, i) => i % 4 === w)) {
      const o = await post(of[c], who, form(c), { level: "1" }), p = o.status === 303 ? await get(o.loc, who) : { status: 0, html: "" };
      if (p.status !== 200) { console.log("   ", c, o.status, o.loc, p.status); continue; }
      opened++;
      const m = PLATEAU.exec(p.html), order = /\\?"input\\?":\\?"order\\?"/.test(p.html);
      if (m) { boards++; seen.add(m[1]); } else if (order) boards++; else console.log("    sans plateau :", c);
      if (/\\?"(expected|why|pit|tol|checks|also|answerSpec|seed)\\?":/.test(p.html)) { leaks++; console.log("    fuite :", c); }
      if (lang === "en" && /\b(Glisse|Règle|Touche|Choisis|Trace|Pose|Associe|Remets)\b/.test(text(p.html).replace(/Trace the/g, ""))) { mixed++; console.log("    français :", c); }
    }
  }));
  check(`${who} : ses ${codes.length} jeux de sciences s'ouvrent (au plus ${long} par page)`, opened === codes.length && codes.length >= least, `${opened}/${codes.length}`);
  check(`${who} : tous à manipuler`, boards === codes.length, `${boards}/${codes.length}`);
  check(`${who} : aucune page ne contient la réponse`, leaks === 0, String(leaks));
  check(`${who} : une seule langue`, mixed === 0, String(mixed));
}
check(`plateaux rencontrés : ${[...seen].join(", ")}`, seen.size >= 14, String(seen.size));
await done("10 sciences");
