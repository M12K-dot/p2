// Le Lycée Sang-Froid : hall, quinze salles, partie, spectateur, classement, registre, vitrine, enseignant, administration, anglais.
import { C, check, done, get, post, q, state, text } from "./lib.mjs";

const HALL = "/univers/ecole-des-jeux", { solo, level, classe, univers } = state().ecole, ON = "jeux.cm2", BIS = "jeux.cm2bis";
let r = await get(HALL); check("hall sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", ON); check("portail : l'affiche du lycée, à côté de La Classe Furtive", r.status === 200 && r.html.includes(`href="${HALL}"`) && r.html.includes('href="/univers/classe-furtive"'), String(r.status));
r = await get(HALL, ON); const hall = text(r.html), salles = [...new Set([...r.html.matchAll(/href="\/univers\/ecole-des-jeux\/([a-z-]+)"/g)].map((m) => m[1]))].filter((x) => !["classement", "registre", "vitrine"].includes(x));
check("hall : présentation, serment, quinze salles", r.status === 200 && salles.length === 15 && hall.includes("Lycée Sang-Froid"), `${r.status} ${salles.length}`); check("hall : rien de cassé dans les textes", !/undefined|NaN|\{[a-z]\}|\((s|x)\)/.test(hall.replace(/<script[\s\S]*?<\/script>/g, "")));
check("hall : la partie de classe attend, la partie du niveau se regarde", r.html.includes(`value="${classe}"`) && r.html.includes(`value="${level}"`));
for (const s of salles) { r = await get(`${HALL}/${s}`, ON); const t = text(r.html).replace(/<script[\s\S]*?<\/script>/g, ""); check(`salle ${s} : règles et fiche`, r.status === 200 && r.html.includes('id="fiche"') && !/undefined|NaN|\{[a-z]\}/.test(t), String(r.status)); }
r = await get(`${HALL}/la-roulette`, ON); check("salle inconnue → 404", r.status === 404, String(r.status));
r = await get(`/univers/partie/${solo}`, ON); check("partie finie : son bilan s'ouvre", r.status === 200 && r.html.includes("ecole"), String(r.status));
r = await get(`/univers/partie/${solo}`, BIS); check("la partie d'un autre → 404", r.status === 404, String(r.status));
r = await get(`/api/parties/${solo}`, BIS); check("ni par l'interface de lecture", [403, 404].includes(r.status), String(r.status));
r = await get(`/univers/partie/${level}`, ON); check("regarder demande d'entrer en tribune", r.status === 404, String(r.status));
r = await post(HALL, ON, (f) => f.includes(`value="${level}"`) && !f.includes('value="LEVEL"')); check("entrer en tribune", r.loc.endsWith(`/univers/partie/${level}`), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${level}`, ON); check("le spectateur voit la partie", r.status === 200, String(r.status));
r = await post(HALL, ON, (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("code inconnu : un mot clair, au hall", r.loc.startsWith(`${HALL}?erreur=`), r.loc);
r = await get(`${HALL}/classement`, ON); check("classement : l'élève y est après sa partie", r.status === 200 && /class="moi"/.test(r.html), String(r.status));
r = await get(`${HALL}/registre`, ON); check("registre : la partie et son gain", r.status === 200 && r.html.includes(`/univers/partie/${solo}`) && /solde \d/i.test(text(r.html)), String(r.status));
r = await get(`${HALL}/registre`, BIS); check("registre d'un autre élève : rien de la partie d'Awa", r.status === 200 && !r.html.includes(solo));
r = await get(`${HALL}/vitrine`, ON); check("vitrine : prix affichés, rien à acheter avec de l'argent", r.status === 200 && !/FCFA|XAF|Mobile Money/i.test(text(r.html).replace(/<script[\s\S]*?<\/script>/g, "")), String(r.status));
await q("update universe_wallets set balance = 500 where universe_id = $1", [univers]); r = await post(`${HALL}/vitrine`, ON, (f) => f.includes('value="prendre"'), { prix: "1" }); check("prix trafiqué refusé", r.loc.includes("erreur="), r.loc);
r = await post(`${HALL}/vitrine`, ON, (f) => f.includes('value="prendre"')); const pris = await q("select amount, balance_after balance from universe_ledger where universe_id = $1 and kind = 'vitrine'", [univers]); check("prendre un insigne : payé une fois, au registre", r.loc === `${HALL}/vitrine` && pris.length === 1 && pris[0].amount < 0 && pris[0].balance === 500 + pris[0].amount, `${r.loc} ${JSON.stringify(pris)}`);
r = await get("/univers/partie/" + classe, "univers.prof"); check("l'enseignant regarde sa partie", r.status === 200, String(r.status));
r = await get("/enseignant/parties", "univers.prof"); check("fiche de l'enseignant : le lycée et ses règles réglables", r.status === 200 && r.html.includes("Adapter les règles") || r.html.includes("ecole-des-jeux"), String(r.status));
r = await get(`/admin/univers/reglages/${univers}`, ON); check("réglages fermés aux élèves", r.status !== 200, String(r.status));
const fiche = `/admin/univers/reglages/${univers}`; r = await get(fiche, "e2e.admin"); check("réglages : saison, bourse, vitrine, adversaires, événements", r.status === 200 && ["Points de saison", "Bourse", "Vitrine", "Adversaires", "Événements"].every((x) => text(r.html).includes(x)), String(r.status));
const lire = async () => (await q("select config from universe_settings where universe_id = $1", [univers]))[0].config;
r = await post(fiche, "e2e.admin", (f) => f.includes('name="s.jours"'), { "s.jours": "21", "b.partie": "7", "e.nom.0": "Semaine des Étoiles", "e.debut.0": "2026-12-28T08:00", "e.fin.0": "2027-01-04T20:00", "e.bonus.0": "40" }); let c = await lire(); check("réglages enregistrés, heure de Douala comprise", c.saison?.jours === 21 && c.bourse?.partie === 7 && c.evenements?.[0]?.debut === "2026-12-28T07:00:00.000Z" && c.evenements[0].bonus === 40 && c.adversaires.length === 9, JSON.stringify(c).slice(0, 250));
r = await post(fiche, "e2e.admin", (f) => f.includes('name="s.jours"'), { "s.jours": "9999" }); c = await lire(); check("hors limites : rien ne change", c.saison.jours === 21);
r = await post(fiche, ON, (f) => f.includes('name="s.jours"')); check("un élève ne peut rien enregistrer", r.status === 0 || r.status >= 300, String(r.status));
r = await get(HALL, ON); check("le hall annonce l'événement ouvert", new Date() < new Date("2026-12-28T07:00:00Z") || new Date() > new Date("2027-01-04T19:00:00Z") || text(r.html).includes("Semaine des Étoiles"));
const EN = `p2_lang=en; ${C[ON]}`; for (const p of ["", "/le-bluff", "/classement", "/registre", "/vitrine"]) { r = await get(HALL + p, EN); check(`en anglais : ${p || "hall"}`, r.status === 200 && text(r.html).includes("Coldblood High") && !text(r.html).replace(/<script[\s\S]*?<\/script>/g, "").includes("Lycée Sang-Froid"), String(r.status)); }
await done("23 lycée");
