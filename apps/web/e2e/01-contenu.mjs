// Circuit éditorial : relecture, import d'un brouillon, approbation, publication, nouvelle version.
import { readFileSync } from "node:fs";
import { check, done, get, post, q } from "./lib.mjs";

const has = (h, s) => h.includes(s);
let r = await get("/relecture"); check("relecture sans session → connexion", r.status === 307 && r.loc.endsWith("/connexion"));
r = await get("/admin/contenu", "e2e.relecteur"); check("relecteur sur /admin/contenu → renvoyé", r.status === 307 && r.loc.endsWith("/relecture"), `${r.status} ${r.loc}`);
r = await get("/relecture", "e2e.admin"); check("admin sur /relecture → renvoyé", r.status === 307 && r.loc.endsWith("/admin"), `${r.status} ${r.loc}`);
r = await get("/admin/contenu", "e2e.admin"); check("admin liste 200", r.status === 200 && has(r.html, "En attente de l&#x27;avis"), String(r.status));
const [{ id }] = await q("select id from chapters where slug = 'equations-second-degre'"), all = (await q("select id from chapters")).map((x) => x.id);
const pages = Number(r.html.replace(/<!-- -->/g, "").match(/Page \d+ \/ (\d+)/)?.[1] ?? 1), listed = [r.html];
for (let i = 2; i <= pages; i++) listed.push((await get(`/admin/contenu?page=${i}`, "e2e.admin")).html);
check("chapitre dans la liste", listed.some((h) => h.includes(`/admin/contenu/${id}`) && has(h, "Équations du second degré")));
check(`les ${all.length} chapitres sont tous listés, sur ${pages} pages`, all.every((x) => listed.some((h) => h.includes(`/admin/contenu/${x}`))));
r = await get(`/admin/contenu/${id}`, "e2e.admin"); check("aperçu admin avec historique", r.status === 200 && has(r.html, "Historique des relectures"), String(r.status));
r = await get("/admin/contenu/00000000-0000-4000-8000-000000000000", "e2e.admin"); check("chapitre inconnu → 404", r.status === 404, String(r.status));
r = await get("/admin/contenu/pas-un-uuid", "e2e.admin"); check("id invalide → 404", r.status === 404, String(r.status));
r = await get("/relecture", "e2e.relecteur"); check("file du relecteur", r.status === 200 && has(r.html, `/relecture/${id}`), String(r.status));
r = await get(`/relecture/${id}`, "e2e.relecteur"); check("page de relecture", r.status === 200 && has(r.html, "Votre avis sur la version"), String(r.status));

const isReview = (f) => f.includes('name="decision"') || f.includes("Demander des modifications");
r = await post(`/relecture/${id}`, "e2e.relecteur", isReview, { decision: "CHANGES_REQUESTED", comment: "" });
check("modification sans commentaire refusée", r.status === 200 && has(r.html, "doit dire quoi changer"), r.html.slice(0, 200));
r = await post(`/relecture/${id}`, "e2e.relecteur", isReview, { decision: "CHANGES_REQUESTED", comment: "Leçon 2 : préciser le cas Δ = 0." });
check("demande de modification → retour à la file", r.status === 303 && r.loc === "/relecture?avis=modifications", `${r.status} ${r.loc}`);
r = await get(`/relecture/${id}`, "e2e.relecteur"); check("chapitre renvoyé : plus accessible au relecteur", r.status === 307 && r.loc.endsWith("/relecture"), `${r.status} ${r.loc}`);
r = await get("/admin/contenu?statut=DRAFT", "e2e.admin"); check("admin voit le brouillon et la remarque", has(r.html, "Modifications demandées") && has(r.html, "préciser le cas"));

const pkg = JSON.parse(readFileSync(new URL("../../../contenu/cm-fr/seconde/math/equations-second-degre.json", import.meta.url), "utf8"));
pkg.summary = (pkg.summary ?? "") + " (corrigé après relecture)";
const isImport = (f) => f.includes('name="json"');
r = await post("/admin/contenu", "e2e.admin", isImport, {}, { file: { field: "fichier", name: "chapitre.json", content: JSON.stringify(pkg) } });
check("import par fichier : brouillon mis à jour", has(r.html, "Brouillon mis à jour"), (r.html.match(/role="alert"[\s\S]{0,300}/) ?? [""])[0]);
r = await post("/admin/contenu", "e2e.admin", isImport, { json: '{"format":"p2.chapter/1","slug":"x"}' });
check("import invalide : erreurs listées", has(r.html, "curriculum") || has(r.html, "level"));
r = await post("/admin/contenu", "e2e.admin", isImport, { json: "pas du json" });
check("import non JSON refusé", has(r.html, "pas du JSON valide"));

const step = (s) => (f) => f.includes(`value="${s}"`);
r = await post(`/admin/contenu/${id}`, "e2e.admin", step("submit")); check("soumission en relecture", has(r.html, "Soumis en relecture"), String(r.status));
r = await post(`/admin/contenu/${id}`, "e2e.relecteur", step("publish")); check("un relecteur ne peut pas poster d'action admin", r.status !== 200 || !has(r.html, "Publié : visible"), String(r.status));
r = await post(`/relecture/${id}`, "e2e.relecteur2", isReview, { decision: "APPROVED" }); check("approbation → retour à la file", r.status === 303 && r.loc === "/relecture?avis=approuve", `${r.status} ${r.loc}`);
r = await post(`/admin/contenu/${id}`, "e2e.admin", step("publish")); check("publication", has(r.html, "Publié : visible des élèves"), String(r.status));
r = await post(`/admin/contenu/${id}`, "e2e.admin", step("new-version")); check("nouvelle version", has(r.html, "Nouvelle version ouverte"), String(r.status));
r = await get(`/admin/contenu/${id}`, "e2e.admin"); check("version 2 en brouillon", /version (<!-- -->)?2/.test(r.html) && has(r.html, "Brouillon"));
await done("01 contenu");
