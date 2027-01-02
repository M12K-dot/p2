// Les Cent Cartes : portail, hall et quatre salles, quinze fiches, parure, partie avec code, partie de classe posée, enseignant, administration, anglais.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HALL = "/univers/cent-cartes", { ouverte, codee, code, seules } = state().cartes;
const MODES = ["la-carte-manquante", "la-memoire-eclair", "le-memo-collectif", "le-tournoi-de-memoire", "le-signal", "le-duel-de-reflexes", "le-classement-eclair", "la-reconnaissance-sonore", "le-jeu-de-correspondance", "la-carte-interdite", "la-serie-incomplete", "la-carte-surprise", "la-bataille-des-cartes", "le-champion-contre-tous", "le-grand-karuta"];
const lu = (h) => text(h.replace(/<script[\s\S]*?<\/script>/g, ""));
let r = await get(HALL); check("le hall sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail sur la page des univers", r.status === 200 && r.html.includes(`href="${HALL}"`), String(r.status));
r = await get(HALL, "jeux.cm2"); check("hall : quinze cartes, salle par salle", r.status === 200 && MODES.every((m, i) => { const a = r.html.indexOf(`href="${HALL}/${m}"`); return a > 0 && (!i || a > r.html.indexOf(`href="${HALL}/${MODES[i - 1]}"`)); }), String(r.status));
check("parties en cours et partie de la classe annoncées", r.html.includes(`href="/univers/partie/${seules["la-memoire-eclair"]}"`) && r.html.includes(`value="${ouverte}"`));
for (const m of MODES) { r = await get(`${HALL}/${m}`, "jeux.cm2"); check(`fiche : ${m}`, r.status === 200 && r.html.includes('id="ouvrir"') && /réponse ratée/.test(lu(r.html)) && /Partie posée/.test(lu(r.html)) && !/undefined|\[object/.test(lu(r.html)), String(r.status)); }
r = await get(`${HALL}/toString`, "jeux.cm2"); check("mode inconnu → 404", r.status === 404, String(r.status));
r = await get(`${HALL}/parure`, "jeux.cm2"); check("parure", r.status === 200 && text(r.html).includes("Perle d") && text(r.html).includes("Grande Parure"), String(r.status));
r = await get(HALL, "jeux.class6"); check("hall en anglais", r.html.includes('<html lang="en"') && text(r.html).includes("The Missing Card") && !/Les Cent Cartes|À quoi joue|La salle des/.test(lu(r.html)), String(r.status));

r = await get(`/univers/partie/${codee}`, "jeux.cm2bis"); check("salle privée fermée à qui n'a pas le code", r.status === 404, String(r.status));
r = await post(HALL, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : on reste au hall, avec un message", r.status === 303 && r.loc.includes(`${HALL}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HALL, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code : entré", r.status === 303 && r.loc.endsWith(`/univers/partie/${codee}`), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${codee}`, "jeux.cm2"); check("salle d'attente : le code et deux joueurs", r.html.includes(code) && text(r.html).includes("2 joueurs présents"), String(r.status));
for (const id of Object.values(seules)) { r = await get(`/univers/partie/${id}`, "jeux.cm2"); check("partie seule : l'écran de jeu de cet univers", r.status === 200 && r.html.includes('class="cartes"') && r.html.includes("data-valider"), String(r.status)); }

const entre = (qui) => post(HALL, qui, (f) => f.includes(`value="${ouverte}"`)), suivi = `/enseignant/parties/${ouverte}`;
r = await entre("jeux.cm2"); check("la partie de la classe attend au hall", r.status === 303 && r.loc.endsWith(ouverte), `${r.status} ${r.loc}`); await entre("jeux.cm2bis");
r = await get("/enseignant/parties", "cartes.prof"); check("l'enseignant peut choisir un mode de cet univers", r.status === 200 && text(r.html).includes("Les Cent Cartes"), String(r.status));
r = await post(suivi, "cartes.prof", (f) => f.includes("Lancer la partie")); check("départ donné par l'enseignant", (await q("select status s from matches where id = $1", [ouverte]))[0].s === "PLAYING", `${r.status}`);
r = await get(`/api/parties/${ouverte}`, "jeux.cm2"); const v = JSON.parse(r.html); check("lancée, posée, à choisir, salle complétée", v.status === "PLAYING" && v.calme === true && v.step === "choose" && v.seats.length >= 6, r.html.slice(0, 200));
check("rien ne dit qui est un guerrier de l'arène, aucune réponse, aucune carte à venir, aucun compte", !/"(bot|eleve|skill|expected|attendu|paquet|nattes|seed|correct|studentId|userId)":|Test-jeux/i.test(r.html));
r = await get(`/univers/partie/${ouverte}`, "cartes.prof"); check("l'enseignant regarde la partie", r.status === 200 && r.html.includes('class="cartes"'), String(r.status));
r = await get(`/univers/partie/${ouverte}`, "jeux.class6"); check("élève d'une autre classe → 404", r.status === 404, String(r.status));
await done("18 cent cartes");
