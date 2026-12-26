// Mot de passe oublié, création et suppression de comptes par l'administration, première entrée d'un administrateur (TOTP compris).
import { createHmac } from "node:crypto";
import { B, C, check, done, get, post, q, signup, state, text } from "./lib.mjs";

const L = state().levels;
const linkIn = (h) => text(h).match(/\/nouveau-mot-de-passe#([A-Za-z0-9_-]{43})/)?.[1];
const login = async (key, identifier, password) => {
  const r = await post("/connexion", null, (f) => f.includes('name="identifier"'), { identifier, password });
  C[key] = r.cookies.find((c) => c.startsWith("p2_session=")) ?? C[key];
  return r;
};
const choose = (token, password, confirm = password) => post("/nouveau-mot-de-passe", null, (f) => f.includes('name="confirm"'), { token, password, confirm });
const totp = (secret, offset = 0) => {
  const bits = [...secret].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + offset));
  const h = createHmac("sha1", key).update(msg).digest(); const o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, "0");
};

const un = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&");
/** Envoie un formulaire déjà affiché (ou celui d'un autre compte) sous la session voulue. */
const send = async (path, who, form, values) => {
  const fd = new FormData();
  for (const m of form.matchAll(/<input\b[^>]*>/g)) { const n = m[0].match(/name="([^"]*)"/)?.[1]; if (n) fd.append(un(n), un(m[0].match(/value="([^"]*)"/)?.[1] ?? "")); }
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  const x = await fetch(B + path, { method: "POST", body: fd, headers: { cookie: C[who], origin: B }, redirect: "manual" });
  return { status: x.status, loc: x.headers.get("location") ?? "", html: await x.text() };
};

// Pages publiques : rien n'est promis tant qu'aucun e-mail ne part.
let r = await get("/connexion"); check("lien « Mot de passe oublié ? » sur la connexion", r.html.includes('href="/mot-de-passe-oublie"'));
r = await get("/mot-de-passe-oublie"); check("sans service d'e-mail : explication, pas de formulaire", r.status === 200 && text(r.html).includes("Contacte l'administration de P2") && !r.html.includes('name="identifier"'));
r = await post("/admin/utilisateurs", "e2e.admin", (f) => f.includes('name="contact"'), { contact: "aide.p2@exemple.cm" }); check("contact d'aide enregistré", text(r.html).includes("Contact enregistré"));
r = await get("/mot-de-passe-oublie"); check("contact affiché sur la page publique", text(r.html).includes("aide.p2@exemple.cm"));
r = await get("/nouveau-mot-de-passe");
check("page du lien : pas de Referer, pas de cache, pas d'indexation", r.status === 200 && r.headers.get("referrer-policy") === "no-referrer" && /no-store/.test(r.headers.get("cache-control") ?? "") && /noindex/.test(r.headers.get("x-robots-tag") ?? ""), `${r.headers.get("referrer-policy")} ${r.headers.get("cache-control")}`);
const nonce = (r.headers.get("content-security-policy") ?? "").match(/'nonce-([^']+)'/)?.[1];
check("page du lien : scripts à nonce", Boolean(nonce) && [...r.html.matchAll(/<script\b[^>]*>/g)].every((m) => m[0].includes(`nonce="${nonce}"`)));

// Élève sans e-mail : lien créé depuis sa fiche.
await signup("oubli", "eleve", { kind: "STUDENT", username: "e2e11.oubli", password: "ancien2026", displayName: "Oubli", levelId: L.SECONDE.id });
await signup("temoin", "eleve", { kind: "STUDENT", username: "e2e11.temoin", password: "ancien2026", displayName: "Temoin", levelId: L.SECONDE.id });
const uid = async (ident) => (await q("select id from users where username=$1 or email=$1", [ident]))[0]?.id;
const oubli = await uid("e2e11.oubli"), temoin = await uid("e2e11.temoin");
r = await post(`/admin/utilisateurs/${oubli}`, "e2e.admin", (f) => f.includes("Créer un lien"), {});
const token = linkIn(r.html); check("lien créé et affiché à l'admin", Boolean(token));
check("jeton absent de la base", (await q("select count(*)::int n from password_reset_tokens t where t::text like '%'||$1||'%'", [token]))[0].n === 0);
r = await choose(token, "faible"); check("mot de passe faible refusé", text(r.html).includes("8 caractères minimum"));
r = await choose(token, "nouveau2026", "autre2026"); check("confirmation différente refusée", text(r.html).includes("ne sont pas identiques"));
r = await choose(token, "nouveau2026"); check("nouveau mot de passe enregistré → connexion", r.status === 303 && r.loc.endsWith("/connexion?mdp=1"), `${r.status} ${r.loc}`);
r = await get("/connexion?mdp=1"); check("confirmation affichée", text(r.html).includes("Ton nouveau mot de passe est enregistré"));
r = await get("/eleve", "oubli"); check("ancienne session fermée", r.status === 307 && r.loc.endsWith("/connexion"), `${r.status} ${r.loc}`);
r = await get("/eleve", "temoin"); check("session d'un autre compte intacte", r.status === 200, String(r.status));
r = await choose(token, "encore2026"); check("lien déjà utilisé refusé", text(r.html).includes("Ce lien ne marche plus"));
r = await login("oubli", "e2e11.oubli", "ancien2026"); check("ancien mot de passe refusé", text(r.html).includes("incorrect"));
r = await login("oubli", "e2e11.oubli", "nouveau2026"); check("connexion avec le nouveau", r.status === 303, String(r.status));

// L'admin crée un administrateur ; première entrée complète, second facteur compris.
r = await post("/admin/utilisateurs/nouveau?role=ADMIN", "e2e.admin", (f) => f.includes('name="role"'), { displayName: "Nouvel Admin", email: "e2e11.admin@exemple.cm" });
const inv = linkIn(r.html); check("compte administrateur créé, lien rendu", Boolean(inv), text(r.html).slice(0, 200));
r = await choose(inv, "adminE2E2026"); check("l'administrateur choisit son mot de passe", r.status === 303);
r = await login("neuf", "e2e11.admin@exemple.cm", "adminE2E2026"); check("connexion admin → tableau de bord", r.status === 303 && r.loc.endsWith("/tableau-de-bord"), `${r.status} ${r.loc}`);
r = await get("/tableau-de-bord", "neuf"); check("tableau de bord → /admin", r.status === 307 && r.loc.endsWith("/admin"), `${r.status} ${r.loc}`);
r = await get("/admin", "neuf"); check("/admin sans second facteur → activation obligatoire", r.status === 307 && r.loc.includes("/compte/securite?raison=admin-2fa"), `${r.status} ${r.loc}`);
for (const p of ["/admin/utilisateurs", "/admin/utilisateurs/nouveau", `/admin/utilisateurs/${temoin}`]) { r = await get(p, "neuf"); check(`${p} fermé sans second facteur`, r.status === 307, String(r.status)); }
r = await post("/compte/securite?raison=admin-2fa", "neuf", (f) => !f.includes('name="sessionId"') && !f.includes("locale") && /Activer|Configurer|Commencer/i.test(f), {});
const secret = text(r.html).replace(/\s/g, "").match(/>([A-Z2-7]{32,})</)?.[1]; check("clé TOTP affichée", Boolean(secret), text(r.html).slice(0, 200));
const confirmForm = r.html.match(/<form[\s\S]*?<\/form>/g)?.find((f) => f.includes('name="code"') && !f.includes('name="sessionId"'));
r = await send("/compte/securite?raison=admin-2fa", "neuf", confirmForm ?? "", { code: totp(secret) });
check("second facteur activé, codes de secours affichés", (text(r.html).match(/[a-z0-9]{5}-[a-z0-9]{5}/g) ?? []).length >= 10, text(r.html).slice(0, 200));
r = await get("/admin", "neuf"); check("administration ouverte dès l'activation", r.status === 200, String(r.status));
await q("update totp_factors set last_used_step=null where user_id=$1", [await uid("e2e11.admin@exemple.cm")]); // le scénario va plus vite que les 30 secondes d'un code
r = await login("neuf", "e2e11.admin@exemple.cm", "adminE2E2026"); check("connexion suivante → code demandé", r.loc.endsWith("/connexion/verification"), r.loc);
r = await get("/admin", "neuf"); check("/admin refusé avant le code", r.status === 307 && r.loc.includes("/connexion/verification"), `${r.status} ${r.loc}`);
r = await post("/connexion/verification", "neuf", (f) => f.includes('name="code"'), { code: totp(secret) }); check("code accepté → /admin", r.status === 303 && r.loc.endsWith("/admin"), `${r.status} ${r.loc}`);
r = await get("/admin", "neuf"); check("administration ouverte", r.status === 200, String(r.status));

// Les autres rôles.
for (const [role, extra] of [["STUDENT", { username: "e2e11.cree", levelId: L.SECONDE.id }], ["TEACHER", { email: "e2e11.prof@exemple.cm" }], ["PARENT", { email: "e2e11.parent@exemple.cm" }], ["REVIEWER", { email: "e2e11.relecteur@exemple.cm" }]]) {
  r = await post(`/admin/utilisateurs/nouveau?role=${role}`, "e2e.admin", (f) => f.includes('name="role"'), { displayName: "Compte Cree", ...extra });
  check(`compte ${role} créé`, Boolean(linkIn(r.html)), text(r.html).slice(0, 200));
}
// Un non-admin, avec le formulaire d'un admin rejoué sous sa session, est refusé.
const before = (await q("select count(*)::int n from users"))[0].n;
const page = await get("/admin/utilisateurs/nouveau?role=PARENT", "e2e.admin");
const form = page.html.match(/<form[\s\S]*?<\/form>/g).find((f) => f.includes('name="role"'));
const del = (await get(`/admin/utilisateurs/${temoin}`, "e2e.admin")).html.match(/<form[\s\S]*?<\/form>/g).find((f) => f.includes('name="confirmation"'));
for (const [nom, path, f, values] of [["création", "/admin/utilisateurs/nouveau?role=PARENT", form, { displayName: "Intrus", email: "intrus@exemple.cm" }], ["suppression", `/admin/utilisateurs/${temoin}`, del, { confirmation: "e2e11.temoin" }]]) {
  const x = await send(path, "oubli", f, values);
  check(`${nom} rejouée par un élève : renvoyé à son espace`, x.status === 303 && x.loc.endsWith("/eleve"), `${x.status} ${x.loc}`);
}
check("rien créé ni supprimé par l'élève", (await q("select count(*)::int n from users"))[0].n === before && (await q("select status from users where id=$1", [temoin]))[0].status === "ACTIVE");

// Changer la classe d'un élève.
const classe = (f) => f.includes('name="levelId"') && f.includes('name="userId"'), fiche = `/admin/utilisateurs/${temoin}`, [c6] = await q("select l.id from academic_levels l join curricula c on c.id = l.curriculum_id where l.code = 'CLASS_6' and c.code = 'CM-EN'");
r = await get(fiche, "e2e.admin"); check("fiche d'un élève : sa classe et le formulaire", text(r.html).includes("Classe actuelle : <strong>Seconde") && r.html.includes("Changer la classe"));
r = await get("/admin/utilisateurs/" + (await uid("e2e.admin")), "e2e.admin"); check("pas de classe pour un compte d'adulte", !r.html.includes("Changer la classe"));
const rejoue = await send(fiche, "oubli", (await get(fiche, "e2e.admin")).html.match(/<form[\s\S]*?<\/form>/g).find(classe), { levelId: c6.id });
check("changement rejoué par un élève : refusé", rejoue.status === 303 && rejoue.loc.endsWith("/eleve") && (await q("select academic_level_id l from students where user_id=$1", [temoin]))[0].l === L.SECONDE.id, `${rejoue.status} ${rejoue.loc}`);
r = await post(fiche, "e2e.admin", classe, { levelId: c6.id, trackId: "" }); check("classe changée, fiche à jour", text(r.html).includes("Classe changée.") && text(r.html).includes("Classe actuelle : <strong>Class 6"), String(r.status));
r = await get("/eleve/jeux", "temoin"); check("l'élève, resté connecté, voit sa nouvelle classe en anglais", r.status === 200 && r.html.includes("Class 6"), String(r.status));
r = await get("/admin/utilisateurs?q=e2e11.temoin", "e2e.admin"); check("la liste montre la classe", r.html.includes("Class 6"));

// Suppression.
r = await get(`/admin/utilisateurs/${temoin}`, "e2e.admin"); check("ce qui disparaît est annoncé", text(r.html).includes("La suppression est définitive") && text(r.html).includes("Tout son travail est effacé"));
r = await post(`/admin/utilisateurs/${temoin}`, "e2e.admin", (f) => f.includes('name="confirmation"'), { confirmation: "autre" }); check("mauvaise confirmation refusée", text(r.html).includes("recopiez exactement"));
r = await post(`/admin/utilisateurs/${temoin}`, "e2e.admin", (f) => f.includes('name="confirmation"'), { confirmation: "e2e11.temoin" }); check("compte supprimé", r.status === 303 && r.loc.endsWith("supprime=1"), `${r.status} ${r.loc}`);
r = await get("/eleve", "temoin"); check("compte supprimé déconnecté", r.status === 307, String(r.status));
r = await get(`/admin/utilisateurs/${temoin}`, "e2e.admin"); check("fiche disparue", r.status === 404, String(r.status));
r = await login("x", "e2e11.temoin", "ancien2026"); check("plus de connexion possible", text(r.html).includes("incorrect"));
for (const p of ["/admin/journal", "/admin/utilisateurs?supprime=1", "/admin"]) { r = await get(p, "e2e.admin"); check(`${p} s'affiche après la suppression`, r.status === 200, String(r.status)); }
await done("11 mot de passe et comptes");
