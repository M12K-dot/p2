// Abonnements offerts et avantages des formules, sur les vraies pages : l'admin donne, prolonge, retire et règle ; personne d'autre ne le peut.
import { C, B, check, done, fields, forms, get, post, q, signup, state, text } from "./lib.mjs";

const L = state().levels, A = "e2e.admin";
await signup("sEleve", "eleve", { kind: "STUDENT", username: "e2e12.eleve", password: "maths2026x", displayName: "Awa", levelId: L.SECONDE.id });
await signup("sParent", "parent", { kind: "PARENT", email: "e2e12.parent@exemple.cm", password: "maths2026x", displayName: "Mme Ngo" });
const idOf = async (w) => (await q(`select id from users where username=$1 or email=$1`, [w]))[0].id;
const eleve = await idOf("e2e12.eleve"), parent = await idOf("e2e12.parent@exemple.cm"), relec = await idOf("e2e.relecteur");
const plans = Object.fromEntries((await q(`select code, id from subscription_plans`)).map((p) => [p.code, p.id]));
const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const fiche = (id) => `/admin/utilisateurs/${id}`, give = (f) => f.includes('name="planId"') && f.includes('name="until"');
const live = async (id) => (await q(`select id, ends_at from access_grants where user_id=$1 and revoked_at is null and ends_at>now()`, [id]));

let r = await get("/eleve", "sEleve"); check("élève sans abonnement : offre gratuite", text(r.html).includes("Offre gratuite"));
r = await get(fiche(eleve), A); check("fiche : aucun abonnement, formulaire avec Premium en tête", text(r.html).includes("Aucun abonnement en cours") && text(r.html).includes("Premium (tout compris)"), String(r.status));

// L'élève renvoie lui-même le formulaire de l'administrateur, champ pour champ.
const stolen = fields(forms(r.html).find(give));
for (const who of ["sEleve", "sParent"]) {
  const fd = new FormData(); for (const [k, v] of stolen) fd.append(k, v);
  fd.set("planId", plans.PREMIUM); fd.set("until", day(30));
  await fetch(B + "/eleve", { method: "POST", body: fd, headers: { cookie: C[who], origin: B }, redirect: "manual" });
  await fetch(B + fiche(eleve), { method: "POST", body: fd, headers: { cookie: C[who], origin: B }, redirect: "manual" });
}
check("formulaire admin rejoué par un élève et un parent : rien n'est donné", (await live(eleve)).length === 0);
for (const who of ["sEleve", "sParent"]) { r = await get(fiche(eleve), who); check(`${who} : la fiche admin est fermée`, r.status === 307, String(r.status)); }

r = await post(fiche(eleve), A, give, { planId: plans.PREMIUM, until: day(30) }); check("Premium offert à l'élève", text(r.html).includes("Abonnement offert. Il est actif tout de suite."));
r = await get("/eleve", "sEleve"); check("l'élève le voit", text(r.html).includes("Abonnement offert par P2"));
r = await post(fiche(eleve), A, give, { planId: plans.PREMIUM, until: day(30) }); check("deux fois la même : refusé", text(r.html).includes("déjà offerte ici") && (await live(eleve)).length === 1);
r = await post(fiche(eleve), A, (f) => f.includes("Changer la date"), { until: day(90) }); check("prolongé", text(r.html).includes("Date de fin changée") && (await live(eleve))[0].ends_at.toISOString().startsWith(day(90)));
r = await get("/admin/commercial", A); check("commercial : compté à part", r.status === 200 && text(r.html).includes("offert, hors recettes") && text(r.html).includes("e2e12") === false && text(r.html).includes("Awa"), String(r.status));
r = await post(fiche(eleve), A, (f) => f.includes(">Retirer<"), {}); check("retiré", (await live(eleve)).length === 0);
r = await get("/eleve", "sEleve"); check("l'élève revient à l'offre gratuite", text(r.html).includes("Offre gratuite"));
r = await get(fiche(relec), A); check("compte sans élève : pas de formulaire", text(r.html).includes("un abonnement n'y ouvrirait rien") && !forms(r.html).some(give));
r = await post(fiche(parent), A, give, { planId: plans.PARENT_MENSUEL, until: day(60) }); check("offert au parent", (await live(parent)).length === 1);
r = await get("/parent/abonnement", "sParent"); check("le parent le voit, sans rien à payer", text(r.html).includes("Offert par P2"));

// Avantages : chaque formule a son formulaire, Premium n'a pas de réglage.
const planForm = (code) => (f) => f.includes(plans[code]) && f.includes('name="priceAmount"');
r = await get("/admin/commercial", A);
check("Premium : tout compris, aucune case d'avantage", forms(r.html).find(planForm("PREMIUM"))?.includes("Tout est compris") && !forms(r.html).find(planForm("PREMIUM")).includes('name="benefits"'));
// Une formule jamais réglée ouvre tout, sauf l'épreuve de l'élève : elle est montrée, mais seul Premium l'ouvre tant que l'admin ne la coche pas.
const shown = (f) => [...f.matchAll(/<input[^>]*name="benefits"[^>]*>/g)].map((m) => /value="([^"]+)"/.exec(m[0])[1]), ticked = (f) => fields(f).filter(([k]) => k === "benefits").map(([, v]) => v);
{ const f = forms(r.html).find(planForm("PARENT_MENSUEL")); check("par défaut, tout est coché sauf l'épreuve de l'élève, qui est montrée", shown(f).includes("epreuve") && shown(f).length > 1 && shown(f).filter((b) => !ticked(f).includes(b)).join() === "epreuve", `${shown(f)} / ${ticked(f)}`); }
{ const f = forms(r.html).find((f) => f.includes('name="freeDaily"')); check("offre gratuite : l'épreuve n'y est pas non plus", shown(f).includes("epreuve") && !ticked(f).includes("epreuve"), `${shown(f)} / ${ticked(f)}`); }
r = await post("/admin/commercial", A, planForm("PREMIUM"), { isActive: "on" }); check("Premium sans prix : pas de vente", text(r.html).includes("Fixez un prix"));
r = await post("/admin/commercial", A, planForm("PARENT_MENSUEL"), { daily: "40" }, { multi: { benefits: ["boss", "sciences"] } });
const [{ features, quotas }] = await q(`select features, quotas from subscription_plans where code='PARENT_MENSUEL'`);
check("réglage de la formule enregistré", features.boss === true && features.jeux_niveau3 === false && quotas.activites === 40, JSON.stringify({ features, quotas }));
r = await post("/admin/commercial", A, (f) => f.includes('name="freeDaily"'), {}, { multi: { benefits: ["memo_melange", "sciences"] } }); check("offre gratuite enregistrée", text(r.html).includes("Réglages enregistrés"));
r = await get("/parent/abonnement", "sParent"); check("page du parent lisible après réglage", r.status === 200);
const acts = (await q(`select distinct action from audit_logs where action like 'access.%' or action in ('plan.update','billing.settings')`)).map((a) => a.action);
check("journal complet", ["access.grant", "access.change_end", "access.revoke", "plan.update", "billing.settings"].every((a) => acts.includes(a)), acts.join());
await q(`delete from app_settings where key='billing.freeBenefits'`);
await done("12 abonnements");
