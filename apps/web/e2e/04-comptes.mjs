// Comptes : liaison parent par code, classes et devoirs, établissement, administration des comptes ; chaque refus est vérifié.
import { C, check, codeIn, done, get, post, q, signup, state, text } from "./lib.mjs";

const L = state().levels;
await signup("eleve", "eleve", { kind: "STUDENT", username: "e2e5.eleve", password: "maths2026x", displayName: "Awa", levelId: L.SECONDE.id });
await signup("eleve2", "eleve", { kind: "STUDENT", username: "e2e5.eleve2", password: "maths2026x", displayName: "Carine", levelId: L.PREMIERE.id, trackId: L.PREMIERE.tracks.C });
await signup("parent", "parent", { kind: "PARENT", email: "e2e5.parent@exemple.cm", password: "maths2026x", displayName: "Mme Ngo" });
await signup("parent2", "parent", { kind: "PARENT", email: "e2e5.parent2@exemple.cm", password: "maths2026x", displayName: "M. Eto" });
await signup("prof", "enseignant", { kind: "TEACHER", email: "e2e5.prof@exemple.cm", password: "maths2026x", displayName: "M. Fotso" });
await signup("prof2", "enseignant", { kind: "TEACHER", email: "e2e5.prof2@exemple.cm", password: "maths2026x", displayName: "Mme Biya" });
check("6 inscriptions par formulaire", ["eleve", "eleve2", "parent", "parent2", "prof", "prof2"].every((k) => C[k]));
const [{ user_id: sid }] = await q(`select s.user_id from students s join users u on u.id=s.user_id where u.username=$1`, ["e2e5.eleve"]);

// Famille
let r = await get("/eleve/famille", "eleve"); check("page Ma famille", r.status === 200 && text(r.html).includes("Aucun parent"), String(r.status));
r = await post("/eleve/famille", "eleve", (f) => f.includes("Créer un code pour mon parent"), {});
const pcode = codeIn(r.html); check("code parent affiché une fois", Boolean(pcode), r.html.slice(0, 200));
r = await post("/parent", "parent", (f) => f.includes('name="code"'), { code: "ZZZZ-ZZZZ" }); check("code faux refusé", text(r.html).includes("Code inconnu ou expiré"));
r = await post("/parent", "parent", (f) => f.includes('name="code"'), { code: pcode }); check("parent associé", text(r.html).includes("Votre enfant est associé"));
r = await get("/parent", "parent"); check("enfant listé chez le parent", r.html.includes(`/parent/enfant/${sid}`));
r = await get(`/parent/enfant/${sid}`, "parent"); check("progression lisible par le parent", r.status === 200 && text(r.html).includes("Chapitres de sa classe") && text(r.html).includes("Équations du second degré"), String(r.status));
r = await get(`/parent/enfant/${sid}`, "parent2"); check("autre parent → 404", r.status === 404, String(r.status));
r = await post("/parent", "parent2", (f) => f.includes('name="code"'), { code: pcode }); check("code déjà utilisé refusé", text(r.html).includes("Code inconnu ou expiré"));
r = await get("/eleve/famille", "eleve"); check("l'élève voit son parent lié", text(r.html).includes("Mme Ngo"));
const [{ consent_status }] = await q(`select consent_status from students where user_id=$1`, [sid]); check("accord parental GRANTED", consent_status === "GRANTED", consent_status);

// Classe
r = await post("/enseignant", "prof", (f) => f.includes('name="levelId"'), { name: "2nde C1", levelId: L.SECONDE.id, schoolYear: "2026-2027" });
const cid = r.loc.match(/\/enseignant\/classe\/([0-9a-f-]{36})/)?.[1]; check("classe créée → page de la classe", r.status === 303 && Boolean(cid), `${r.status} ${r.loc}`);
r = await get(`/enseignant/classe/${cid}`, "prof2"); check("autre enseignant → 404", r.status === 404, String(r.status));
r = await post(`/enseignant/classe/${cid}`, "prof", (f) => f.includes("Créer le code"), {}); const ccode = codeIn(r.html); check("code de classe", Boolean(ccode));
r = await post("/eleve/classes", "eleve2", (f) => f.includes('name="code"'), { code: ccode }); check("élève de Première refusé", text(r.html).includes("pas ta classe"));
r = await post("/eleve/classes", "eleve", (f) => f.includes('name="code"'), { code: ccode }); check("élève de Seconde rejoint", text(r.html).includes("Bienvenue dans la classe 2nde C1"));
const [{ id: chid }] = await q(`select id from chapters where slug='equations-second-degre'`);
r = await post(`/enseignant/classe/${cid}`, "prof", (f) => f.includes('name="chapterId"'), { chapterId: chid, dueAt: "2027-01-15", instructions: "Leçons 1 à 7" });
check("devoir donné", text(r.html).includes("Devoir « Équations du second degré » donné"));
r = await get("/eleve/classes", "eleve"); check("devoir visible de l'élève", text(r.html).includes("Équations du second degré") && text(r.html).includes("À faire") && r.html.includes("/eleve/chapitre/equations-second-degre"));
r = await get(`/enseignant/classe/${cid}`, "prof"); check("élève listé avec progression", text(r.html).includes("Awa") && text(r.html).includes("0/7"), "");
r = await get(`/enseignant/classe/${cid}/eleve/${sid}`, "prof"); check("fiche élève 200", r.status === 200 && text(r.html).includes("Derniers exercices"), String(r.status));
r = await get(`/enseignant/classe/${cid}/eleve/${sid}`, "prof2"); check("fiche élève par un autre enseignant → 404", r.status === 404, String(r.status));
const [{ user_id: sid2 }] = await q(`select s.user_id from students s join users u on u.id=s.user_id where u.username=$1`, ["e2e5.eleve2"]);
r = await get(`/enseignant/classe/${cid}/eleve/${sid2}`, "prof"); check("élève hors classe → 404", r.status === 404, String(r.status));
r = await get(`/enseignant/classe/${cid}`, "parent"); check("parent sur l'espace enseignant → renvoyé", r.status === 307, `${r.status}`);

// Établissement
r = await post("/admin/etablissements", "e2e.admin", (f) => f.includes('name="adminEmail"'), { name: "Lycée Bilingue de Test", city: "Yaoundé", adminEmail: "e2e5.prof@exemple.cm" });
check("établissement créé par l'admin", text(r.html).includes("Établissement « Lycée Bilingue de Test » créé"));
r = await get("/etablissement", "prof"); const schoolId = r.loc?.match(/\/etablissement\/([0-9a-f-]{36})/)?.[1];
check("responsable redirigé vers son établissement", r.status === 307 && Boolean(schoolId), `${r.status} ${r.loc}`);
r = await post(`/etablissement/${schoolId}`, "prof", (f) => f.includes("Créer le code"), {}); const tcode = codeIn(r.html); check("code enseignant", Boolean(tcode));
r = await post("/enseignant", "prof2", (f) => f.includes("Rejoindre") && f.includes('name="code"'), { code: tcode }); check("enseignant rattaché", text(r.html).includes("Vous avez rejoint Lycée Bilingue de Test"));
r = await get(`/etablissement/${schoolId}`, "prof"); check("enseignants listés", text(r.html).includes("Mme Biya") && text(r.html).includes("M. Fotso"));
r = await get(`/etablissement/${schoolId}`, "prof2"); check("simple enseignant → renvoyé", r.status === 307, String(r.status));

// Administration des comptes
const [{ id: p2id }] = await q(`select id from users where email='e2e5.parent2@exemple.cm'`);
r = await post(`/admin/utilisateurs/${p2id}`, "e2e.admin", (f) => f.includes("Suspendre le compte"), {}); check("compte suspendu", text(r.html).includes("Compte suspendu"));
r = await get("/parent", "parent2"); check("session du compte suspendu fermée", r.status === 307 && r.loc.endsWith("/connexion"), `${r.status} ${r.loc}`);
r = await post(`/admin/utilisateurs/${p2id}`, "e2e.admin", (f) => f.includes("Donner") && f.includes("REVIEWER"), {}); check("rôle relecteur donné", text(r.html).includes("Rôle ajouté"));
r = await post(`/admin/utilisateurs/${p2id}`, "prof", () => true, {}); 
const [{ n }] = await q(`select count(*)::int n from user_roles ur join roles r on r.id=ur.role_id where ur.user_id=$1 and r.code='REVIEWER'`, [p2id]); check("un non-admin ne change rien", n === 1);
const acts = (await q(`select action from audit_logs where action like 'parent_link.%' or action like 'class.%' or action like 'school.%' or action like 'user.%' or action like 'assignment.%' order by created_at`)).map((a) => a.action);
check("journal complet", ["parent_link.code_created", "parent_link.redeemed", "class.create", "class.code_created", "class.join", "assignment.create", "school.create", "school.teacher_joined", "user.suspend", "user.role_grant"].every((a) => acts.includes(a)), acts.join(","));
await done("04 comptes");
