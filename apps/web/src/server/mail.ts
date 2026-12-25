import "server-only";

/**
 * Envoi d'e-mails par l'API HTTP de Brevo, sans dépendance. Fermé tant que
 * BREVO_API_KEY et EMAIL_FROM ne sont pas renseignées : mailer() rend alors
 * null et les pages n'annoncent aucun envoi.
 * Texte seul : pas d'image de suivi ni de lien réécrit dans le message.
 */
export type Mail = { to: string; subject: string; text: string };
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function mailer(e: Record<string, string | undefined> = process.env): ((m: Mail) => Promise<void>) | null {
  const key = e.BREVO_API_KEY?.trim(), from = e.EMAIL_FROM?.trim();
  if (!key || !from || !EMAIL.test(from)) return null;
  return async (m) => {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: { name: "P2 maths", email: from }, to: [{ email: m.to }], subject: m.subject, textContent: m.text }),
      signal: AbortSignal.timeout(10_000),
    });
    // Ni l'adresse ni le contenu (qui porte le lien) ne vont dans l'erreur, donc dans les journaux.
    if (!res.ok) throw new Error(`Envoi d'e-mail refusé (${res.status})`);
  };
}
