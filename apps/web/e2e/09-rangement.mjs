// Rangement des exercices : matière → leçon → type, retour au même endroit, anciens liens.
import { check, done, forms, gamePages, get, post, q, text } from "./lib.mjs";

const form = (code) => (f) => f.includes(`value="${code}"`);
const rows = await q("select g.code, c.slug, s.code as subject from games g join chapters c on c.id = g.chapter_id join subjects s on s.id = c.subject_id where g.status = 'PUBLISHED' and c.status = 'PUBLISHED'");
const home = new Map(rows.map((r) => [r.code, r]));
for (const who of ["jeux.cm2", "jeux.seconde", "jeux.lsixth"]) {
  const { pages, of, subjects } = await gamePages(who);
  const lessons = pages.filter((p) => p.url.startsWith("/eleve/chapitre/")), types = pages.filter((p) => p.url.startsWith("/eleve/jeux/"));
  const mixed = lessons.filter((p) => p.codes.some((c) => !/-(memo|defis)-/.test(c) && home.get(c).slug !== p.url.split("/")[3]));
  check(`${who} : ${lessons.length} leçons, chacune sans exercice d'une autre`, lessons.length > 3 && !mixed.length, mixed.map((p) => p.url).join());
  check(`${who} : ${types.length} pages de révision, chacune d'une seule matière`, types.length >= 3 && types.every((p) => p.codes.length && p.codes.every((c) => home.get(c).subject === new URL(p.url, "http://x").searchParams.get("matiere"))));
  check(`${who} : aucune page de choix ne contient d'exercice ouvert`, pages[0].codes.length === 0);
  check(`${who} : ${Object.keys(of).length} jeux rangés, page la plus longue : ${Math.max(...lessons.map((p) => p.codes.length))} par leçon`, lessons.every((p) => p.codes.length <= (/-(phy|chi|pct)-/.test(p.codes[0] ?? "") ? 20 : 15))); // sciences : huit leçons au plus, un jeu de base et un jeu en situation chacune, et les quêtes
  if (who === "jeux.lsixth") check("quatre matières : on choisit d'abord la matière", subjects.length === 4 && pages[0].html.includes("Choose your subject") && !pages[0].html.includes('id="lecon-'), subjects.join());
}
let r = await get("/eleve/chapitre/jeux-operations-inconnues/jeux", "jeux.cm2"); check("leçon inconnue → 404", r.status === 404, String(r.status));
r = await get("/eleve/jeux/inconnu", "jeux.cm2"); check("type inconnu → 404", r.status === 404, String(r.status));
r = await get("/eleve/jeux/cartes?matiere=PHYSICS", "jeux.cm2"); check("matière absente de la classe : on montre celle de l'élève", r.status === 200 && r.html.includes("jeux-cm2-memo-1"), String(r.status));
r = await get("/eleve/jeux?matiere=PCT", "jeux.lsixth"); check("matière absente : retour au choix", r.status === 200 && r.html.includes("Choose your subject"));
r = await get("/eleve/jeux/cartes"); check("révision sans session → connexion", r.status === 307 && r.loc.endsWith("/connexion"), r.loc);

// anciens liens
r = await get("/eleve/chapitre/jeux-memo/jeux", "jeux.cm2"); check("ancien chapitre « Cartes mémo » → cartes", r.status === 307 && r.loc.endsWith("/eleve/jeux/cartes?matiere=MATH"), `${r.status} ${r.loc}`);
r = await get("/eleve/chapitre/jeux-defis/jeux?erreur=Attends", "jeux.cm2"); check("ancien chapitre « Méthode » → révision, message gardé", r.status === 307 && r.loc.includes("matiere=MATH&erreur=Attends") && r.loc.endsWith("#reviser"), `${r.status} ${r.loc}`);
r = await get("/eleve/chapitre/jeux-boss/jeux", "jeux.cm2"); check("ancien lien du boss → arène", r.status === 307 && r.loc.endsWith("/eleve/jeux#boss"), `${r.status} ${r.loc}`);
r = await get("/eleve/jeux", "jeux.cm2"); check("anciens repères de l'arène : chaque chapitre a sa page", /jeux-problemes\\?":\\?"\/eleve\/chapitre\/jeux-problemes\/jeux/.test(r.html));

// un mémo ouvert depuis sa leçon y ramène ; depuis la page des cartes, il ramène aux cartes
const lecon = "/eleve/chapitre/jeux-problemes/jeux", page = await get(lecon, "jeux.cm2");
const memo = [...page.html.matchAll(/value="(jeux-cm2-memo-\d+)"/g)][0]?.[1];
check("la leçon porte sa propre carte mémo, sous son titre de type", !!memo && text(page.html).includes("Cartes mémo") && text(page.html).includes("S'exercer"));
r = await post(lecon, "jeux.cm2", form(memo), { level: "1" }); check("partie ouverte depuis la leçon", r.status === 303 && r.loc.endsWith("?de=jeux-problemes"), r.loc);
let p = await get(r.loc, "jeux.cm2"); check("retour à la leçon, à la hauteur du jeu", p.html.includes(`href="${lecon}#${memo}"`) && p.html.includes("Retour à la leçon"));
r = await get("/eleve/jeux/cartes?matiere=MATH", "jeux.cm2"); check("partie en cours : signalée", r.html.includes("Partie en cours"));
r = await post("/eleve/jeux/cartes?matiere=MATH", "jeux.cm2", form(memo)); p = await get(r.loc, "jeux.cm2");
check("depuis les cartes : retour aux cartes", p.html.includes(`href="/eleve/jeux/cartes?matiere=MATH#${memo}"`), r.loc);
r = await get(`${r.loc.split("?")[0]}?de=${encodeURIComponent("https://ailleurs.example")}`, "jeux.cm2"); check("lieu inconnu dans l'adresse → ignoré", r.status === 200 && !/href="[^"]*ailleurs/.test(r.html));
const quit = forms(p.html).find((f) => f.includes('name="sessionId"')); check("abandonner garde le lieu", quit?.includes('value="cartes:MATH"') && quit.includes(memo));
r = await get("/eleve", "jeux.lsixth"); check("tableau de bord : une matière par volet", (r.html.match(/<details[^>]*group\/volet/g) ?? []).length === 4 && /<details open="" [^>]*group\/volet[\s\S]{0,400}?Pure Mathematics/.test(r.html), r.html.match(/<details[^>]*group\/volet[\s\S]{0,300}/)?.[0]);
r = await get("/eleve/memo", "jeux.cm2"); check("carnet mémo : une leçon par volet, lien vers les cartes", (r.html.match(/<details[^>]*group\/volet/g) ?? []).length === 4 && r.html.includes('href="/eleve/jeux/cartes"'));
await done("09 rangement");
