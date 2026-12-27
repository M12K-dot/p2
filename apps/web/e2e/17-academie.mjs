// Univers 4 : portail, concession, seuils, carnet, salon par code, partie, anglais, droits.
import { check, done, get, post, state, text } from "./lib.mjs";

const HUB = "/univers/academie-des-sceaux", { coded, code, modes } = state().academie;
let r = await get(HUB); check("académie sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail : les deux univers ouverts, chacun son affiche", r.status === 200 && r.html.includes(`href="${HUB}"`) && r.html.includes('href="/univers/classe-furtive"'), String(r.status));
r = await get(HUB, "jeux.cm2"); check(`concession : ${modes.length} portails`, r.status === 200 && modes.every((m) => r.html.includes(`href="${HUB}/${m}"`)), String(r.status));
for (const m of modes) { r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`seuil : ${m}`, r.status === 200 && r.html.includes('id="soiree"') && !/undefined/.test(text(r.html.replace(/<script[\s\S]*?<\/script>/g, ""))), String(r.status)); }
for (const m of ["la-cible", "constructor", "nimporte"]) { r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`mode inconnu ici → 404 : ${m}`, r.status === 404, String(r.status)); }
r = await get(`${HUB}/carnet`, "jeux.cm2"); check("carnet de sceaux", r.status === 200 && text(r.html).includes("Novice"), String(r.status));
r = await get(HUB, "jeux.class6"); check("académie en anglais", r.html.includes('<html lang="en"') && text(r.html).includes("Tournament of Schools") && !text(r.html).includes("Tournoi des"));
r = await get(`/univers/partie/${coded}`, "jeux.cm2bis"); check("salon fermé à qui n'a pas le code", r.status === 404, String(r.status));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : on revient à l'académie avec un message", r.status === 303 && r.loc.startsWith(`${HUB}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code : entré", r.status === 303 && r.loc.endsWith(`/univers/partie/${coded}`), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${coded}`, "jeux.cm2"); check("salon dans le style de l'académie", r.status === 200 && r.html.includes('class="sceaux"') && r.html.includes("data-code") && text(r.html).includes("guerriers de l'arène"), String(r.status));
await done("17 académie");
