// Univers : portail, annexe, modes, salons, partie, enseignant, administration, droits, anglais.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HUB = "/univers/classe-furtive", { open, drop, coded, code } = state().univers, MODES = ["la-cible", "les-defenses", "classe-contre-classe", "les-deux-camps", "la-mission-secrete", "infiltration", "la-traque", "protection-du-professeur", "operation-ile", "examen-impossible", "eleve-traitre", "dernier-survivant", "conseil-des-elites", "vol-des-notes", "bataille-generale"];
let r = await get("/univers"); check("univers sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get(`/api/parties/${open}`); check("lecture d'une partie sans session refusée", [401, 307].includes(r.status), String(r.status));
r = await get("/univers", "jeux.cm2"); check("portail : La Classe Furtive, et rien qui soit en construction", r.status === 200 && r.html.includes(`href="${HUB}"`) && !/La Sélection|en construction/i.test(text(r.html)), String(r.status));
r = await get("/eleve", "jeux.cm2"); check("Univers est dans le menu de l'élève", r.html.includes('href="/univers"'));
r = await get(HUB, "jeux.cm2"); check("annexe : quinze modes", r.status === 200 && MODES.every((m) => r.html.includes(`href="${HUB}/${m}"`)), String(r.status));
// le menu garde une minute en mémoire qu'un univers est ouvert : on lui laisse ce délai
for (const t0 = Date.now(); ; await new Promise((x) => setTimeout(x, 3000))) { r = await get("/eleve", "jeux.cm2"); if (r.html.includes('href="/univers"') || Date.now() - t0 > 66_000) break; }
check("Univers est dans le menu de l'élève", r.html.includes('href="/univers"'));
r = await get(HUB, "jeux.cm2"); check("annexe : six modes", r.status === 200 && MODES.every((m) => r.html.includes(`href="${HUB}/${m}"`)), String(r.status));
for (const m of MODES) { r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`ordre de mission : ${m}`, r.status === 200 && r.html.includes('id="ordre"'), String(r.status)); }
r = await get(`${HUB}/mode-inconnu`, "jeux.cm2"); check("mode inconnu → 404", r.status === 404, String(r.status));
r = await get(`${HUB}/dossier`, "jeux.cm2"); check("dossier d'agent", r.status === 200 && text(r.html).includes("Recrue"), String(r.status));
r = await get(HUB, "jeux.class6"); check("annexe en anglais", r.html.includes('<html lang="en"') && text(r.html).includes("The Target") && text(r.html).includes("The Hunt") && !text(r.html).includes("La Cible"));

r = await get(`/univers/partie/${coded}`, "jeux.cm2bis"); check("salon privé fermé à qui n'a pas le code", r.status === 404, String(r.status));
r = await post("/univers", "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : message, pas d'entrée", r.status === 303 && r.loc.includes("erreur="), `${r.status} ${r.loc}`);
r = await post("/univers", "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code, en minuscules : entré", r.status === 303 && r.loc.endsWith(`/univers/partie/${coded}`), `${r.status} ${r.loc}`);

const enter = (who) => post(HUB, who, (f) => f.includes(`value="${open}"`));
r = await enter("jeux.cm2"); check("la partie de la classe attend dans l'annexe", r.status === 303 && r.loc.endsWith(open), `${r.status} ${r.loc}`); await enter("jeux.cm2bis");
r = await get(`/univers/partie/${open}`, "jeux.class6"); check("élève d'une autre classe → 404", r.status === 404, String(r.status));
const suivi = `/enseignant/parties/${open}`;
r = await get(suivi, "univers.autre"); check("un autre enseignant → 404", r.status === 404, String(r.status));
r = await get("/enseignant/parties", "univers.prof"); check("l'enseignant voit ses parties et le formulaire", r.status === 200 && r.html.includes(`href="${suivi}"`) && text(r.html).includes("Ouvrir la partie"), String(r.status));
r = await get("/enseignant/parties", "jeux.cm2"); check("un élève n'entre pas chez l'enseignant", r.status === 307, String(r.status));
r = await post(suivi, "univers.prof", (f) => f.includes("Lancer la partie")); check("départ donné par l'enseignant", (await q("select status s from matches where id = $1", [open]))[0].s === "PLAYING", `${r.status}`);
r = await get(`/api/parties/${open}`, "jeux.cm2"); const v = JSON.parse(r.html); check("la partie est lancée, à choisir", v.status === "PLAYING" && v.step === "choose", r.html.slice(0, 200));
check("rien ne dit qui est un guerrier de l'arène, aucune réponse, aucun compte", !/"(bot|skill|expected|seed|correct|studentId|userId)":|Test-jeux/i.test(r.html));
r = await get(`/api/parties/${open}?v=${v.version}`, "jeux.cm2"); check("rien de neuf : réponse vide", r.status === 204, String(r.status));
r = await get(`/univers/partie/${open}`, "univers.prof"); check("l'enseignant regarde la partie", r.status === 200, String(r.status));
r = await get(suivi, "univers.prof"); check("bilan : deux élèves", text(r.html).includes("Manche 1") && (r.html.match(/\/eleve\//g) ?? []).length >= 2);
await post(`/enseignant/parties/${drop}`, "univers.prof", (f) => f.includes("Arrêter la partie")); check("partie arrêtée par l'enseignant", (await q("select status s from matches where id = $1", [drop]))[0].s === "CANCELLED");

const mode = (await q("select m.id from play_modes m join universes u on u.id = m.universe_id where u.code = 'classe-furtive' and m.code = 'la-cible'"))[0].id, fiche = `/admin/univers/${mode}`;
r = await get("/admin/univers", "jeux.cm2"); check("l'administration des univers est fermée aux élèves", r.status === 307, String(r.status));
r = await get("/admin/univers", "e2e.admin"); check("administration : 210 modes", r.status === 200 && text(r.html).includes("210 modes"), `${r.status} ${r.loc}`);
r = await post(fiche, "e2e.admin", (f) => f.includes('name="r.rounds"'), { "r.rounds": "7", note: "essai" }); check("nouvelle version des règles", (await q("select count(*)::int n from play_mode_versions where mode_id = $1", [mode]))[0].n === 2, String(r.status));
r = await post(fiche, "e2e.admin", (f) => f.includes('name="r.rounds"'), { "r.rounds": "9999" }); check("règle hors limites refusée", (await q("select count(*)::int n from play_mode_versions where mode_id = $1", [mode]))[0].n === 2, String(r.status));
await post(fiche, "e2e.admin", (f) => f.includes("Remettre en service")); r = await get(fiche, "e2e.admin"); check("retour à la première version", /Règles en service[\s\S]{0,200}Version 1/.test(text(r.html)));
await post(fiche, "e2e.admin", (f) => f.includes("Fermer ce mode")); r = await get(`${HUB}/la-cible`, "jeux.cm2"); check("mode fermé : plus d'entrée", r.status === 404, String(r.status));
r = await get(`/univers/partie/${open}`, "jeux.cm2"); check("la partie en cours continue", r.status === 200, String(r.status));
await post(fiche, "e2e.admin", (f) => f.includes("Ouvrir ce mode")); r = await get(`${HUB}/la-cible`, "jeux.cm2"); check("mode rouvert", r.status === 200, String(r.status));
await done("16 univers");
