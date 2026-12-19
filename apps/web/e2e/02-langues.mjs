// Inscription avec classe et série, interface française ou anglaise, chapitres de sa classe seulement.
import { check, done, get, post, state } from "./lib.mjs";

const L = state().levels;
const reg = (u, levelId, trackId = "") => post("/inscription?profil=eleve", null, (f) => f.includes('name="levelId"'), { kind: "STUDENT", username: u, password: "maths2026x", displayName: "Testeur", levelId, trackId });
const sess = (r) => r.cookies.find((c) => c.startsWith("p2_session="));

let r = await reg("e2e.p1", L.PREMIERE.id); check("Première sans série refusée", r.status === 200 && r.html.includes("Choisis ta série"), String(r.status));
r = await reg("e2e.p1c", L.PREMIERE.id, L.PREMIERE.tracks.C); const p1c = sess(r); check("inscription Première C", r.status === 303 && Boolean(p1c), `${r.status} ${r.loc}`);
r = await reg("e2e.p1x", L.PREMIERE.id, L.FORM_4.id); check("série étrangère à la classe refusée", r.status === 200 && r.html.includes("Série"), String(r.status));
r = await reg("e2e.seconde", L.SECONDE.id); const sec = sess(r);
r = await reg("e2e.form4", L.FORM_4.id); const f4 = sess(r);
check("inscriptions Seconde et Form 4", Boolean(sec && f4));

r = await get("/eleve", f4);
check("élève anglophone : interface en anglais", r.status === 200 && r.html.includes('<html lang="en"') && r.html.includes("My journey") && r.html.includes("Your subjects"), String(r.status));
check("élève anglophone : aucun chapitre de Seconde", !r.html.includes("equations-second-degre"));
r = await get("/eleve", sec);
check("élève de Seconde : français, maths listées", r.html.includes('<html lang="fr"') && r.html.includes("Mon aventure") && r.html.includes("/eleve/chapitre/equations-second-degre"));
r = await get("/eleve/chapitre/equations-second-degre", p1c); check("chapitre de Seconde → 404 pour la Première C", r.status === 404, String(r.status));
r = await get("/eleve/chapitre/equations-second-degre/lecon/comprendre", sec); check("leçon en français", r.status === 200 && r.html.includes("À toi de jouer"), String(r.status));
r = await post("/eleve", sec, (f) => f.includes('name="locale"'));
const lang = r.cookies.find((c) => c.startsWith("p2_lang=")); check("le sélecteur pose le cookie de langue", lang === "p2_lang=en", `${r.status} ${r.cookies}`);
r = await get("/eleve/chapitre/equations-second-degre", `${sec}; ${lang}`); check("choix explicite prioritaire : chapitre en anglais", r.html.includes('<html lang="en"') && r.html.includes("My skills"));
r = await get("/connexion", null, { "accept-language": "en-GB,en;q=0.9" }); check("visiteur anglophone : lang=en", r.html.includes('<html lang="en"'));
r = await get("/connexion", null, { "accept-language": "fr-CM,fr;q=0.9" }); check("visiteur francophone : lang=fr", r.html.includes('<html lang="fr"'));
await done("02 langues");
