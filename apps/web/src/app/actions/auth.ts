"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authDeps } from "@/server/auth/deps";
import {
  AuthError, audit, authenticate, beginTotpSetup, completeMfa, confirmTotpSetup, disableTotp, rateLimit,
  registerUser, revokeSession,
} from "@/server/auth/service";
import { clearSessionCookie, clientIp, getSession, homeFor, requireUser, SESSION_COOKIE, setSessionCookie, takeSecurityPage } from "@/server/auth/session";
import { asUser } from "@/server/db";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

export type FormState = { error?: string; ok?: string; data?: Record<string, unknown> } | undefined;

const fail = (e: unknown): FormState => {
  if (e instanceof AuthError) return { error: e.message };
  console.error(e);
  return { error: "Une erreur inattendue s'est produite. Réessaie." };
};

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  let dest: string;
  try {
    const r = await authenticate(authDeps(), { identifier: form.get("identifier"), password: form.get("password") }, await clientIp());
    await setSessionCookie(r.token);
    dest = r.needsMfa ? "/connexion/verification" : (await takeSecurityPage()) ? "/compte/securite" : "/tableau-de-bord";
  } catch (e) {
    return fail(e);
  }
  redirect(dest);
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  const kind = String(form.get("kind") ?? "");
  const ip = await clientIp();
  try {
    const d = authDeps();
    const rl = await rateLimit(d, `register:${ip ?? "unknown"}`, 10, 3600);
    if (!rl.allowed) return { error: "Trop d'inscriptions depuis cette connexion. Réessaie plus tard." };
    const email = String(form.get("email") ?? "").trim();
    await registerUser(d, {
      kind,
      username: form.get("username") ?? undefined,
      email: email === "" ? undefined : email,
      password: form.get("password"),
      displayName: form.get("displayName"),
      levelId: form.get("levelId") ?? undefined,
      trackId: form.get("trackId") ?? undefined,
    });
    const identifier = kind === "STUDENT" ? String(form.get("username")) : email;
    const r = await authenticate(d, { identifier, password: form.get("password") }, ip);
    await setSessionCookie(r.token);
  } catch (e) {
    return fail(e);
  }
  redirect("/tableau-de-bord");
}

export async function verifyMfaAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await getSession();
  if (!s) redirect("/connexion");
  try {
    await completeMfa(authDeps(), s.sessionId, s.user.id, String(form.get("code") ?? ""));
  } catch (e) {
    return fail(e);
  }
  redirect((await takeSecurityPage()) ? "/compte/securite" : homeFor(s.user.roles));
}

export async function logoutAction() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await revokeSession(authDeps(), token);
  await clearSessionCookie();
  redirect("/connexion");
}

export async function beginTotpAction(_: FormState): Promise<FormState> {
  const s = await requireUser();
  try {
    const setup = await beginTotpSetup(authDeps(), s.user.id, s.user.email ?? s.user.username ?? s.user.id, s.sessionId);
    return { data: { qrSvg: setup.qrSvg, secret: setup.secret } };
  } catch (e) {
    return fail(e);
  }
}

export async function confirmTotpAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await requireUser();
  try {
    // Pas de revalidatePath : la carte TOTP garde les codes de secours à l'écran.
    const codes = await confirmTotpSetup(authDeps(), s.user.id, String(form.get("code") ?? ""), s.sessionId);
    return { ok: "Double authentification activée.", data: { recoveryCodes: codes } };
  } catch (e) {
    return fail(e);
  }
}

export async function disableTotpAction(_: FormState, form: FormData): Promise<FormState> {
  const s = await requireUser();
  if (s.user.roles.includes("ADMIN")) return { error: "La double authentification est obligatoire pour un administrateur." };
  try {
    await disableTotp(authDeps(), s.user.id, String(form.get("code") ?? ""));
  } catch (e) {
    return fail(e);
  }
  return { ok: "Double authentification désactivée." };
}

/** Révoque une session : uniquement l'une des siennes (contrôle applicatif + RLS). */
export async function revokeSessionAction(form: FormData) {
  const s = await requireUser();
  const id = z.string().uuid().safeParse(form.get("sessionId"));
  if (!id.success) return;
  const n = await asUser(s.user.id, (tx) => tx.session.deleteMany({ where: { id: id.data, userId: s.user.id } }));
  if (n.count === 1) {
    await audit(authDeps(), { actorUserId: s.user.id, action: "auth.session_revoked", entityType: "session", entityId: id.data });
  }
  if (id.data === s.sessionId) {
    await clearSessionCookie();
    redirect("/connexion");
  }
  revalidatePath("/compte/securite");
}
