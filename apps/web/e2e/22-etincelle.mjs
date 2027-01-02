// L'Âge de l'Étincelle : affiche, vallée, fiches, établi, salon, partie, fin, enseignant, droits, anglais.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HUB = "/univers/age-de-l-etincelle", { open, coded, over, code } = state().etincelle, NAME = "L'Âge de l'Étincelle";
// le texte que l'élève voit : sans les scripts, qui portent aussi des données
const seen = (h) => text(h.replace(/<script[\s\S]*?<\/script>/g, " ")), plain = (h) => seen(h).replaceAll("’", "'"), whole = (h) => !/undefined|NaN|\[object/.test(seen(h));
let r = await get(HUB); check("vallée sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail : les deux univers ouverts ont leur affiche", r.status === 200 && r.html.includes(`href="${HUB}"`) && r.html.includes('href="/univers/classe-furtive"') && plain(r.html).includes(NAME), String(r.status));
r = await get(HUB, "jeux.cm2"); const MODES = (await q("select m.code, m.name from play_modes m join universes u on u.id = m.universe_id where u.code = 'age-de-l-etincelle' and m.status = 'PUBLISHED' order by m.\"order\""));
check(`vallée : ${MODES.length} chantiers ouverts, tous montrés`, r.status === 200 && MODES.length >= 6 && MODES.every((m) => r.html.includes(`href="${HUB}/${m.code}"`)), String(r.status));
check("vallée : ni texte manquant, ni reste de l'autre univers", whole(r.html) && !/Ébène|annexe/i.test(plain(r.html)));
for (const m of MODES) { r = await get(`${HUB}/${m.code}`, "jeux.cm2"); check(`fiche : ${m.code}`, r.status === 200 && r.html.includes('id="fiche"') && whole(r.html) && plain(r.html).includes("Des guerriers de l'arène prennent les places libres."), String(r.status)); }
for (const m of (await q("select m.code from play_modes m join universes u on u.id = m.universe_id where u.code = 'age-de-l-etincelle' and m.status <> 'PUBLISHED' limit 2"))) { r = await get(`${HUB}/${m.code}`, "jeux.cm2"); check(`mode en construction (${m.code}) → 404`, r.status === 404, String(r.status)); }
r = await get(`${HUB}/etabli`, "jeux.cm2"); check("établi : titre et savoir", r.status === 200 && plain(r.html).includes("point"), String(r.status));
r = await get(HUB, "jeux.class6"); check("vallée en anglais", r.html.includes('<html lang="en"') && plain(r.html).includes("The Rebirth") && !plain(r.html).includes("La Renaissance"));

r = await get(`/univers/partie/${coded}`, "jeux.cm2bis"); check("salon privé fermé à qui n'a pas le code", r.status === 404, String(r.status));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : message dans la vallée", r.status === 303 && r.loc.includes(`${HUB}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code, en minuscules : entré", r.status === 303 && r.loc.endsWith(`/univers/partie/${coded}`), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${coded}`, "jeux.cm2"); check("salon : le code, les deux ateliers, le bon univers", r.status === 200 && r.html.includes("data-code") && plain(r.html).includes("Atelier du Cobalt") && r.html.includes('class="etincelle"'), String(r.status));

const enter = (who) => post(HUB, who, (f) => f.includes(`value="${open}"`));
r = await enter("jeux.cm2"); check("la partie de la classe attend dans la vallée", r.status === 303 && r.loc.endsWith(open), `${r.status} ${r.loc}`); await enter("jeux.cm2bis");
r = await get(`/univers/partie/${open}`, "jeux.class6"); check("élève d'une autre classe → 404", r.status === 404, String(r.status));
r = await get("/enseignant/parties", "univers.prof"); check("l'enseignant voit sa partie et le mode dans le formulaire", r.status === 200 && r.html.includes(`href="/enseignant/parties/${open}"`) && plain(r.html).includes("La Crise énergétique"), String(r.status));
await post(`/enseignant/parties/${open}`, "univers.prof", (f) => f.includes("Lancer la partie")); r = await get(`/api/parties/${open}`, "jeux.cm2"); const v = JSON.parse(r.html);
check("la partie est lancée, à choisir", v.status === "PLAYING" && v.step === "choose" && v.universe === "age-de-l-etincelle", r.html.slice(0, 200));
check("rien ne dit qui est un guerrier de l'arène, aucune réponse, aucun compte", !/"(bot|skill|expected|seed|correct|studentId|userId)":|Test-jeux/i.test(r.html));
r = await get(`/univers/partie/${open}`, "jeux.cm2"); check("écran de partie : choix écrits, sans trou", r.status === 200 && plain(r.html).includes("Souffler sur la braise") && whole(r.html), String(r.status));
r = await get(`/univers/partie/${open}`, "univers.prof"); check("l'enseignant regarde la partie", r.status === 200, String(r.status));
r = await get(`/univers/partie/${over}`, "jeux.cm2"); check("écran de fin : bilan, quartiers, rejouer", r.status === 200 && plain(r.html).includes("Rejouer") && plain(r.html).includes("l'hôpital") && whole(r.html), `${r.status} ${plain(r.html).slice(0, 300)}`);
await done("22 étincelle");
