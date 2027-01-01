// Le Grand Comptoir : portail, hall et quatre salles, quinze fiches, registre, partie avec code, partie de classe, enseignant, anglais.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HALL = "/univers/grand-comptoir", { ouverte, codee, code, seules } = state().comptoir;
const MODES = ["le-capital-initial", "le-marche-fluctuant", "l-investissement-risque", "le-grand-jeu-financier", "la-dette", "la-banque", "le-contrat-dangereux", "le-dernier-solvable", "la-vente-aux-encheres", "la-double-ou-rien", "la-course-au-million", "le-marche-noir", "le-jeu-des-allumettes", "le-travail-force", "la-crise-economique"];
const lu = (h) => text(h.replace(/<script[\s\S]*?<\/script>/g, ""));
let r = await get(HALL); check("le hall sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail sur la page des univers", r.status === 200 && r.html.includes(`href="${HALL}"`), String(r.status));
r = await get(HALL, "jeux.cm2"); check("hall : quinze billets, salle par salle", r.status === 200 && MODES.every((m, i) => { const a = r.html.indexOf(`href="${HALL}/${m}"`); return a > 0 && (!i || a > r.html.indexOf(`href="${HALL}/${MODES[i - 1]}"`)); }), String(r.status));
check("le hall dit que les jetons ne s'achètent pas", text(r.html).includes("Ils ne s'achètent pas") || text(r.html).includes("Ils ne s&#x27;achètent pas"));
check("parties en cours et partie de la classe annoncées", r.html.includes(`href="/univers/partie/${seules["la-dette"]}"`) && r.html.includes(`value="${ouverte}"`));
for (const m of MODES) { r = await get(`${HALL}/${m}`, "jeux.cm2"); check(`fiche : ${m}`, r.status === 200 && r.html.includes('id="ouvrir"') && /réponse ratée/.test(lu(r.html)) && !/undefined|\[object/.test(lu(r.html)), String(r.status)); }
r = await get(`${HALL}/toString`, "jeux.cm2"); check("affaire inconnue → 404", r.status === 404, String(r.status));
r = await get(`${HALL}/registre`, "jeux.cm2"); check("registre", r.status === 200 && text(r.html).includes("Coursier"), String(r.status));
r = await get(HALL, "jeux.class6"); check("hall en anglais", r.html.includes('<html lang="en"') && text(r.html).includes("The Auction") && !/Le Grand Comptoir|Quelle affaire|La place/.test(lu(r.html)), String(r.status));

r = await get(`/univers/partie/${codee}`, "jeux.cm2bis"); check("salle privée fermée à qui n'a pas le code", r.status === 404, String(r.status));
r = await post(HALL, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : on reste au hall, avec un message", r.status === 303 && r.loc.includes(`${HALL}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HALL, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code : entré", r.status === 303 && r.loc.endsWith(`/univers/partie/${codee}`), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${codee}`, "jeux.cm2"); check("salle d'attente : le code et deux joueurs", r.html.includes(code) && text(r.html).includes("2 joueurs présents"), String(r.status));
for (const id of Object.values(seules)) { r = await get(`/univers/partie/${id}`, "jeux.cm2"); check("partie seule : l'écran de jeu de cet univers", r.status === 200 && r.html.includes('class="comptoir"') && r.html.includes("data-valider"), String(r.status)); }

const entre = (qui) => post(HALL, qui, (f) => f.includes(`value="${ouverte}"`)), suivi = `/enseignant/parties/${ouverte}`;
r = await entre("jeux.cm2"); check("la partie de la classe attend au hall", r.status === 303 && r.loc.endsWith(ouverte), `${r.status} ${r.loc}`); await entre("jeux.cm2bis");
r = await get("/enseignant/parties", "comptoir.prof"); check("l'enseignant peut choisir un mode de cet univers", r.status === 200 && text(r.html).includes("Le Grand Comptoir"), String(r.status));
r = await post(suivi, "comptoir.prof", (f) => f.includes("Lancer la partie")); check("départ donné par l'enseignant", (await q("select status s from matches where id = $1", [ouverte]))[0].s === "PLAYING", `${r.status}`);
r = await get(`/api/parties/${ouverte}`, "jeux.cm2"); const v = JSON.parse(r.html); check("lancée, à choisir, salle complétée", v.status === "PLAYING" && v.step === "choose" && v.seats.length >= 6, r.html.slice(0, 200));
check("rien ne dit qui est un guerrier de l'arène, aucune réponse, aucun compte", !/"(bot|eleve|skill|expected|seed|correct|studentId|userId)":|Test-jeux/i.test(r.html));
r = await get(`/univers/partie/${ouverte}`, "comptoir.prof"); check("l'enseignant regarde la partie", r.status === 200 && r.html.includes('class="comptoir"'), String(r.status));
r = await get(`/univers/partie/${ouverte}`, "jeux.class6"); check("élève d'une autre classe → 404", r.status === 404, String(r.status));
await done("18 grand comptoir");
