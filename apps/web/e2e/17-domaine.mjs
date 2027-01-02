// Le Domaine : affiche, nuit heure par heure, fiches, trousseau, salon, partie, fin, enseignant, administration, droits, anglais.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HUB = "/univers/domaine", { open, coded, over, code } = state().domaine, NAME = "Le Domaine";
// le texte que l'élève voit : sans les scripts, qui portent aussi des données
const seen = (h) => text(h.replace(/<script[\s\S]*?<\/script>/g, " ")), plain = (h) => seen(h).replaceAll("’", "'"), whole = (h) => !/undefined|NaN|\[object/.test(seen(h));
let r = await get(HUB); check("le domaine sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail : Le Domaine a son affiche, à côté des autres", r.status === 200 && r.html.includes(`href="${HUB}"`) && r.html.includes('href="/univers/classe-furtive"') && plain(r.html).includes(NAME), String(r.status));
const MODES = await q("select m.code, m.name from play_modes m join universes u on u.id = m.universe_id where u.code = 'domaine' and m.status = 'PUBLISHED' order by m.\"order\"");
r = await get(HUB, "jeux.cm2"); check("la nuit : quinze modes ouverts, tous montrés", r.status === 200 && MODES.length === 15 && MODES.every((m) => r.html.includes(`href="${HUB}/${m.code}"`)), `${r.status} ${MODES.length}`);
check("la nuit : les cinq heures, rien qui manque, aucun reste d'un autre univers", whole(r.html) && ["19 h", "22 h", "Minuit", "3 h", "L'aube"].every((x) => plain(r.html).replaceAll(" ", " ").includes(x)) && !/Ébène|annexe|Port-Brume|Cratère/i.test(plain(r.html)));
for (const m of MODES) { r = await get(`${HUB}/${m.code}`, "jeux.cm2"); check(`fiche : ${m.code}`, r.status === 200 && r.html.includes('id="fiche"') && whole(r.html) && plain(r.html).includes("guerriers de l'arène"), String(r.status)); }
r = await get(`${HUB}/la-cible`, "jeux.cm2"); check("un mode d'un autre univers → 404", r.status === 404, String(r.status));
r = await get(`${HUB}/trousseau`, "jeux.cm2"); check("trousseau : titre et points", r.status === 200 && plain(r.html).includes("Bonnet de nuit") && whole(r.html), String(r.status));
r = await get(HUB, "jeux.class6"); check("la nuit en anglais", r.html.includes('<html lang="en"') && plain(r.html).includes("The Forbidden Door") && !plain(r.html).includes("La Porte interdite") && whole(r.html), plain(r.html).slice(0, 300));
for (const m of MODES) { r = await get(`${HUB}/${m.code}`, "jeux.class6"); check(`fiche en anglais : ${m.code}`, r.status === 200 && whole(r.html) && !plain(r.html).includes("guerriers"), String(r.status)); }

r = await get(`/univers/partie/${coded}`, "jeux.cm2bis"); check("salon privé fermé à qui n'a pas le code", r.status === 404, String(r.status));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : message sur la page du domaine", r.status === 303 && r.loc.includes(`${HUB}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code, en minuscules : entré", r.status === 303 && r.loc.endsWith(`/univers/partie/${coded}`), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${coded}`, "jeux.cm2"); check("salon : le code, et l'habit du domaine", r.status === 200 && r.html.includes("data-code") && /class="[^"]*domaine/.test(r.html) && whole(r.html), String(r.status));

const enter = (who) => post(HUB, who, (f) => f.includes(`value="${open}"`));
r = await enter("jeux.cm2"); check("la partie de la classe attend sur la page du domaine", r.status === 303 && r.loc.endsWith(open), `${r.status} ${r.loc}`); await enter("jeux.cm2bis");
r = await get(`/univers/partie/${open}`, "jeux.class6"); check("élève d'une autre classe → 404", r.status === 404, String(r.status));
r = await get("/enseignant/parties", "univers.prof"); check("l'enseignant voit sa partie et le mode dans le formulaire", r.status === 200 && r.html.includes(`href="/enseignant/parties/${open}"`) && plain(r.html).includes("La Porte interdite"), String(r.status));
await post(`/enseignant/parties/${open}`, "univers.prof", (f) => f.includes("Lancer la partie")); const views = []; for (const who of ["jeux.cm2", "jeux.cm2bis"]) { r = await get(`/api/parties/${open}`, who); views.push(JSON.parse(r.html)); check(`rien ne dit qui est un guerrier, aucune réponse, aucun compte (${who})`, !/"(bot|skill|expected|seed|correct|studentId|userId)":|Test-jeux/i.test(r.html)); }
const v = views[0]; check("la partie est lancée, à choisir", v.status === "PLAYING" && v.step === "choose" && v.universe === "domaine", JSON.stringify(v).slice(0, 200));
check("la taupe : chacun ne connaît que son propre rôle", views.every((x) => x.world.agents.filter((a, i) => i !== x.me && a.mole !== null).length === 0 && typeof x.world.mole === "boolean"), JSON.stringify(v.world.agents).slice(0, 300));
r = await get(`/univers/partie/${open}`, "jeux.cm2"); check("écran de partie : des choix écrits, sans trou", r.status === 200 && whole(r.html), String(r.status));
r = await get(`/univers/partie/${open}`, "univers.prof"); check("l'enseignant regarde la partie", r.status === 200 && whole(r.html), String(r.status));
r = await get(`/univers/partie/${over}`, "jeux.cm2"); check("écran de fin : bilan et rejouer", r.status === 200 && plain(r.html).includes("Rejouer") && whole(r.html), `${r.status} ${plain(r.html).slice(0, 300)}`);
r = await get(`/univers/partie/${over}`, "jeux.cm2bis"); check("la partie finie d'un autre → 404", r.status === 404, String(r.status));
await done("17 domaine");
