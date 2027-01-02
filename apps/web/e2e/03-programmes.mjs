// Programmes repris de Prépa CM : relecture, publication, lecture par l'élève, retrait par l'admin.
import { C, check, done, get, post, q, signup, state, text } from "./lib.mjs";

const L = state().levels;
let r = await signup("carine", "eleve", { kind: "STUDENT", username: "e2e.premc", password: "maths2026x", displayName: "Carine", levelId: L.PREMIERE.id, trackId: L.PREMIERE.tracks.C });
check("inscription élève Première C", Boolean(C.carine), String(r.status));
r = await get("/eleve", "carine"); check("accueil sans programme publié", r.status === 200 && !text(r.html).includes("Ton programme"), String(r.status));
r = await get("/eleve/programme/MATH", "carine"); check("programme non publié → 404", r.status === 404, String(r.status));
r = await get("/relecture", "e2e.relecteur"); check("accueil relecture : 156 programmes", r.status === 200 && text(r.html).includes("156 programmes"), String(r.status));
r = await get("/relecture/programmes", "e2e.relecteur"); check("file des programmes", r.status === 200 && text(r.html).includes("Programmes à relire") && text(r.html).includes("Anglophone"), String(r.status));
const [pm] = await q(`select id from syllabi where code='premiere-math'`);
check("lien vers premiere-math", r.html.includes(`/relecture/programmes/${pm.id}`));
r = await get(`/relecture/programmes/${pm.id}`, "e2e.relecteur"); check("détail : sources citées", r.status === 200 && text(r.html).includes("Sources citées"), String(r.status));
r = await get("/relecture/programmes/00000000-0000-4000-8000-000000000000", "e2e.relecteur"); check("programme inconnu → 404", r.status === 404, String(r.status));
const isReview = (f) => f.includes('name="syllabusId"');
r = await post(`/relecture/programmes/${pm.id}`, "e2e.relecteur", isReview, { decision: "CHANGES_REQUESTED", comment: "" });
check("modifications sans commentaire refusées", r.status === 200 && text(r.html).includes("Précisez les modifications"), String(r.status));
r = await post(`/relecture/programmes/${pm.id}`, "e2e.relecteur", isReview, { decision: "APPROVED" });
check("approbation → file", r.status === 303 && r.loc.includes("/relecture/programmes?avis=publie"), `${r.status} ${r.loc}`);
r = await get("/eleve", "carine"); check("accueil élève : son programme de maths", text(r.html).includes("Ton programme") && r.html.includes("/eleve/programme/MATH"));
r = await get("/eleve/programme/MATH", "carine"); check("programme lisible par l'élève", r.status === 200 && text(r.html).includes("pas le texte officiel"), String(r.status));
r = await get("/eleve/programme/PHYSICS", "carine"); check("autre matière non publiée → 404", r.status === 404, String(r.status));
r = await get("/relecture/programmes", "carine"); check("élève sur la relecture → renvoyé", r.status === 307, String(r.status));
r = await get("/admin/programmes", "e2e.relecteur"); check("relecteur sur l'admin → renvoyé", r.status === 307, String(r.status));
r = await post(`/admin/programmes/${pm.id}`, "e2e.admin", isReview); check("admin remet en relecture", r.status === 200 && text(r.html).includes("remis en relecture"), String(r.status));
r = await get("/eleve/programme/MATH", "carine"); check("élève → 404 après retrait", r.status === 404, String(r.status));
const audits = (await q(`select action from audit_logs where entity_id=$1 order by created_at`, [pm.id])).map((a) => a.action).join(",");
check("journal : approve puis return_to_review", audits === "syllabus.approve,syllabus.return_to_review", audits);
await done("03 programmes");
