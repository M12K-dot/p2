// Les Cités Libres : accueil, préparation, parties à chaque étape, monde et guilde par formulaires, salons, enseignant, administration, anglais, fermeture.
import { check, done, get, post, q, state, text } from "./lib.mjs";

const HUB = "/univers/cites-libres", { modes, played, open, coded, code, klass, other } = state().cites, bad = /undefined|NaN|\[object Object\]/;
const words = (h) => text(h.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ")), clean = (r) => r.status === 200 && !bad.test(words(r.html)), why = (r) => `${r.status} ${r.loc ?? ""} ${words(r.html ?? "").match(bad) ?? ""}`;
let r = await get(HUB); check("sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get("/univers", "jeux.cm2"); check("portail : les Cités ont leur entrée", r.status === 200 && r.html.includes(`href="${HUB}"`), why(r));
r = await get(HUB, "jeux.cm2"); check("accueil : une vignette par mode, rangée par quartier", clean(r) && modes.length === 15 && modes.every((m) => r.html.includes(`href="${HUB}/${m}"`)), why(r));
for (const p of [HUB, `${HUB}/monde`, `${HUB}/guilde`]) { r = await get(p, "univers.prof"); check(`un enseignant n'entre pas chez les joueurs : ${p}`, r.status === 307, why(r)); }
r = await get(`${HUB}/passeport`, "jeux.cm2"); check("passeport", clean(r), why(r));
r = await get(`${HUB}/constructor`, "jeux.cm2"); check("mode inconnu → 404", r.status === 404, why(r));
for (const m of modes) {
  r = await get(`${HUB}/${m}`, "jeux.cm2"); check(`${m} : préparation`, clean(r) && r.html.includes('id="ouvrir"') && words(r.html).includes("Des guerriers de l'arène prennent les places libres"), why(r));
  for (const [k, id] of Object.entries(played[m]).filter(([k]) => k !== "en")) { r = await get(`/univers/partie/${id}`, `cite.${k}`); check(`${m} : ${k}`, clean(r) && r.html.includes('class="cites"') && !(k === "end" || /status\\?":\\?"FINISHED/.test(r.html) ? /"(bot|expected|seed|studentId|userId)\\?":/ : /"(bot|skill|expected|seed|studentId|userId)\\?":/).test(r.html), why(r)); }
  r = await get(`/univers/partie/${played[m].en}`, "jeux.class6"); check(`${m} : en anglais`, clean(r) && r.html.includes('<html lang="en"') && !/Manche|Valider|Touche |manche \d|Ta force/.test(words(r.html)), why(r));
  r = await get(`/univers/partie/${played[m].first}`, "jeux.cm2bis"); check(`${m} : fermé aux autres élèves`, r.status === 404, why(r));
}
r = await get(HUB, "jeux.class6"); check("accueil en anglais", words(r.html).includes("The Living World") && !words(r.html).includes("Le Monde vivant"), why(r));

// le monde, par de simples formulaires : tout marche sans JavaScript
r = await get(`${HUB}/monde`, "cite.end"); check("monde : la carte, les décisions, l'histoire", clean(r) && ["Les décisions de la semaine", "La halle du monde", "L'histoire du monde"].every((x) => words(r.html).includes(x)), why(r)); check("la graine du monde ne part jamais", !/graine|\\"seed|"seed/.test(r.html));
const deeds = (await q("select count(*)::int n from free_deeds"))[0].n; check("les parties finies ont laissé leur trace", deeds >= 10, String(deeds));
r = await get(`${HUB}/monde`, "cite.first"); check("monde sans guilde : on propose d'en choisir une", clean(r) && words(r.html).includes("Choisir une guilde"), why(r));
r = await get(`${HUB}/guilde`, "cite.first"); check("guilde : six cités au choix", clean(r) && (r.html.match(/name="cite"/g) ?? []).length >= 5, why(r));
r = await post(`${HUB}/guilde`, "cite.first", (f) => f.includes('name="cite"') && f.includes('value="2"')); check("rejoindre la guilde fondée", r.status === 303 && r.loc.includes("fait=1"), why(r));
r = await get(`${HUB}/guilde`, "cite.first"); check("ma guilde : ses habitants, jamais un vrai nom", clean(r) && words(r.html).includes("Les habitants") && !/Élève test|Test-cite/.test(r.html), why(r));
r = await post(`${HUB}/guilde`, "cite.first", (f) => f.includes('name="metier"'), { metier: "3" }); check("choisir un métier", r.status === 303 && r.loc.includes("fait=1"), why(r));
r = await get(`${HUB}/guilde?fonder=4`, "cite.ask"); check("fonder : l'enseigne se compose avec les pièces du jeu, sans texte libre", clean(r) && r.html.includes('name="nomA"') && !/<input[^>]*type="text"|<textarea/.test(r.html), why(r));
r = await post(`${HUB}/guilde?fonder=4`, "cite.ask", (f) => f.includes('name="nomA"'), { nomA: "7", nomB: "9", forme: "0", motif: "4", teinte: "1", spec: "0", devise: "3", appel: "" }); check("fonder une guilde", r.status === 303 && r.loc.includes("fait=1"), why(r));
r = await post(`${HUB}/guilde`, "cite.ask", (f) => f.includes('name="cite"'), { cite: "2" }); check("changer deux fois la même semaine : pas de bouton, ou un refus clair", r.status !== 303 || r.loc.includes("erreur="), why(r));
r = await post(`${HUB}/monde`, "cite.first", (f) => f.includes('value="loi"')); check("voter une loi", r.status === 303 && (r.loc.includes("fait=1") || r.loc.includes("erreur=")), why(r));
const html = (await get(`${HUB}/monde`, "cite.first")).html, loi = /\bvalue="(\d+)"/.exec(/value="loi"[\s\S]*?(<button[^>]*name="choix"[^>]*>)/.exec(html)?.[1] ?? "")?.[1]; r = await post(`${HUB}/monde`, "cite.first", (f) => f.includes('value="loi"'), { choix: loi }); check("le bulletin est compté", r.status === 303 && r.loc.includes("fait=1") && (await q("select count(*)::int n from free_ballots"))[0].n >= 1, why(r));
r = await post(`${HUB}/monde`, "cite.first", (f) => f.includes('value="loi"'), { choix: "99" }); check("un choix qui n'existe pas est refusé", r.status === 303 && r.loc.includes("erreur="), why(r));
for (let i = 0; i < 9; i++) { r = await post(`${HUB}/monde`, "cite.first", (f) => f.includes('name="donne"'), { donne: "0", prend: "1" }); if (!r.loc.includes("fait=1")) break; } check("échanger jusqu'à n'avoir plus rien : refus clair", r.status === 303 && r.loc.includes("erreur="), why(r));
r = await get(`${HUB}/monde?erreur=${encodeURIComponent("<b>non</b>")}`, "cite.first"); check("un message d'erreur n'est jamais du code", !r.html.includes("<b>non</b>"));

r = await get(`/univers/partie/${coded}`, "jeux.cm2"); check("salle d'attente : le code est montré à l'hôte", r.status === 200 && r.html.includes(code), why(r));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : message, aux Cités", r.status === 303 && r.loc.includes(`${HUB}?erreur=`), why(r));
r = await post(HUB, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: code.toLowerCase() }); check("bon code : entré", r.status === 303 && r.loc.endsWith(coded), why(r));
for (const who of ["jeux.cm2", "jeux.cm2bis"]) { r = await post(HUB, who, (f) => f.includes(`value="${open}"`)); check(`partie de la classe : ${who} entre`, r.status === 303 && r.loc.endsWith(open), why(r)); }
r = await post(`/enseignant/parties/${open}`, "univers.prof", (f) => f.includes("Lancer la partie")); check("l'enseignant lance", (await q("select status s from matches where id = $1", [open]))[0].s === "PLAYING", why(r));
r = await get(`/univers/partie/${open}`, "univers.prof"); check("l'enseignant regarde", clean(r), why(r));
const v = JSON.parse((await get(`/api/parties/${open}`, "univers.prof")).html); check("sa vue ne joue pour aucun camp", v.world.mine === null && v.world.open.length === 0 && v.question === null);
r = await get("/enseignant/parties", "univers.prof"); check("formulaire de classe : modes des Cités, et le monde de la classe", words(r.html).includes("Le monde de votre classe"), why(r));
r = await get("/enseignant/parties/cites", "univers.prof"); check("le monde de la classe, sans bulletin", clean(r) && words(r.html).includes("Les votes restent secrets"), why(r));
r = await get(`/enseignant/parties/cites?classe=${klass}`, "univers.prof"); check("sa classe", clean(r), why(r));
r = await get(`/enseignant/parties/cites?classe=${other}`, "univers.prof"); check("la classe d'un autre → 404", r.status === 404, why(r));
r = await get("/enseignant/parties/cites", "jeux.cm2"); check("un élève n'ouvre pas la page de l'enseignant", r.status === 307, why(r));

const G = "/admin/univers/cites-libres"; r = await get(G, "e2e.admin"); check("administration : réglages du monde, chacun nommé", clean(r) && words(r.html).includes("Semaines par saison") && !/>(perDay|missionEach|petitionEach)</.test(r.html), why(r));
for (const who of ["univers.prof", "jeux.cm2"]) { r = await get(G, who); check(`${who} n'ouvre pas les réglages`, r.status === 307, why(r)); }
await post(G, "e2e.admin", (f) => f.includes('name="pause"'), { pause: "on" }); r = await get(`${HUB}/monde`, "cite.first"); check("vacances : le monde le dit", words(r.html).includes("Le monde est en vacances"), why(r));
check("le réglage est au journal", (await q("select count(*)::int n from audit_logs where action = 'cites.reglages'"))[0].n === 1);
const mode = (await q("select m.id from play_modes m join universes u on u.id = m.universe_id where u.code = 'cites-libres' and m.code = 'la-guilde'"))[0].id, fiche = `/admin/univers/${mode}`;
r = await get(fiche, "e2e.admin"); check("réglages d'un mode : chaque règle a son nom", r.status === 200 && words(r.html).includes("Manches où un voyageur attend"), why(r));
await post(fiche, "e2e.admin", (f) => f.includes("Fermer ce mode")); r = await get(`${HUB}/la-guilde`, "jeux.cm2"); check("mode fermé : plus d'entrée", r.status === 404, why(r));
await post(fiche, "e2e.admin", (f) => f.includes("Ouvrir ce mode")); r = await get(`${HUB}/la-guilde`, "jeux.cm2"); check("mode rouvert", r.status === 200, why(r));
await done("18 cités libres");
