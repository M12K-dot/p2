// Offres et paiements : quota gratuit, Mobile Money via un faux SasPay local (aucun débit réel), webhook signé, paiement hors ligne, rapprochement.
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { B, C, check, codeIn, done, get, post, q, signup, state, text } from "./lib.mjs";

const S = state();
const L = S.levels;
const link = async (eleve, parent) => {
  const r = await post("/eleve/famille", eleve, (f) => f.includes("Créer un code pour mon parent"), {});
  return post("/parent", parent, (f) => f.includes('name="code"'), { code: codeIn(r.html) });
};

await signup("e1", "eleve", { kind: "STUDENT", username: "e2e6.awa", password: "maths2026x", displayName: "Awa", levelId: L.SECONDE.id });
await signup("e2", "eleve", { kind: "STUDENT", username: "e2e6.bello", password: "maths2026x", displayName: "Bello", levelId: L.SECONDE.id });
await signup("p1", "parent", { kind: "PARENT", email: "e2e6.p1@exemple.cm", password: "maths2026x", displayName: "Mme Ngo Bassa" });
await signup("p2", "parent", { kind: "PARENT", email: "e2e6.p2@exemple.cm", password: "maths2026x", displayName: "M. Eto" });
check("4 inscriptions", ["e1", "e2", "p1", "p2"].every((k) => C[k]));
await link("e1", "p1"); await link("e2", "p2");
const [{ user_id: s1 }] = await q(`select s.user_id from students s join users u on u.id=s.user_id where u.username=$1`, ["e2e6.awa"]);
const [{ user_id: s2 }] = await q(`select s.user_id from students s join users u on u.id=s.user_id where u.username=$1`, ["e2e6.bello"]);

let r = await get("/eleve", "e1"); check("tableau élève : offre gratuite 20/20", text(r.html).includes("Offre gratuite : 20 activités sur 20 restantes"), text(r.html).match(/Offre[^<]*/)?.[0]);
r = await get("/admin/commercial", "p1"); check("commercial interdit au parent", r.status === 307, String(r.status));
r = await get("/admin/commercial", "e2e.admin"); check("commercial : formules du seed affichées", r.status === 200 && r.html.includes("PARENT_MENSUEL") && r.html.includes("ECOLE_ANNUEL"), String(r.status));
r = await post("/admin/commercial", "e2e.admin", (f) => f.includes('name="freeDaily"'), { freeDaily: "0", manualInstructions: "Dépôt Orange Money au compte de l'équipe P2, avec la référence P2." });
check("réglages enregistrés", text(r.html).includes("Réglages enregistrés"));
r = await get("/eleve", "e1"); check("tableau élève : 0/0", text(r.html).includes("0 activité sur 0"), text(r.html).match(/Offre[^<]*/)?.[0]);
const [{ slug: lesson1 }] = await q(`select l.slug from lessons l join chapters c on c.id=l.chapter_id where c.slug='equations-second-degre' order by l."order" limit 1`);
r = await get(`/eleve/chapitre/equations-second-degre/lecon/${lesson1}`, "e1");
check("leçon : quota atteint, pas d'exercice", r.status === 200 && text(r.html).includes("Activités gratuites terminées pour aujourd'hui"), String(r.status));

// Abonnement Mobile Money (faux SasPay local)
r = await get("/parent/abonnement", "p1"); check("page abonnement parent", r.status === 200 && text(r.html).includes("Parent — mensuel") && text(r.html).includes("Awa") && text(r.html).includes("Orange Money"), String(r.status));
check("seule la formule parent proposée au parent", !text(r.html).includes("Établissement — annuel"));
r = await post("/parent/abonnement", "p1", (f) => f.includes('name="planId"'), { phone: "6 77 12 34 56", network: "MTN_MOMO" }, { multi: { studentIds: [s1] } });
check("sans accord de validation : refus", text(r.html).includes("Confirmez que vous validerez le paiement"), r.html.slice(0, 120));
r = await post("/parent/abonnement", "p1", (f) => f.includes('name="planId"'), { phone: "6 77 12 34 56", network: "MTN_MOMO", consent: "on" }, { multi: { studentIds: [s2] } });
check("enfant d'un autre parent : refus", text(r.html).includes("Action non autorisée"));
r = await post("/parent/abonnement", "p1", (f) => f.includes('name="planId"'), { phone: "6 77 12 34 56", network: "MTN_MOMO", consent: "on" }, { multi: { studentIds: [s1] } });
const pid = r.loc.match(/\/paiement\/([0-9a-f-]{36})/)?.[1]; check("commande → page de suivi", r.status === 303 && Boolean(pid), `${r.status} ${r.loc}`);
const log = JSON.parse(readFileSync(process.env.E2E_STUB_LOG, "utf8"));
const start = log.find((x) => x.url === "/payments/softpay/");
check("appel SasPay : montant, réseau, numéro, clé d'idempotence", start?.body.amount === "3000.00" && start.body.network === "mtn_cm" && start.body.customer.phone === "+237677123456" && start.headers.idem === `P2-${pid}` && start.headers.auth === `Bearer ${S.saspayKey}`, JSON.stringify(start));
const [pay] = await q(`select status, provider_reference from payments where id=$1`, [pid]); check("paiement en attente", pay.status === "PENDING" && pay.provider_reference === "sp_1", JSON.stringify(pay));
const tx = await q(`select payload::text from payment_transactions where payment_id=$1`, [pid]); check("numéro jamais stocké en clair", !tx.some((t) => t.payload.includes("677123456")));
r = await get(`/paiement/${pid}`, "p1"); check("page de suivi : validation sur le téléphone", r.status === 200 && text(r.html).includes("Validez sur votre téléphone"), String(r.status));
r = await get(`/paiement/${pid}`, "p2"); check("paiement d'un autre parent → 404", r.status === 404, String(r.status));
r = await post(`/paiement/${pid}`, "p1", (f) => f.includes("vérifier"), {}); check("vérification : toujours en attente", text(r.html).includes("Toujours en attente"));

// Le payeur valide ; SasPay prévient par webhook signé
await fetch(`${S.stubUrl}/__pay/sp_1`);
const body = JSON.stringify({ event: "payment.succeeded", id: "evt_1", data: { id: "sp_1", status: "successful" } });
const ts = String(Math.floor(Date.now() / 1000));
const sig = createHmac("sha256", S.webhookSecret).update(`${ts}.${body}`).digest("hex");
const hook = (h) => fetch(`${B}/api/webhooks/saspay`, { method: "POST", body, headers: { "content-type": "application/json", ...h } });
let w = await hook({ "x-webhook-signature": "00".repeat(32), "x-webhook-timestamp": ts }); check("webhook mal signé → 401", w.status === 401, String(w.status));
const [{ count: active0 }] = await q(`select count(*)::int from subscriptions where status='ACTIVE'`); check("rien activé par un faux webhook", active0 === 0);
w = await hook({ "x-webhook-signature": sig, "x-webhook-timestamp": ts }); const wj = await w.json(); check("webhook signé → traité", w.status === 200 && wj.result === "processed", JSON.stringify(wj));
w = await hook({ "x-webhook-signature": sig, "x-webhook-timestamp": ts }); check("même webhook rejoué → doublon", (await w.json()).result === "duplicate");
const subs = await q(`select status, current_period_end from subscriptions where owner_user_id=(select id from users where email='e2e6.p1@exemple.cm')`);
check("une seule période activée", subs.length === 1 && subs[0].status === "ACTIVE", JSON.stringify(subs));
r = await get(`/paiement/${pid}`, "p1"); check("page de suivi : paiement reçu", text(r.html).includes("L'accès complet est actif jusqu'au"));
r = await get("/eleve", "e1"); check("élève couvert : accès complet", text(r.html).includes("Accès complet offert par ta famille"));
r = await get(`/eleve/chapitre/equations-second-degre/lecon/${lesson1}`, "e1"); check("leçon rouverte malgré la limite 0", r.status === 200 && !text(r.html).includes("Activités gratuites terminées"), String(r.status));
r = await get("/eleve", "e2"); check("enfant non couvert : toujours limité", text(r.html).includes("0 activité sur 0"));
const [{ count: notif }] = await q(`select count(*)::int from notifications where type='payment_succeeded'`); check("notification de paiement", notif === 1);

// Paiement hors ligne validé par l'administration
r = await post("/parent/abonnement", "p2", (f) => f.includes('name="planId"'), { method: "MANUAL" }, { multi: { studentIds: [s2] } });
const mid = r.loc.match(/\/paiement\/([0-9a-f-]{36})/)?.[1]; check("commande hors ligne", Boolean(mid), `${r.status} ${r.loc} ${text(r.html).match(/role="alert"[^<]*<[^>]*>[^<]*/)?.[0] ?? ""}`);
r = await get(`/paiement/${mid}`, "p2"); check("instructions et référence affichées", text(r.html).includes("Dépôt Orange Money") && text(r.html).includes(`P2-${mid}`));
r = await get("/admin/commercial", "e2e.admin"); check("paiement en attente listé chez l'admin", text(r.html).includes(`P2-${mid}`) && text(r.html).includes("Hors ligne"));
r = await post("/admin/commercial", "e2e.admin", (f) => f.includes(mid) && f.includes('name="note"'), { amount: "3000", note: "Dépôt OM réf. 55102" });
check("encaissement validé", text(r.html).includes("Encaissement validé"), text(r.html).match(/role="alert"[\s\S]{0,200}/)?.[0]);
r = await get("/eleve", "e2"); check("second enfant : accès complet", text(r.html).includes("Accès complet offert par ta famille"));
r = await get("/admin/commercial", "e2e.admin"); check("recettes : 6 000 FCFA", /6[\s\u202f\u00a0]000 FCFA/u.test(text(r.html)), text(r.html).match(/Encaissé[\s\S]{0,160}/)?.[0]);
check("graphique SVG des recettes", r.html.includes('aria-label="Recettes mensuelles"'));

// Rapprochement planifié
let c = await fetch(`${B}/api/cron/reconcile`, { method: "POST" }); check("rapprochement sans secret → 401", c.status === 401, String(c.status));
c = await fetch(`${B}/api/cron/reconcile`, { method: "POST", headers: { authorization: `Bearer ${S.cronSecret}` } }); const cj = await c.json(); check("rapprochement avec secret", c.status === 200 && "expiredSubscriptions" in cj, JSON.stringify(cj));
const audit = await q(`select action, count(*)::int n from audit_logs where action like 'payment.%' or action like 'subscription.%' or action='billing.settings' group by 1 order by 1`);
check("journal : commande, activation, réglages", ["billing.settings", "payment.checkout", "subscription.activated"].every((a) => audit.some((x) => x.action === a)), JSON.stringify(audit));
await done("05 paiements");
