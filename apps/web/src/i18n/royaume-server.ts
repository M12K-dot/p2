import "server-only";
import { royaumeEn, royaumeFr } from "./royaume";
import { getLocale } from "./server";

export async function getR() { const locale = await getLocale(); return { locale, r: locale === "en" ? royaumeEn : royaumeFr }; }
