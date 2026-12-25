import { check, done, get, post, text } from "./lib.mjs";

// Physique et chimie : chaque jeu de quatre classes s'ouvre sur un plateau à manipuler, dans la bonne langue, sans la réponse.
const PLATEAU = /data-jeu="(etiquettes|appareils|experience|fleches|graphique|angle|onde|optique|levier|niveaux|cases|equation|compteurs|molecule|tableau|circuit|logique|coups|barres|droite)"/;
const form = (code) => (f) => f.includes(`value="${code}"`);
const seen = new Set();
for (const [who, prefix, lang, least] of [["labo.4e", "jeux-quatrieme-pct-", "fr", 25], ["labo.form2", "jeux-form-2-", "en", 55], ["labo.tlec", "jeux-terminale-", "fr", 50], ["labo.usixth", "jeux-upper-sixth-", "en", 150]]) {
  const r = await get("/eleve/jeux", who);
  const codes = [...new Set([...r.html.matchAll(/value="(jeux-[a-z0-9-]+)"/g)].map((m) => m[1]))].filter((c) => c.startsWith(prefix) && /-(phy|chi|pct)-/.test(c));
  let opened = 0, boards = 0, leaks = 0, mixed = 0;
  await Promise.all(Array.from({ length: 4 }, async (_, w) => {
    for (const c of codes.filter((_, i) => i % 4 === w)) {
      const o = await post("/eleve/jeux", who, form(c), { level: "1" }), p = o.status === 303 ? await get(o.loc, who) : { status: 0, html: "" };
      if (p.status !== 200) { console.log("   ", c, o.status, o.loc, p.status); continue; }
      opened++;
      const m = PLATEAU.exec(p.html), order = /\\?"input\\?":\\?"order\\?"/.test(p.html);
      if (m) { boards++; seen.add(m[1]); } else if (order) boards++; else console.log("    sans plateau :", c);
      if (/\\?"(expected|why|pit|tol|checks|also|answerSpec|seed)\\?":/.test(p.html)) { leaks++; console.log("    fuite :", c); }
      if (lang === "en" && /\b(Glisse|Règle|Touche|Choisis|Trace|Pose|Associe|Remets)\b/.test(text(p.html))) { mixed++; console.log("    français :", c); }
    }
  }));
  check(`${who} : ses ${codes.length} jeux de sciences s'ouvrent`, opened === codes.length && codes.length >= least, `${opened}/${codes.length}`);
  check(`${who} : tous à manipuler`, boards === codes.length, `${boards}/${codes.length}`);
  check(`${who} : aucune page ne contient la réponse`, leaks === 0, String(leaks));
  check(`${who} : une seule langue`, mixed === 0, String(mixed));
}
check(`plateaux rencontrés : ${[...seen].join(", ")}`, seen.size >= 14, String(seen.size));
await done("09 sciences");
