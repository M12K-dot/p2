import { redirect } from "next/navigation";
import Link from "next/link";
import { Alert } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import type { Messages } from "@/i18n/messages";
import { LearningError } from "@/server/learning/service";

/** Sans abonnement : retour à l'accueil de la fonction, qui l'explique. Épreuve d'un autre ou supprimée : on le dit. */
export function refused(e: unknown, t: Messages["epreuve"]) {
  if (!(e instanceof LearningError)) throw e;
  if (e.status === 402) redirect("/eleve/epreuve");
  return <div className="space-y-4"><Alert tone="attention">{e.message}</Alert><Link href="/eleve/epreuve" className={buttonClass("primaire")}>{t.back}</Link></div>;
}
/** « à 16:40 », ou « demain à 07:10 » : l'heure du Cameroun, comme partout dans P2. */
export function when(at: Date, locale: "fr" | "en", now = new Date()): string {
  const tz = "Africa/Douala", l = locale === "en" ? "en-GB" : "fr-CM", h = new Intl.DateTimeFormat(l, { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(at), d = new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  return d.format(at) === d.format(now) ? (locale === "en" ? `at ${h}` : `à ${h}`) : locale === "en" ? `tomorrow at ${h}` : `demain à ${h}`;
}
