import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { getSession } from "@/server/auth/session";
import { asUser } from "@/server/db";
import { MESSAGES, isLocale, type Locale } from "./messages";

export const LOCALE_COOKIE = "p2_lang";

/**
 * Langue de l'interface, par ordre de priorité :
 * 1. le choix explicite de l'utilisateur (sélecteur de langue) ;
 * 2. pour un élève, la langue de son sous-système (anglophone → anglais) ;
 * 3. la langue du navigateur ; 4. le français.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const chosen = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(chosen)) return chosen;
  const s = await getSession();
  if (s?.user.roles.includes("STUDENT")) {
    const st = await asUser(s.user.id, (tx) =>
      tx.student.findUnique({ where: { userId: s.user.id }, select: { academicLevel: { select: { curriculum: { select: { subsystem: true } } } } } }),
    );
    const sub = st?.academicLevel?.curriculum.subsystem;
    if (sub === "ANGLOPHONE") return "en";
    if (sub === "FRANCOPHONE") return "fr";
  }
  const accept = (await headers()).get("accept-language") ?? "";
  const first = accept.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("en") ? "en" : "fr";
});

export async function getT() {
  const locale = await getLocale();
  return { locale, t: MESSAGES[locale] };
}
