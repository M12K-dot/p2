/** « jeudi 31 décembre à 00:00 », à l'heure du Cameroun. */
export const whenOf = (iso: string, locale: "fr" | "en") => {
  const d = new Date(iso), l = locale === "en" ? "en-GB" : "fr-FR";
  const day = new Intl.DateTimeFormat(l, { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Douala" }).format(d);
  const h = new Intl.DateTimeFormat(l, { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" }).format(d);
  return locale === "en" ? `on ${day}${h === "00:00" ? "" : ` at ${h}`}` : `${day}${h === "00:00" ? "" : ` à ${h}`}`;
};
