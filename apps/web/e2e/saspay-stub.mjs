// Faux SasPay local pour le test de fumée : aucun appel réseau réel, aucun débit.
// Format de réponse : celui que lit l'adaptateur (repris de Prépa CM), pas une documentation SasPay.
import http from "node:http";
import { writeFileSync } from "node:fs";
const pays = new Map(); const log = [];
let n = 0;
http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    log.push({ method: req.method, url: req.url, headers: { auth: req.headers.authorization, idem: req.headers["idempotency-key"] }, body: body ? JSON.parse(body) : null });
    writeFileSync(process.env.E2E_STUB_LOG ?? "/tmp/p2-e2e/saspay-log.json", JSON.stringify(log, null, 1));
    const send = (code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
    if (req.method === "POST" && req.url === "/payments/softpay/") {
      const id = `sp_${++n}`; const b = JSON.parse(body);
      pays.set(id, { id, status: "pending", amount: b.amount, currency: "XAF" });
      return send(201, { success: true, data: pays.get(id) });
    }
    let m = req.url.match(/^\/payments\/([^/]+)\/verify\/$/);
    if (m && pays.has(m[1])) return send(200, { success: true, data: pays.get(m[1]) });
    m = req.url.match(/^\/__pay\/([^/]+)$/); // commande du test : le payeur a validé
    if (m && pays.has(m[1])) { pays.get(m[1]).status = "successful"; return send(200, { ok: true }); }
    send(404, { success: false, error: { code: "not_found" } });
  });
}).listen(Number(process.env.E2E_STUB_PORT ?? 3199), "127.0.0.1", () => console.log("stub prêt"));
