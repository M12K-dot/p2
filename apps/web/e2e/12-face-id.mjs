// Clé d'accès (Face ID) comme second facteur : premier accès d'un administrateur sur un seul téléphone, connexion suivante,
// refus. L'appareil est simulé (authenticator.mjs) ; les appels sont ceux que le navigateur envoie au vrai serveur.
import { Device } from "./authenticator.mjs";
import { B, C, check, done, get, post, q, text } from "./lib.mjs";

const UA = { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Version/26.1 Mobile/15E148 Safari/604.1" };
const IP = { "x-forwarded-for": process.env.E2E_CLIENT_IP ?? "10.99.0.12" };
const linkIn = (h) => text(h).match(/\/nouveau-mot-de-passe#([A-Za-z0-9_-]{43})/)?.[1];
const sessionOf = (r) => r.cookies.find((c) => c.startsWith("p2_session=") && c.length > 20);
const login = async (key, identifier, password, extra = "") => {
  const saved = C[key]; if (extra) C[key] = extra;
  const r = await post("/connexion", extra ? key : null, (f) => f.includes('name="identifier"'), { identifier, password });
  C[key] = sessionOf(r) ?? saved;
  return r;
};

/** Identifiants des actions serveur, lus dans les scripts de la page comme le fait le navigateur. */
const ids = {};
async function learn(html) {
  for (const src of new Set([...html.matchAll(/\/_next\/static\/[^"'\\ ]+\.js/g)].map((m) => m[0]))) {
    const js = await (await fetch(B + src)).text();
    for (const m of js.matchAll(/\("([0-9a-f]{40,})",[^)]{0,80}?"(passkey\w+Action)"\)/g)) ids[m[2]] = m[1];
  }
}
async function act(name, path, who, args = [], headers = {}) {
  const r = await fetch(B + path, { method: "POST", redirect: "manual", headers: { ...IP, ...UA, cookie: C[who] ?? "", origin: B, accept: "text/x-component", "content-type": "text/plain;charset=UTF-8", "next-action": ids[name] ?? "absent", ...headers }, body: JSON.stringify(args) });
  const body = await r.text();
  const line = body.split("\n").find((l) => l.startsWith("1:"));
  let value; try { value = JSON.parse(line.slice(2)); } catch { value = undefined; }
  return { status: r.status, value, body };
}

check("la sonde confirme l'adresse des clés", (await (await fetch(B + "/api/health")).json()).passkeys === true);

// Un administrateur tout neuf, avec un seul téléphone.
const email = "e2e12.admin@exemple.cm", pass = "faceE2E2026";
let r = await post("/admin/utilisateurs/nouveau?role=ADMIN", "e2e.admin", (f) => f.includes('name="role"'), { displayName: "Admin Telephone", email });
await post("/nouveau-mot-de-passe", null, (f) => f.includes('name="confirm"'), { token: linkIn(r.html), password: pass, confirm: pass });
await login("tel", email, pass);
r = await get("/admin", "tel", UA); check("/admin fermé tant que rien n'est activé", r.status === 307 && r.loc.includes("raison=admin-2fa"), `${r.status} ${r.loc}`);
const sec = "/compte/securite?raison=admin-2fa";
r = await get(sec, "tel", UA); check("page Sécurité : Face ID proposé d'abord, codes en second", text(r.html).includes("Activer Face ID") && r.html.indexOf("Activer Face ID") < r.html.indexOf("Codes de secours par application"), text(r.html).slice(0, 200));
await learn(r.html); check("actions trouvées dans la page", Boolean(ids.passkeyRegisterOptionsAction && ids.passkeyRegisterAction), JSON.stringify(ids));
const uid = (await q("select id from users where email=$1", [email]))[0].id;

const phone = new Device({ origin: B });
let o = await act("passkeyRegisterOptionsAction", sec, "tel"); check("défi d'enregistrement reçu", o.value?.options?.challenge?.length === 43, o.body.slice(0, 300));
let x = await act("passkeyRegisterAction", sec, "tel", [phone.register(o.value.options, { origin: "https://pirate.example" })]); check("message fait pour un autre site : refusé", x.value?.error?.includes("n'a pas marché"), x.body.slice(0, 300));
o = await act("passkeyRegisterOptionsAction", sec, "tel");
x = await act("passkeyRegisterAction", sec, "tel", [phone.register(o.value.options)]); check("Face ID activé, dix codes de secours rendus", x.value?.recoveryCodes?.length === 10, x.body.slice(0, 300));
const rescue = x.value?.recoveryCodes?.[0];
const row = (await q("select label, rp_id, sign_count::int n, backed_up from passkeys where user_id=$1", [uid]))[0];
check("clé enregistrée au nom de l'iPhone", row?.label === "iPhone" && row.backed_up === true && row.n === 0, JSON.stringify(row));
r = await get("/admin", "tel", UA); check("administration ouverte, sans deuxième téléphone", r.status === 200, String(r.status));

// Connexion suivante.
r = await login("tel", email, pass); check("mot de passe → confirmation demandée", r.loc.endsWith("/connexion/verification"), r.loc);
r = await get("/admin", "tel", UA); check("/admin refusé avant Face ID", r.status === 307 && r.loc.includes("/connexion/verification"), `${r.status} ${r.loc}`);
r = await get("/connexion/verification", "tel", UA);
check("Face ID en premier, code derrière un lien", text(r.html).includes("Face ID fait le reste") && !r.html.includes('name="code"') && r.html.includes("/connexion/verification?code=1"), text(r.html).slice(0, 200));
await learn(r.html);
r = await get("/connexion/verification?code=1", "tel", UA); check("le lien ouvre le code de secours", r.html.includes('name="code"'));
const V = "/connexion/verification";
o = await act("passkeyLoginOptionsAction", V, "tel"); check("défi de connexion pour cette clé", o.value?.options?.allowCredentials?.[0]?.id === phone.id.toString("base64url"), o.body.slice(0, 300));
const intruder = new Device({ origin: B });
x = await act("passkeyLoginAction", V, "tel", [intruder.sign(o.value.options, { id: phone.id.toString("base64url") })]); check("un autre téléphone qui se fait passer pour lui : refusé", Boolean(x.value?.error), x.body.slice(0, 300));
o = await act("passkeyLoginOptionsAction", V, "tel");
const sent = phone.sign(o.value.options);
x = await act("passkeyLoginAction", V, "tel", [sent], { origin: "https://pirate.example" }); check("appel venu d'un autre site : bloqué", x.status >= 400 && !x.value?.to, `${x.status} ${x.body.slice(0, 200)}`);
x = await act("passkeyLoginAction", V, "tel", [sent]); check("Face ID accepté → /admin", x.value?.to === "/admin", x.body.slice(0, 300));
r = await get("/admin", "tel", UA); check("administration ouverte", r.status === 200, String(r.status));
r = await get("/admin/utilisateurs/" + uid, "tel", UA); check("fiche : second facteur activé", text(r.html).includes("2FA activée"));
await login("tel2", email, pass);
x = await act("passkeyLoginAction", V, "tel2", [sent]); check("même message rejoué dans une autre session : refusé", Boolean(x.value?.error), x.body.slice(0, 300));
r = await post(V + "?code=1", "tel2", (f) => f.includes('name="code"'), { code: rescue }); check("code de secours accepté", r.status === 303 && r.loc.endsWith("/admin"), `${r.status} ${r.loc}`);

// Retrait : le dernier appareil reste ; celui d'un autre ne bouge pas ; une connexion ancienne ne suffit pas.
const key = (await q("select id from passkeys where user_id=$1", [uid]))[0].id;
r = await post("/compte/securite", "tel", (f) => f.includes('name="passkeyId"'), {}); check("dernière protection : ne se retire pas", text(r.html).includes("ta seule protection"), text(r.html).slice(0, 200));
await q("insert into passkeys (user_id, credential_id, public_key, algorithm, rp_id, backup_eligible, backed_up, label) select id, 'e2e-cle-de-l-autre-compte', 'x', -7, '127.0.0.1', false, false, 'Autre' from users where username='e2e.admin'");
const other = (await q("select id from passkeys where credential_id='e2e-cle-de-l-autre-compte'"))[0].id;
r = await post("/compte/securite", "tel", (f) => f.includes('name="passkeyId"'), { passkeyId: other }); check("clé d'un autre compte : refusé", text(r.html).includes("n'est pas à toi"), text(r.html).slice(0, 200));
check("rien n'a été retiré", (await q("select count(*)::int n from passkeys where id = any($1::uuid[])", [[key, other]]))[0].n === 2);
await q("delete from passkeys where id=$1", [other]);
await q("update sessions set created_at = now() - interval '20 minutes' where user_id=$1", [uid]);
r = await get("/compte/securite", "tel", UA); check("connexion ancienne : « Me reconnecter » à la place", text(r.html).includes("Me reconnecter") && !r.html.includes('name="passkeyId"'));
o = await act("passkeyRegisterOptionsAction", "/compte/securite", "tel"); check("connexion ancienne : ajout refusé par le serveur", o.value?.error?.includes("Reconnecte-toi"), o.body.slice(0, 200));

// « Me reconnecter » ramène à la page Sécurité.
r = await post("/compte/securite", "tel", (f) => f.includes("Me reconnecter"), {});
const back = r.cookies.find((c) => c.startsWith("p2_retour_securite=1")); check("session fermée, retour noté", r.status === 303 && r.loc.endsWith("/connexion") && Boolean(back), `${r.status} ${r.loc} ${r.cookies}`);
r = await login("tel", email, pass, back);
C.tel = `${C.tel}; ${back}`;
o = await act("passkeyLoginOptionsAction", V, "tel");
x = await act("passkeyLoginAction", V, "tel", [phone.sign(o.value.options)]); check("après Face ID : retour à Sécurité", x.value?.to === "/compte/securite", x.body.slice(0, 200));
const log = (await q("select distinct action from audit_logs where actor_user_id=$1", [uid])).map((l) => l.action);
check("journal : ajout, usage et refus", ["auth.passkey_added", "auth.passkey_used", "auth.passkey_failed"].every((a) => log.includes(a)), log.join(" "));
await done("12 Face ID");
