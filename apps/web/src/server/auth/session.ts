import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { RoleCode } from "@p2/db";
import { env } from "../env";
import { authDeps } from "./deps";
import { resolveSession, type ResolvedSession } from "./service";

export const SESSION_COOKIE = "p2_session";

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: env().SESSION_TTL_DAYS * 86_400,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Adresse du client pour les limites anti-abus. La première entrée de
 * X-Forwarded-For est écrite par le client lui-même : la prendre laisserait
 * contourner les limites en changeant d'en-tête à chaque requête. On prend
 * l'entrée ajoutée par le dernier proxy de confiance (TRUSTED_PROXY_HOPS,
 * 1 par défaut : un seul proxy devant l'application, cas de Vercel ou nginx).
 */
export function ipFromHeaders(h: Pick<Headers, "get">, hops = Number(process.env.TRUSTED_PROXY_HOPS ?? 1)): string | null {
  const chain = (h.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const n = Number.isInteger(hops) && hops >= 1 ? hops : 1;
  if (chain.length) return chain[Math.max(0, chain.length - n)]!.slice(0, 64);
  return h.get("x-real-ip")?.trim().slice(0, 64) || null;
}

export async function clientIp(): Promise<string | null> {
  return ipFromHeaders(await headers());
}

/** Session courante (mise en cache pour la durée de la requête). */
export const getSession = cache(async (): Promise<ResolvedSession | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return resolveSession(authDeps(), token);
});

/**
 * Retour à la page Sécurité après une reconnexion demandée par elle. Le cookie
 * ne porte qu'un oui : aucune adresse venue du navigateur n'est suivie.
 */
const BACK_COOKIE = "p2_retour_securite";
export async function rememberSecurityPage() {
  (await cookies()).set(BACK_COOKIE, "1", { httpOnly: true, secure: env().NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
}
export async function takeSecurityPage(): Promise<boolean> {
  const jar = await cookies();
  if (!jar.get(BACK_COOKIE)) return false;
  jar.delete(BACK_COOKIE);
  return true;
}

export const HOME_BY_ROLE: Record<RoleCode, string> = {
  ADMIN: "/admin",
  SCHOOL_ADMIN: "/enseignant",
  TEACHER: "/enseignant",
  PARENT: "/parent",
  STUDENT: "/eleve",
  REVIEWER: "/relecture",
};
const ROLE_PRIORITY: RoleCode[] = ["ADMIN", "SCHOOL_ADMIN", "TEACHER", "REVIEWER", "PARENT", "STUDENT"];

export function homeFor(roles: RoleCode[]): string {
  const r = ROLE_PRIORITY.find((x) => roles.includes(x));
  return r ? HOME_BY_ROLE[r] : "/compte";
}

/**
 * Garde serveur : utilisateur connecté, second facteur validé, rôle autorisé.
 * L'administration exige en plus un second facteur activé : clé d'accès (Face ID)
 * ou codes TOTP. `requireTotp` demande l'un ou l'autre.
 */
export async function requireUser(opts: { roles?: RoleCode[]; requireTotp?: boolean } = {}): Promise<ResolvedSession> {
  const s = await getSession();
  if (!s) redirect("/connexion");
  if (!s.mfaPassed) redirect("/connexion/verification");
  if (opts.roles && !opts.roles.some((r) => s.user.roles.includes(r))) redirect(homeFor(s.user.roles));
  // Administration et relecture décident de ce qui est publié : double authentification obligatoire.
  const sensitive = opts.requireTotp || (opts.roles?.includes("ADMIN") && opts.roles.length === 1);
  if (sensitive && !s.user.mfaEnabled) {
    redirect(`/compte/securite?raison=${opts.roles?.includes("REVIEWER") ? "relecture-2fa" : "admin-2fa"}`);
  }
  return s;
}
