// L'Atelier d'Or : portail, accueil, fiches, coffret, salle des saisons, partie, attente, anglais, et rien de cassé dans les autres univers.
import { check, done, get, post, state, text } from "./lib.mjs";

const HUB = "/univers/atelier-d-or", { solo, coded, code } = state().atelier, MODES = ["le-defi-de-creation", "le-panier-impose", "le-jury", "le-duel-de-production", "la-commande-impossible", "la-production-sous-pression", "le-chef-d-equipe", "le-produit-mystere", "la-recette-secrete", "l-innovation", "le-marche-des-creations", "le-changement-de-consigne", "la-bataille-des-specialites", "le-championnat-des-createurs", "le-grand-duel-d-or"];
let r = await get(HUB); check("accueil sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail : L'Atelier à côté des autres", r.status === 200 && r.html.includes(`href="${HUB}"`) && r.html.includes('href="/univers/classe-furtive"') && r.html.includes('href="/univers/selection"'), String(r.status));
r = await get(HUB, "jeux.cm2"); check("accueil : chaque mode a son image et son lien", r.status === 200 && MODES.every((m) => r.html.includes(`href="${HUB}/${m}"`) && r.html.includes(`/icones/atelier-d-or/${m}.svg`)), String(r.status));
check("accueil : la partie en cours se reprend", r.html.includes(`href="/univers/partie/${solo}"`));
for (const m of MODES) { const i = await get(`/icones/atelier-d-or/${m}.svg`); r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`fiche et image : ${m}`, i.status === 200 && i.html.startsWith("<svg") && r.status === 200 && r.html.includes('id="ouvrir"') && text(r.html).includes("Des guerriers de l'arène prennent les places libres."), `${i.status} ${r.status}`); }
r = await get(`${HUB}/constructor`, "jeux.cm2"); check("mode inconnu → 404", r.status === 404, String(r.status));
r = await get(`${HUB}/coffret`, "jeux.cm2"); check("coffret : rang de départ", r.status === 200 && text(r.html).includes("Première étincelle"), String(r.status));
r = await get(`${HUB}/salle`, "jeux.cm2"); check("salle des saisons : titre libre, tableau vide, aucun compte", r.status === 200 && text(r.html).includes("Le titre est libre.") && !/Test-jeux|"(userId|studentId)"/.test(r.html), String(r.status));
r = await get(HUB, "jeux.class6"); check("accueil en anglais", r.html.includes('<html lang="en"') && text(r.html).includes("The Mystery Product") && !text(r.html).includes("Le Produit mystère"));
r = await get(`/univers/partie/${solo}`, "jeux.cm2"); check("la partie s'ouvre dans son propre décor", r.status === 200 && r.html.includes('class="orfevre"') && !r.html.includes('class="furtif"'), String(r.status));
r = await get(`/univers/partie/${solo}`, "jeux.cm2bis"); check("partie d'un autre → 404", r.status === 404, String(r.status));
r = await get(`/api/parties/${solo}`, "jeux.cm2"); check("aucune réponse, aucun guerrier désigné, aucun compte", r.status === 200 && !/"(bot|skill|expected|seed|correct|studentId|userId|vrai)":|Test-jeux/i.test(r.html.replace(/"corrige":\{.*?\}/, "")));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : retour à l'accueil avec un message", r.status === 303 && r.loc.includes(`${HUB}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code }); check("bon code : dans l'attente", r.status === 303 && r.loc.endsWith(coded), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${coded}`, "jeux.cm2bis"); check("attente : on voit qui est là", r.status === 200 && r.html.includes("orfevre"), String(r.status));
r = await get("/enseignant/parties", "univers.prof"); check("l'enseignant peut choisir un mode de L'Atelier", r.status === 200 && /label="L.{1,8}Atelier d.{1,8}Or"/.test(r.html), String(r.status));
r = await get("/univers/selection", "jeux.cm2"); check("La Sélection n'a pas bougé", r.status === 200 && r.html.includes('class="cratere"') && !r.html.includes("orfevre"), String(r.status));
await done("17 atelier d'or");
