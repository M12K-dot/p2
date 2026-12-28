// La Loi des Barrières, grande campagne : entrer par code, voir sans fuite, réglages en base, page de l'admin, droits.
import { check, done, get, post, state, text } from "./lib.mjs";

const HUB = "/univers/academie-des-sceaux", ICI = `${HUB}/barrieres`, ADMIN = "/admin/univers/barrieres", { campagne, codeCampagne } = state().academie;
let r = await get(ICI); check("campagnes sans session → connexion", r.status === 307 && r.loc.includes("/connexion"), `${r.status} ${r.loc}`);
r = await get(`${HUB}/la-loi-des-barrieres`, "jeux.cm2"); check("le mode mène à la grande campagne", r.status === 200 && r.html.includes(`href="${ICI}"`), String(r.status));
r = await get(ICI, "jeux.cm2"); check("la liste montre la campagne ouverte", r.status === 200 && r.html.includes(`href="${ICI}/${campagne}"`), String(r.status));
r = await get(`${ICI}/${campagne}`, "jeux.cm2bis"); check("campagne fermée à qui n'est pas inscrit", r.status === 404 || (r.status === 307 && !r.html.includes("Élan")), String(r.status));
r = await get(`/api/barrieres/${campagne}`, "jeux.cm2bis"); check("son état aussi", r.status === 404, String(r.status));
r = await get(`/api/barrieres/${campagne}`); check("état sans session refusé", r.status === 401, String(r.status));
r = await post(ICI, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: "ZZZZZZ" }); check("mauvais code : un message, pas d'entrée", r.status === 303 && r.loc.startsWith(`${ICI}?erreur=`), `${r.status} ${r.loc}`);
r = await post(ICI, "jeux.cm2bis", (f) => f.includes('name="code"'), { code: codeCampagne.toLowerCase() }); check("bon code : entré", r.status === 303 && r.loc.endsWith(`${ICI}/${campagne}`), `${r.status} ${r.loc}`);
r = await get(`${ICI}/${campagne}`, "jeux.cm2bis"); check("la campagne s'affiche", r.status === 200 && r.html.includes('class="sceaux"') && !/undefined/.test(text(r.html.replace(/<script[\s\S]*?<\/script>/g, ""))), String(r.status));
r = await get(`/api/barrieres/${campagne}`, "jeux.cm2bis"); check("l'état ne dit ni réponse, ni niveau, ni qui est un guerrier", r.status === 200 && !/"(solution|expected|seed|skill|niveau|guerrier|studentId|marques)":/.test(r.html), String(r.status));
const v = JSON.parse(r.html).version; r = await get(`/api/barrieres/${campagne}?v=${v}`, "jeux.cm2bis"); check("rien de neuf : réponse vide", r.status === 204, String(r.status));
r = await get(ICI, "jeux.class6"); check("campagnes en anglais", r.status === 200 && r.html.includes('<html lang="en"') && !text(r.html).includes("Ouvrir une campagne"), String(r.status));

for (const p of [ADMIN, `${ADMIN}/reglages`, `${ADMIN}/${campagne}`, "/enseignant/parties/barrieres"]) { r = await get(p, "jeux.cm2"); check(`élève refusé : ${p}`, r.status !== 200, String(r.status)); }
r = await get(ADMIN, "e2e.admin"); check("admin : toutes les campagnes", r.status === 200 && r.html.includes(`${ADMIN}/${campagne}`), String(r.status));
r = await get(`${ADMIN}/${campagne}`, "e2e.admin"); check("admin : le bilan", r.status === 200 && text(r.html).includes("Élèves inscrits"), String(r.status));
// l'outil commun lit les cases et les champs ; les listes déroulantes, il faut lui dire leur valeur
r = await get(`${ADMIN}/reglages`, "e2e.admin"); const listes = Object.fromEntries([...r.html.matchAll(/<select[^>]*name="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)].map((m) => [m[1], (m[2].match(/<option[^>]*value="([^"]*)"[^>]*selected|<option[^>]*selected[^>]*value="([^"]*)"/) ?? []).slice(1).find(Boolean) ?? "1"]));
const regler = (n) => post(`${ADMIN}/reglages`, "e2e.admin", (f) => f.includes('name="n.points.territoire"') || f.includes('name="n.campagne.jours"') || f.includes('name="n.elan.jour"'), { ...listes, "n.elan.jour": String(n), note: "essai" });
r = await regler(7); check("admin : un réglage changé sans toucher au code", r.status === 200 && /Version \d+ enregistrée/.test(text(r.html)), r.html.match(/role="(?:alert|status)"[^>]*>[^<]{0,120}/)?.[0] ?? String(r.status));
r = await get(`${ADMIN}/reglages`, "e2e.admin"); check("le nouveau nombre est en service", /name="n\.elan\.jour"[^>]*value="7"|value="7"[^>]*name="n\.elan\.jour"/.test(r.html));
r = await regler(999); check("un nombre hors bornes est refusé", r.status === 200 && !/enregistrée/.test(text(r.html).match(/role="(alert|status)"[^>]*>[^<]*/)?.[0] ?? ""), String(r.status));
r = await get(`${ADMIN}/reglages`, "e2e.admin"); check("et rien n'a changé", /name="n\.elan\.jour"[^>]*value="7"|value="7"[^>]*name="n\.elan\.jour"/.test(r.html));
await done("18 la loi des barrières");
