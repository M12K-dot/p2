// Le Bureau des Ombres : mur des affaires, dossiers, parties à chaque étape, salons, enseignant, anglais, fermeture d'un mode.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HUB = "/univers/bureau-des-ombres", { modes, played, open, coded, code } = state().bureau, bad = /undefined|NaN|\[object Object\]/;
const words = (h) => text(h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " "));
let r = await get(HUB); check("sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail : le Bureau a son entrée", r.status === 200 && r.html.includes(`href="${HUB}"`), String(r.status));
r = await get(HUB, "jeux.cm2"); check("mur : une photo par mode", r.status === 200 && modes.every((m) => r.html.includes(`href="${HUB}/${m}"`)) && !bad.test(words(r.html)), String(r.status));
r = await get(HUB, "univers.prof"); check("un enseignant n'entre pas dans le Bureau", r.status === 307, String(r.status));
r = await get(`${HUB}/dossier`, "jeux.cm2"); check("casier", r.status === 200 && !bad.test(words(r.html)), String(r.status));
r = await get(`${HUB}/constructor`, "jeux.cm2"); check("mode inconnu → 404", r.status === 404, String(r.status));
for (const m of modes) {
  r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`${m} : dossier`, r.status === 200 && r.html.includes('id="ouvrir"') && words(r.html).includes("Des guerriers de l'arène prennent les places libres") && !bad.test(words(r.html)), String(r.status));
  for (const [k, id] of Object.entries(played[m]).filter(([k]) => k !== "en")) { r = await get(`/univers/partie/${id}`, `ombre.${k}`); check(`${m} : ${k}`, r.status === 200 && r.html.includes('class="ombres"') && !bad.test(words(r.html)) && !(k === "end" || /status\\?":\\?"FINISHED/.test(r.html) ? /"(bot|expected|seed|studentId|userId)\\?":/ : /"(bot|skill|expected|seed|studentId|userId)\\?":/).test(r.html), `${r.status} ${words(r.html).match(bad) ?? ""}`); }
  r = await get(`/univers/partie/${played[m].en}`, "jeux.class6"); check(`${m} : en anglais`, r.status === 200 && r.html.includes('<html lang="en"') && !/Manche|Valider|Carnet|manche \d/.test(words(r.html)), String(r.status));
  r = await get(`/univers/partie/${played[m].first}`, "jeux.cm2bis"); check(`${m} : fermé aux autres élèves`, r.status === 404, String(r.status));
}
r = await get(HUB, "jeux.class6"); check("mur en anglais", text(r.html).includes("The Suspect List") && !text(r.html).includes("La Liste des suspects"));
r = await get(`/univers/partie/${coded}`, "jeux.cm2"); check("salle d'attente : le code est montré à l'hôte", r.status === 200 && r.html.includes(code));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : message, au Bureau", r.status === 303 && r.loc.includes(`${HUB}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code : entré", r.status === 303 && r.loc.endsWith(coded), `${r.status} ${r.loc}`);
for (const who of ["jeux.cm2", "jeux.cm2bis"]) { r = await post(HUB, who, (f) => f.includes(`value="${open}"`)); check(`affaire de la classe : ${who} entre`, r.status === 303 && r.loc.endsWith(open), `${r.status} ${r.loc}`); }
r = await post(`/enseignant/parties/${open}`, "univers.prof", (f) => f.includes("Lancer la partie")); check("l'enseignant lance", (await q("select status s from matches where id = $1", [open]))[0].s === "PLAYING", String(r.status));
r = await get(`/univers/partie/${open}`, "univers.prof"); check("l'enseignant regarde, sans rôle ni pièce ouverte", r.status === 200 && !bad.test(words(r.html)), String(r.status));
const v = JSON.parse((await get(`/api/parties/${open}`, "univers.prof")).html); check("sa vue ne dit pas les rôles", v.world.mine === null && v.world.truth === null && v.world.pieces.every((p) => p.w === null));
r = await get("/enseignant/parties", "univers.prof"); check("formulaire de classe : modes du Bureau", text(r.html).includes("Le Témoin mystère"), String(r.status));
const mode = (await q("select m.id from play_modes m join universes u on u.id = m.universe_id where u.code = 'bureau-des-ombres' and m.code = 'la-liste-des-suspects'"))[0].id, fiche = `/admin/univers/${mode}`;
r = await get(fiche, "e2e.admin"); check("réglages : chaque règle a son nom", r.status === 200 && text(r.html).includes("Suspects, partie complète"), String(r.status));
await post(fiche, "e2e.admin", (f) => f.includes("Fermer ce mode")); r = await get(`${HUB}/la-liste-des-suspects`, "jeux.cm2"); check("mode fermé : plus d'entrée", r.status === 404, String(r.status));
await post(fiche, "e2e.admin", (f) => f.includes("Ouvrir ce mode")); r = await get(`${HUB}/la-liste-des-suspects`, "jeux.cm2"); check("mode rouvert", r.status === 200, String(r.status));
await done("17 bureau des ombres");
