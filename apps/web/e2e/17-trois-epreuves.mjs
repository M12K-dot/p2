// Les Trois Épreuves : affiche, val, douze étapes, carnet, salon avec code, partie de classe, enseignant, anglais, images.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HUB = "/univers/trois-epreuves", { open, coded, code, solo } = state().epreuves, MODES = ["examen-ecrit", "voile-d-illusion", "test-de-strategie", "equipes-de-trois", "foret-de-la-mort", "parchemins-sacres", "champ-des-pieges", "mission-d-infiltration", "mission-de-livraison", "eliminatoires", "tournoi-final", "la-grande-promotion"];
let r = await get(HUB); check("le val sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("affiche sur le seuil", r.status === 200 && r.html.includes(`href="${HUB}"`), String(r.status));
r = await get(HUB, "jeux.cm2"); check("val : douze étapes, dans l'ordre des trois épreuves", r.status === 200 && MODES.every((m, i) => { const a = r.html.indexOf(`href="${HUB}/${m}"`); return a > 0 && (!i || a > r.html.indexOf(`href="${HUB}/${MODES[i - 1]}"`)); }), String(r.status));
check("parties en cours et partie de la classe annoncées", r.html.includes(`href="/univers/partie/${solo["champ-des-pieges"]}"`) && r.html.includes(`value="${open}"`));
const images = [...new Set([...r.html.matchAll(/src="(\/univers\/trois-epreuves\/[a-z0-9-]+\.webp)"/g)].map((m) => m[1]))]; check("seize images au moins sur le val", images.length >= 16, images.length);
for (const n of ["val", "aube", "jour", "soir"]) images.push(`${HUB}/${n}.webp`);
const got = await Promise.all([...new Set(images)].map((i) => get(i, "jeux.cm2"))); check("toutes les images existent", got.every((x) => x.status === 200 && x.headers.get("content-type")?.includes("webp")), got.map((x) => x.status).join(" "));
for (const m of MODES) { r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`invitation : ${m}`, r.status === 200 && r.html.includes('id="invitation"') && r.html.includes(`${HUB}/${m}.webp`), String(r.status)); }
r = await get(`${HUB}/toString`, "jeux.cm2"); check("étape inconnue → 404", r.status === 404, String(r.status));
r = await get(`${HUB}/carnet`, "jeux.cm2"); check("carnet de route", r.status === 200 && text(r.html).includes("Aspirant"), String(r.status));
r = await get(HUB, "jeux.class6"); check("val en anglais", r.html.includes('<html lang="en"') && text(r.html).includes("The Three Trials") && !/Les Trois Épreuves|Choisis|Épreuve/.test(text(r.html).replace(/<script[\s\S]*?<\/script>/g, "")), String(r.status));

r = await get(`/univers/partie/${coded}`, "jeux.cm2bis"); check("salon privé fermé à qui n'a pas le code", r.status === 404, String(r.status));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : on reste au val, avec un message", r.status === 303 && r.loc.includes(`${HUB}?erreur=`), `${r.status} ${r.loc}`);
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code : entré", r.status === 303 && r.loc.endsWith(`/univers/partie/${coded}`), `${r.status} ${r.loc}`);
r = await get(`/univers/partie/${coded}`, "jeux.cm2"); check("salon : code, équipe et place libre", r.html.includes(code) && text(r.html).includes("Équipe 1"), String(r.status));
for (const id of Object.values(solo)) { r = await get(`/univers/partie/${id}`, "jeux.cm2"); check("partie seule : l'écran de jeu de cet univers", r.status === 200 && r.html.includes('class="epreuves"') && r.html.includes("data-valider"), String(r.status)); }

const enter = (who) => post(HUB, who, (f) => f.includes(`value="${open}"`)), suivi = `/enseignant/parties/${open}`;
r = await enter("jeux.cm2"); check("la partie de la classe attend au val", r.status === 303 && r.loc.endsWith(open), `${r.status} ${r.loc}`); await enter("jeux.cm2bis");
r = await get("/enseignant/parties", "epreuves.prof"); check("l'enseignant peut choisir un mode de cet univers", r.status === 200 && text(r.html).includes("Les Trois Épreuves"), String(r.status));
r = await post(suivi, "epreuves.prof", (f) => f.includes("Lancer la partie")); check("départ donné par l'enseignant", (await q("select status s from matches where id = $1", [open]))[0].s === "PLAYING", `${r.status}`);
r = await get(`/api/parties/${open}`, "jeux.cm2"); const v = JSON.parse(r.html); check("lancée, à choisir, équipes complètes", v.status === "PLAYING" && v.step === "choose" && v.seats.length % 3 === 0, r.html.slice(0, 200));
check("rien ne dit qui est un guerrier de l'arène, aucune réponse, aucun compte", !/"(bot|skill|expected|seed|correct|fair|studentId|userId)":|Test-jeux/i.test(r.html));
r = await get(`/univers/partie/${open}`, "epreuves.prof"); check("l'enseignant regarde la partie", r.status === 200 && r.html.includes('class="epreuves"'), String(r.status));
r = await get(`/univers/partie/${open}`, "jeux.class6"); check("élève d'une autre classe → 404", r.status === 404, String(r.status));
await done("17 trois épreuves");
