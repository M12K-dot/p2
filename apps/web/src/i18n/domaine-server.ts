import "server-only";
import { getLocale } from "./server";
import { domaineEn, domaineFr } from "./domaine";

export async function getD() { const locale = await getLocale(); return { locale, d: locale === "en" ? domaineEn : domaineFr }; }
