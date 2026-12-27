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
  const science = (p) => /-(phy|chi|pct|cep|sci|fra|his|geo|ecm|ang|tic|art|eps|cul|svt|inf|phl|eng|fre|civ|bio|eco|len)-/.test(p.codes[0] ?? "");
  check(`${who} : ${Object.keys(of).length} jeux rangés, page la plus longue : ${Math.max(...lessons.map((p) => p.codes.length))} par leçon`, lessons.every((p) => p.codes.length <= (science(p) ? 48 : 15))); // sciences : huit fiches au plus, cinq jeux chacune, et les quêtes
  // Sciences : une fiche par volet, une seule dépliée, cinq jeux au plus dans chacune, et les étoiles visibles volet fermé.
  const labs = lessons.filter(science), sheets = labs.map((p) => [...p.html.matchAll(/<details([^>]*group\/volet[^>]*)>([\s\S]*?)<\/details>/g)].map((m) => ({ open: /\bopen\b/.test(m[1]), top: text(m[2].split("</summary>")[0]), codes: [...m[2].matchAll(/name="code" value="([a-z0-9-]+)"/g)].map((x) => x[1]) })));
  if (labs.length) check(`${who} : sciences, ${labs.length} chapitres repliés fiche par fiche, une seule ouverte`, sheets.every((x) => x.length && x.filter((d) => d.open).length === 1 && x[0].open && x.every((d) => d.codes.length >= 2 && d.codes.length <= 5 && /\d+\/\d+/.test(d.top) && new Set(d.codes.map((c) => c.replace(/-(cas(-\d)?|controle)$/, ""))).size === 1)), labs.filter((_, i) => sheets[i].filter((d) => d.open).length !== 1).map((p) => p.url).join());
  if (labs.length) check(`${who} : sciences, au plus ${Math.max(...sheets.flatMap((x) => x.map((d) => d.codes.length)))} jeux à la fois sous les yeux, noms courts`, labs.every((p) => /En situation|Real situations|Entraînement|Practice/.test(text(p.html)) && /Contrôle|Test/.test(text(p.html))));
  if (!labs.length || who === "jeux.seconde") check(`${who} : la page d'un chapitre de maths ne change pas`, lessons.filter((p) => !science(p) && p.codes.length).every((p) => !/<details[^>]*group\/volet/.test(p.html)));
  if (who === "jeux.lsixth") check(`${subjects.length} matières : on choisit d'abord la matière`, subjects.length === 13 && pages[0].html.includes("Choose your subject") && !pages[0].html.includes('id="lecon-'), subjects.join());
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
// sciences : un jeu d'une fiche repliée ramène à sa hauteur, et sa fiche est ouverte tant que la partie dure
{
  const { pages } = await gamePages("jeux.lsixth"), p = pages.find((x) => x.codes.some((c) => c.endsWith("-controle")) && (x.html.match(/<details[^>]*group\/volet/g) ?? []).length > 1), code = p.codes.filter((c) => c.endsWith("-controle")).at(-1);
  const o = await post(p.url, "jeux.lsixth", form(code), { level: "1" }), play = await get(o.loc, "jeux.lsixth"), back = await get(p.url, "jeux.lsixth");
  const open = [...back.html.matchAll(/<details([^>]*group\/volet[^>]*)>([\s\S]*?)<\/details>/g)].filter((m) => /\bopen\b/.test(m[1]));
  check("sciences : contrôle ouvert depuis une fiche repliée, retour à sa hauteur, sa fiche ouverte", o.status === 303 && play.html.includes(`href="${p.url}#${code}"`) && open.length === 1 && open[0][2].includes(`id="${code}"`), `${o.status} ${code}`);
}
r = await get("/eleve/jeux/cartes?matiere=MATH", "jeux.cm2"); check("partie en cours : signalée", r.html.includes("Partie en cours"));
r = await post("/eleve/jeux/cartes?matiere=MATH", "jeux.cm2", form(memo)); p = await get(r.loc, "jeux.cm2");
check("depuis les cartes : retour aux cartes", p.html.includes(`href="/eleve/jeux/cartes?matiere=MATH#${memo}"`), r.loc);
r = await get(`${r.loc.split("?")[0]}?de=${encodeURIComponent("https://ailleurs.example")}`, "jeux.cm2"); check("lieu inconnu dans l'adresse → ignoré", r.status === 200 && !/href="[^"]*ailleurs/.test(r.html));
const quit = forms(p.html).find((f) => f.includes('name="sessionId"')); check("abandonner garde le lieu", quit?.includes('value="cartes:MATH"') && quit.includes(memo));
r = await get("/eleve", "jeux.lsixth"); check("tableau de bord : une matière par volet", (r.html.match(/<details[^>]*group\/volet/g) ?? []).length === 13 && /<details open="" [^>]*group\/volet[\s\S]{0,400}?Pure Mathematics/.test(r.html), r.html.match(/<details[^>]*group\/volet[\s\S]{0,300}/)?.[0]);
r = await get("/eleve/memo", "jeux.cm2"); check("carnet mémo : une leçon par volet, lien vers les cartes", (r.html.match(/<details[^>]*group\/volet/g) ?? []).length === 13 && r.html.includes('href="/eleve/jeux/cartes"'));
await done("09 rangement");
