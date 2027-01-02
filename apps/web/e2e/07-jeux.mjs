// Jeux de classe : accueil, arène, ouverture d'une partie, niveau fermé, autre classe, autre élève, anglais.
import { check, done, gamePages, get, post, q, text } from "./lib.mjs";

// relecture d'un boss de classe : le relecteur voit les jeux et leurs questions
const [b] = await q("select c.id from chapters c join academic_levels l on l.id = c.academic_level_id where c.slug = 'jeux-boss' and l.code = 'CM2'");
let r = await get(`/admin/contenu/${b.id}`, "e2e.admin"); check("aperçu d'un boss : jeu et questions", r.status === 200 && text(r.html).includes("Questions propres aux jeux (21)") && r.html.includes("Le Sage du baobab"), String(r.status));
r = await get("/"); check("accueil : classes et jeux réels", r.status === 200 && /\d+ jeux, 16 classes/.test(text(r.html)) && r.html.includes("Upper Sixth"), text(r.html).match(/\d+ jeux[^<]*/)?.[0]);
r = await get("/eleve/jeux"); check("arène sans session → connexion", r.status === 307 && r.loc.endsWith("/connexion"), `${r.status} ${r.loc}`);
r = await get("/eleve/jeux", "jeux.cm2");
const cm2 = await gamePages("jeux.cm2"), tuiles = Object.keys(cm2.of), vrais = (l) => l.filter((c) => !/-(memo|defis|situ|cep|sci|fra|his|geo|ecm|ang|tic|art|eps|cul|svt|inf|phl|eng|fre|civ|bio|eco|len)-/.test(c));
check("arène de CM2 : les 16 jeux du programme, les jeux de mémo et de méthode, boss fermé", r.status === 200 && vrais(tuiles).length === 16 && tuiles.includes("jeux-cm2-memo-1") && tuiles.includes("jeux-cm2-defis-1") && r.html.includes("Le Sage du baobab") && /0 \/ \d+ jeux gagnés/.test(text(r.html)), `${r.status} ${vrais(tuiles).length}`);
check("deux matières au CM2 : on choisit d'abord la matière, aucun exercice", cm2.pages[0].codes.length === 0 && r.html.includes("matiere=MATH") && r.html.includes("matiere=SCIENCES") && !r.html.includes('id="lecon-jeux-'));
r = await get("/eleve/jeux?matiere=MATH", "jeux.cm2"); check("maths du CM2 : quatre leçons d'avant, puis sept chapitres du CEP", r.html.includes("Choisis ta leçon") && (r.html.match(/id="lecon-jeux-/g) ?? []).length === 11 && (r.html.match(/id="lecon-jeux-cep-/g) ?? []).length === 7 && r.html.includes("Le Jury du CEP"));
r = await get("/eleve/jeux?matiere=SCIENCES", "jeux.cm2"); check("sciences du CM2 : huit chapitres et leur combat", (r.html.match(/id="lecon-jeux-sci-/g) ?? []).length === 8 && r.html.includes("La Gardienne de la forêt"));
check("vingt épreuves blanches du CEP", tuiles.filter((c) => /^jeux-cm2-(cep|sci)-blanche-\d+$/.test(c)).length === 20, String(tuiles.filter((c) => c.includes("-blanche-")).length));
const matieres = { LANGUE_FRANCAISE: "fra", ANGLAIS: "ang", HISTORY: "his", GEOGRAPHY: "geo", ECM: "ecm", ICT: "tic", EDUCATION_ARTISTIQUE: "art", EPS: "eps", CULTURES_NATIONALES: "cul" };
for (const [code, x] of Object.entries(matieres)) { r = await get(`/eleve/jeux?matiere=${code}`, "jeux.cm2"); check(`CM2, ${code} : ses chapitres et ses jeux`, r.status === 200 && r.html.includes(`id="lecon-jeux-${x}-`) && tuiles.some((c) => c.startsWith(`jeux-cm2-${x}-`)), String(r.status)); }
const c6 = Object.keys((await gamePages("jeux.class6")).of);
check("Class 6 : vingt épreuves blanches de maths et de sciences, aucun jeu d'une autre classe", c6.filter((c) => /^jeux-class-6-(cep|sci)-blanche-\d+$/.test(c)).length === 20 && c6.every((c) => c.startsWith("jeux-class-6-")), String(c6.length));
for (const [code, x] of Object.entries({ MATH: "cep", SCIENCES: "sci", ENGLISH_LANGUAGE: "eng", FRENCH: "fre", HISTORY: "his", GEOGRAPHY: "geo", CITIZENSHIP: "civ", ICT: "tic", EDUCATION_ARTISTIQUE: "art", EPS: "eps", CULTURES_NATIONALES: "cul" })) { r = await get(`/eleve/jeux?matiere=${code}`, "jeux.class6"); check(`Class 6, ${code} : ses chapitres et ses jeux, en anglais`, r.status === 200 && r.html.includes(`id="lecon-jeux-${x}-`) && c6.some((c) => c.startsWith(`jeux-class-6-${x}-`)) && !r.html.includes("Choisis ta leçon"), String(r.status)); }
const lecon = "/eleve/chapitre/jeux-problemes/jeux";
check("aucun jeu d'une autre classe", tuiles.every((c) => c.startsWith("jeux-cm2-")));
r = await get("/eleve", "jeux.cm2"); check("tableau de bord : arène et missions du jour", r.status === 200 && r.html.includes("Les jeux de ta classe") && r.html.includes("Missions du jour"));
const form = (code) => (f) => f.includes(`value="${code}"`);
r = await post(lecon, "jeux.cm2", form("jeux-cm2-problemes-1"), { level: "3" });
check("niveau 3 forcé → refusé avec l'explication, sur la même leçon", r.status === 303 && r.loc.startsWith(`${lecon}?erreur=`) && r.loc.endsWith("#jeux-cm2-problemes-1"), `${r.status} ${r.loc}`);
r = await post(lecon, "jeux.cm2", form("jeux-cm2-problemes-1"), { code: "jeux-form-3-equations-1", level: "1" });
check("jeu d'une autre classe → refusé", r.status === 303 && r.loc.startsWith(`${lecon}?erreur=`), `${r.status} ${r.loc}`);
r = await post(lecon, "jeux.cm2", form("jeux-cm2-problemes-1"), { level: "1" });
check("partie ouverte", r.status === 303 && /^\/eleve\/partie\/[0-9a-f-]{36}$/.test(r.loc), `${r.status} ${r.loc}`);
const partie = r.loc;
r = await get(partie, "jeux.cm2"); check("page de partie", r.status === 200 && r.html.includes("Marchand à Mokolo") && text(r.html).includes("Manche 1 sur 5"), String(r.status));
check("la page ne contient ni réponse ni graine", !/\\?"(expected|answerSpec|seed|correct)\\?":/.test(r.html));
r = await get(partie, "jeux.cm2bis"); check("partie d'un autre élève → 404", r.status === 404, String(r.status));
r = await get(partie, "jeux.form3"); check("partie d'un élève d'une autre classe → 404", r.status === 404, String(r.status));
// une page par type de figure et de saisie : chaque jeu de Form 3 s'ouvre sans erreur, en anglais
r = await get("/eleve/jeux", "jeux.form3");
check("arène en anglais", r.html.includes('<html lang="en"') && r.html.includes("Games for my class") && r.html.includes("Choose your subject") && !r.html.includes("Choisis ta matière"));
const form3 = await gamePages("jeux.form3"), codes = Object.keys(form3.of).filter((c) => !/-(phy|chi)-/.test(c)); // physique et chimie : 10-sciences
check("pages de leçon en anglais", form3.pages.slice(1).every((p) => p.status === 200 && !/Touche une étoile|Leçon suivante|S'exercer/.test(text(p.html))) && form3.pages.some((p) => p.html.includes("Tap a star to play")));
let ok = 0;
for (const c of codes) {
  const o = await post(form3.of[c], "jeux.form3", form(c), { level: "1" }), p = o.status === 303 ? await get(o.loc, "jeux.form3") : { status: 0, html: "" };
  if (p.status === 200 && text(p.html).match(/Round 1 of ([3-9]|1[0-2])\b/)) ok++; else console.log("   ", c, o.status, o.loc, p.status);
}
check(`les ${codes.length} jeux de Form 3 s'ouvrent`, ok === codes.length && vrais(codes).length === 20 && ok > 25, `${ok}/${codes.length}`);
r = await get("/eleve/memo"); check("carnet mémo sans session → connexion", r.status === 307 && r.loc.endsWith("/connexion"), `${r.status} ${r.loc}`);
r = await get("/eleve/memo", "jeux.cm2"); check("carnet mémo de CM2 : cartes et techniques de sa classe", r.status === 200 && r.html.includes("Carnet mémo") && r.html.includes('id="memo-operations"') && !r.html.includes('id="memo-integrale"'), String(r.status));
r = await get("/eleve/memo", "jeux.form3"); check("carnet mémo en anglais", r.status === 200 && r.html.includes("Memo book") && r.html.includes("Five ways to remember better") && !r.html.includes("Carnet mémo"));
for (const [who, mots] of [["jeux.cm2", ["Que veux-tu revoir ?", "Trouve l'erreur", "Le sens et l'emploi", "Relire : "]], ["jeux.form3", ["What do you want to review?", "Find the mistake", "Meaning and use", "Read again: "]]]) {
  r = await get("/eleve/memo", who); const vu = text(r.html).replace(/&#x27;|&#39;/g, "'"); check(`cartes de fond, choix et lien vers la leçon (${who})`, mots.every((m) => vu.includes(m)) && /href="\/eleve\/chapitre\/[^"]+\/lecon\/[^"#]+#entrainement"/.test(r.html), mots.filter((m) => !vu.includes(m)).join(", "));
}
const FACONS = ["tester", "espacer", "melanger", "expliquer", "chemin"];
r = await get("/eleve/memo", "jeux.cm2"); check("chaque façon de retenir a son bouton", FACONS.every((f) => r.html.includes(`href="/eleve/memo/${f}"`)));
for (const [who, lang, mots] of [["jeux.cm2", "fr", ["Ouvrir la leçon", "Ajouter une leçon|Ouverture de tes cartes", "Les trois leçons à mélanger", "À qui expliques-tu", "Mets tes vrais endroits"]], ["jeux.lsixth", "en", ["Open the lesson", "Add a lesson|Opening your cards", "The three lessons to mix", "Who are you explaining to", "Use your real places"]]]) {
  for (const [i, f] of FACONS.entries()) { r = await get(`/eleve/memo/${f}`, who); check(`${f} (${lang})`, r.status === 200 && r.html.includes(`<html lang="${lang}"`) && new RegExp(mots[i]).test(text(r.html)), String(r.status)); }
}
r = await get("/eleve/memo/tester?lecon=operations", "jeux.cm2"); check("la leçon demandée est choisie", /<option[^>]*value="operations"[^>]*selected/.test(r.html) || /<option[^>]*selected[^>]*value="operations"/.test(r.html));
r = await get("/eleve/memo/tester?lecon=integrale", "jeux.cm2"); check("une leçon d'une autre classe est ignorée", r.status === 200 && r.html.includes('value="operations"') && !/value="integrale"|\\?"(id|wanted)\\?":\\?"integrale/.test(r.html));
r = await get("/eleve/memo/inconnue", "jeux.cm2"); check("façon inconnue → 404", r.status === 404, String(r.status));
r = await get("/eleve/memo/tester"); check("activité sans session → connexion", r.status === 307 && r.loc.endsWith("/connexion"), `${r.status} ${r.loc}`);
r = await get("/eleve/recompenses", "jeux.form3"); check("récompenses en anglais", r.html.includes("My rewards") && r.html.includes("Class champion") && !r.html.includes("Mes récompenses"));
r = await get("/eleve/classement", "jeux.form3"); check("classement du niveau, en anglais", r.html.includes("All Form 3 students"));
r = await get("/eleve/chapitre/jeux-boss", "jeux.cm2"); check("boss de classe : pas de page de chapitre, retour à l'arène", r.status === 307 && r.loc.endsWith("/eleve/jeux"), `${r.status} ${r.loc}`);
const [n] = await q("select count(*)::int as n from game_sessions s join students st on st.user_id = s.student_id where st.pseudonym = 'Test-jeux-cm2'"); check("une seule partie créée malgré les essais refusés", n.n === 1, String(n.n));
await done("07 jeux");
