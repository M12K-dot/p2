import "server-only";
import { getLocale } from "@/i18n/server";
import { selEn, selFr } from "@/i18n/univers-selection";

export async function getS() { const locale = await getLocale(); return { locale, t: locale === "en" ? selEn : selFr }; }
