"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { authDeps, rp } from "@/server/auth/deps";
import {
  beginPasskeyLogin, beginPasskeyRegistration, completePasskeyLogin, finishPasskeyRegistration, removePasskey,
  type LoginOptions, type RegistrationOptions,
} from "@/server/auth/passkeys";
import { AuthError, revokeSession } from "@/server/auth/service";
import { clearSessionCookie, clientIp, getSession, homeFor, rememberSecurityPage, requireUser, SESSION_COOKIE, takeSecurityPage } from "@/server/auth/session";
import { deviceNames } from "@/lib/device";

// Le compte vient toujours de la session ; rien de ce que le navigateur envoie ne le désigne.

type Result<T> = ({ error?: undefined } & T) | { error: string };

const EXPIRED = "Ta connexion a expiré. Recharge la page et recommence.";

const fail = (e: unknown): { error: string } => {
  if (e instanceof AuthError) return { error: e.message };
  console.error(e);
  return { error: "Une erreur inattendue s'est produite. Réessaie." };
};

export async function passkeyRegisterOptionsAction(): Promise<Result<{ options: RegistrationOptions }>> {
  const s = await requireUser();
  try {
    return { options: await beginPasskeyRegistration(authDeps(), rp(), { sessionId: s.sessionId, userId: s.user.id }) };
  } catch (e) {
    return fail(e);
  }
}

/** Pas de revalidatePath : les codes de secours, affichés une seule fois, doivent rester à l'écran. */
export async function passkeyRegisterAction(response: unknown): Promise<Result<{ recoveryCodes?: string[] }>> {
  const s = await requireUser();
  try {
    const { device } = deviceNames((await headers()).get("user-agent"));
    const r = await finishPasskeyRegistration(authDeps(), rp(), { sessionId: s.sessionId, userId: s.user.id, ip: await clientIp() }, response, device);
    return { recoveryCodes: r.recoveryCodes };
  } catch (e) {
    return fail(e);
  }
}

export async function passkeyLoginOptionsAction(): Promise<Result<{ options: LoginOptions }>> {
  const s = await getSession();
  if (!s) return { error: EXPIRED };
  try {
    return { options: await beginPasskeyLogin(authDeps(), rp(), { sessionId: s.sessionId, userId: s.user.id }) };
  } catch (e) {
    return fail(e);
  }
}

/** Rend l'espace à ouvrir : toujours une page de P2 choisie ici. */
export async function passkeyLoginAction(response: unknown): Promise<Result<{ to: string }>> {
  const s = await getSession();
  if (!s) return { error: EXPIRED };
  try {
    await completePasskeyLogin(authDeps(), rp(), { sessionId: s.sessionId, userId: s.user.id, ip: await clientIp() }, response);
  } catch (e) {
    return fail(e);
  }
  return { to: (await takeSecurityPage()) ? "/compte/securite" : homeFor(s.user.roles) };
}

export async function removePasskeyAction(_: { error?: string } | undefined, form: FormData): Promise<{ error?: string } | undefined> {
  const s = await requireUser();
  try {
    await removePasskey(authDeps(), rp(), { sessionId: s.sessionId, userId: s.user.id, ip: await clientIp() }, form.get("passkeyId"));
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/compte/securite");
  return undefined;
}

/** Ferme la session et redemande tout (mot de passe et second facteur), puis revient à la page Sécurité. */
export async function reconnectAction() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await revokeSession(authDeps(), token);
  await clearSessionCookie();
  await rememberSecurityPage();
  redirect("/connexion");
}
