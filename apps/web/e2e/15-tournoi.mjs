// Tournoi suprême : accueil, combat immédiat, grand tournoi, combattant, droits, anglais.
import { check, done, get, post, q, text } from "./lib.mjs";

const HUB = "/eleve/tournoi", kind = (k) => (f) => f.includes(`value="${k}"`);
let r = await get(HUB); check("tournoi sans session → connexion", r.status === 307 && r.loc.endsWith("/connexion"), `${r.status} ${r.loc}`);
r = await get(HUB, "jeux.cm2"); check("accueil : combat immédiat, grand tournoi, règles", r.status === 200 && ["Combat immédiat", "Tournoi suprême"].every((m) => text(r.html).includes(m)) && r.html.includes('value="QUICK"') && r.html.includes('value="WEEKLY"'), String(r.status));
r = await get("/eleve", "jeux.cm2"); check("la carte du tournoi est sur le tableau de bord", r.html.includes(`href="${HUB}"`));
r = await post(HUB, "jeux.cm2", kind("QUICK"));
check("combat immédiat : l'arène s'ouvre", r.status === 303 && /^\/eleve\/tournoi\/[0-9a-f-]{36}$/.test(r.loc), `${r.status} ${r.loc}`);
const salle = r.loc;
r = await post(HUB, "jeux.cm2bis", kind("QUICK")); check("un camarade du même niveau rejoint la même arène", r.loc === salle, r.loc);
r = await get(salle, "jeux.form3"); check("arène d'un autre niveau → 404", r.status === 404, String(r.status));
r = await get(`${HUB}/00000000-0000-4000-8000-000000000000`, "jeux.cm2"); check("arène inventée → 404", r.status === 404, String(r.status));
r = await get(`${HUB}/abc`, "jeux.cm2"); check("adresse mal formée → 404", r.status === 404, String(r.status));
await q("update arena_tournaments set starts_at = now() - interval '1 second' where id = $1", [salle.split("/").pop()]);
r = await get(salle, "jeux.cm2"); check("départ : seize combattants, premier assaut", r.status === 200 && text(r.html).includes("Assaut 1"), String(r.status));
check("rien ne dit qui est un guerrier de l'arène, aucune réponse, aucun compte", !/\bbots?\b|TRES_FORT|MOYEN|\\?"(expected|seed|correct|studentId|botLevel)\\?":|cm2bis/i.test(r.html));
const n = await q("select count(*)::int n, count(student_id)::int h from arena_fighters where tournament_id = $1", [salle.split("/").pop()]); check("deux élèves et quatorze guerriers", n[0].n === 16 && n[0].h === 2, JSON.stringify(n[0]));
r = await post(HUB, "jeux.form3", kind("WEEKLY")); check("inscription au grand tournoi", r.status === 303, `${r.status} ${r.loc}`);
r = await get(HUB, "jeux.form3"); check("accueil en anglais, inscrit", r.html.includes('<html lang="en"') && !r.html.includes('value="WEEKLY"') && !/Grand tournoi|Combat immédiat/.test(text(r.html)));
const noms = (h) => [...h.matchAll(/name="seed" value="(\d+)"/g)].map((m) => m[1]);
r = await get(`${HUB}/combattant`, "jeux.cm2"); const six = noms(r.html); check("six combattants au choix", six.length === 6, String(six.length));
const autre = noms((await get(`${HUB}/combattant`, "jeux.cm2bis")).html)[0];
r = await post(`${HUB}/combattant`, "jeux.cm2", (f) => f.includes('name="seed"'), { seed: autre }); check("le combattant d'un autre n'est pas pris", (await q("select fighter_seed s from students where pseudonym = 'Test-jeux-cm2'"))[0].s !== Number(autre), `${r.status}`);
r = await post(`${HUB}/combattant`, "jeux.cm2", (f) => f.includes(`value="${six[2]}"`)); check("combattant choisi", (await q("select fighter_seed s from students where pseudonym = 'Test-jeux-cm2'"))[0].s === Number(six[2]), `${r.status} ${r.loc}`);
r = await get("/eleve/classement", "jeux.cm2"); check("classement du niveau et lien vers le tournoi", text(r.html).includes("Tous les élèves de CM2") && r.html.includes(`href="${HUB}"`));
await done("15 tournoi");
