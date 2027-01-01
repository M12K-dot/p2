import "server-only";
import { comptoirEn, comptoirFr } from "./comptoir";
import { getLocale } from "./server";

export async function getG() { const locale = await getLocale(); return { locale, g: locale === "en" ? comptoirEn : comptoirFr }; }
