/** Nom de l'appareil et de son déverrouillage, d'après le navigateur : pour l'affichage seulement, jamais pour décider d'un droit. */
export function deviceNames(ua: string | null | undefined): { device: string; method: string } {
  const s = ua ?? "";
  if (/iPhone/.test(s)) return { device: "iPhone", method: "Face ID" };
  if (/iPad/.test(s)) return { device: "iPad", method: "Face ID" };
  if (/Android/.test(s)) return { device: "Téléphone Android", method: "Ton téléphone" };
  if (/Windows/.test(s)) return { device: "PC Windows", method: "Windows Hello" };
  if (/Mac OS X/.test(s)) return { device: "Mac", method: "Touch ID" };
  return { device: "Appareil", method: "Ton appareil" };
}

/** « Face ID » reste tel quel ; « Ton appareil » perd sa majuscule au milieu d'une phrase. */
export const inSentence = (method: string) => method.replace(/^Ton /, "ton ");
