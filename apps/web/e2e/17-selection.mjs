// La Sélection : portail, stade, feuilles de match, dossard, partie, salon, anglais, et rien de cassé dans l'autre univers.
import { check, done, get, post, state, text } from "./lib.mjs";

const HUB = "/univers/selection", { solo, coded, code } = state().selection, MODES = ["premiere-selection", "selection-des-100", "match-3-contre-3", "duel-2-contre-2", "duel-des-egos", "classement-des-egos", "roi-contre-tous", "zone-des-repeches", "test-d-eveil", "vol-de-talent", "double-elimination", "alliance-temporaire", "ligue-des-academies", "contrat-des-academies", "match-des-5-meilleurs", "dernier-ego", "defi-du-genie", "revanche"];
let r = await get(HUB); check("stade sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail : les deux univers ouverts", r.status === 200 && r.html.includes(`href="${HUB}"`) && r.html.includes('href="/univers/classe-furtive"'), String(r.status));
r = await get(HUB, "jeux.cm2"); check("stade : chaque mode a son couloir", r.status === 200 && MODES.every((m) => r.html.includes(`href="${HUB}/${m}"`)), String(r.status));
check("stade : la partie en cours se reprend", r.html.includes(`href="/univers/partie/${solo}"`));
for (const m of MODES) { r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`feuille de match : ${m}`, r.status === 200 && r.html.includes('id="feuille"') && text(r.html).includes("Des guerriers de l'arène prennent les places libres."), String(r.status)); }
r = await get(`${HUB}/constructor`, "jeux.cm2"); check("mode inconnu → 404", r.status === 404, String(r.status));
r = await get(`${HUB}/dossard`, "jeux.cm2"); check("dossard : grade de départ", r.status === 200 && text(r.html).includes("Poussière"), String(r.status));
r = await get(HUB, "jeux.class6"); check("stade en anglais", r.html.includes('<html lang="en"') && text(r.html).includes("Three on Three") && !text(r.html).includes("Match 3 contre 3"));
r = await get(`/univers/partie/${solo}`, "jeux.cm2"); check("la partie s'ouvre dans son propre décor", r.status === 200 && r.html.includes('class="cratere"') && !r.html.includes('class="furtif"'), String(r.status));
r = await get(`/univers/partie/${solo}`, "jeux.cm2bis"); check("partie d'un autre → 404", r.status === 404, String(r.status));
r = await get(`/api/parties/${solo}`, "jeux.cm2"); check("aucune réponse, aucun guerrier désigné, aucun compte", r.status === 200 && !/"(bot|skill|expected|seed|correct|studentId|userId)":|Test-jeux/i.test(r.html));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : retour au stade avec un message", r.status === 303 && r.loc.includes(`${HUB}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code }); check("bon code : dans le tunnel", r.status === 303 && r.loc.endsWith(coded), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${coded}`, "jeux.cm2bis"); check("tunnel : les deux chasubles", r.status === 200 && text(r.html).includes("Citron") && text(r.html).includes("Ciel"), String(r.status));
r = await get("/enseignant/parties", "univers.prof"); check("l'enseignant peut choisir un mode de La Sélection", r.status === 200 && r.html.includes('label="La Sélection"'), String(r.status));
r = await get("/univers/classe-furtive", "jeux.cm2"); check("La Classe Furtive n'a pas bougé", r.status === 200 && r.html.includes('class="furtif"') && !r.html.includes("cratere"), String(r.status));
await done("17 selection");
