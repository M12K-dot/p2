"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale } from "@/i18n/messages";
import { LOCALE_COOKIE } from "@/i18n/server";

export async function setLocaleAction(form: FormData) {
  const v = form.get("locale");
  if (!isLocale(v)) return;
  (await cookies()).set(LOCALE_COOKIE, v, { path: "/", sameSite: "lax", maxAge: 365 * 86_400, httpOnly: true, secure: process.env.NODE_ENV === "production" });
  revalidatePath("/", "layout");
}
