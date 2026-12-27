import { NextResponse, type NextRequest } from "next/server";

// Filtre rapide (présence du cookie). La vérification réelle de la session,
// du second facteur et des rôles se fait côté serveur dans chaque layout/route.
const PROTECTED = ["/eleve", "/parent", "/enseignant", "/etablissement", "/relecture", "/paiement", "/admin", "/compte", "/tableau-de-bord", "/univers"];

/**
 * Politique de sécurité du contenu : seuls les scripts du site portant le nonce
 * de la requête (et ceux qu'ils chargent) s'exécutent. Next lit ce nonce dans
 * l'en-tête de la requête et l'ajoute à ses propres scripts.
 */
function contentSecurityPolicy(nonce: string, https: boolean) {
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/")) && !req.cookies.get("p2_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const nonce = btoa(crypto.randomUUID());
  const https = req.nextUrl.protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  const csp = contentSecurityPolicy(nonce, https);
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("content-security-policy", csp);
  return res;
}

export const config = {
  matcher: [{ source: "/((?!_next/static|_next/image|api|lecture/|motifs|icones|favicon|manifest|sw\\.js|hors-ligne\\.html).*)", missing: [{ type: "header", key: "next-router-prefetch" }] }],
};
