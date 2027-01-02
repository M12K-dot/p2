"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { authDeps } from "@/server/auth/deps";
import { inspectResetToken, resetPassword, sendResetEmail } from "@/server/auth/reset";
import { AuthError, hashIp, rateLimit, revokeSession } from "@/server/auth/service";
import { clearSessionCookie, clientIp, SESSION_COOKIE } from "@/server/auth/session";
import { env } from "@/server/env";
import { mailer } from "@/server/mail";
import type { FormState } from "./auth";

const fail = (e: unknown): { error: string } => {
  if (e instanceof AuthError) return { error: e.message };
  console.error(e);
  return { error: "Une erreur inattendue s'est produite. Réessaie." };
};

/** Demande d'un lien par e-mail. Même réponse, au même rythme, que le compte existe ou non. */
export async function forgotPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const send = mailer();
  if (!send) return { error: "L'envoi d'e-mails n'est pas encore ouvert." };
  try {
    const d = authDeps();
    const rl = await rateLimit(d, `forgot:ip:${hashIp(d, await clientIp()) ?? "unknown"}`, 10, 900);
    if (!rl.allowed) return { error: "Trop de demandes. Réessaie dans un quart d'heure." };
    const identifier = form.get("identifier");
    // Après la réponse : la durée ne révèle pas si un compte correspond.
    after(async () => {
      try { await sendResetEmail(d, identifier, env().APP_URL, send); } catch (e) { console.error("mot de passe oublié :", e instanceof Error ? e.message : "échec"); }
    });
    return { ok: "Si un compte avec une adresse e-mail correspond, un lien vient de partir. Il marche pendant 1 heure. Pense à regarder dans les courriers indésirables." };
  } catch (e) {
    return fail(e);
  }
}

/** Vérifie le lien avant d'afficher le formulaire. */
export async function checkResetLinkAction(token: string): Promise<{ identifier: string; first: boolean } | { error: string }> {
  try {
    return await inspectResetToken(authDeps(), String(token ?? ""), await clientIp());
  } catch (e) {
    return fail(e);
  }
}

export async function resetPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const d = authDeps();
    await resetPassword(d, { token: String(form.get("token") ?? ""), password: form.get("password"), confirm: form.get("confirm") }, await clientIp());
    // Ce navigateur peut être connecté à un autre compte (téléphone partagé) : on repart d'une connexion neuve.
    const current = (await cookies()).get(SESSION_COOKIE)?.value;
    if (current) await revokeSession(d, current);
    await clearSessionCookie();
  } catch (e) {
    return fail(e);
  }
  redirect("/connexion?mdp=1");
}
