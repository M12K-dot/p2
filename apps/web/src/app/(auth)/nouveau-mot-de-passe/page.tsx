import { NewPasswordForm } from "@/components/forms/password-forms";

export const metadata = { title: "Choisir un mot de passe", referrer: "no-referrer" as const, robots: { index: false, follow: false } };
// Rendue à chaque requête : la politique de sécurité du contenu exige un nonce neuf.
export const dynamic = "force-dynamic";

export default function NouveauMotDePasse() {
  return (
    <>
      <h1 className="text-3xl font-extrabold">Choisis ton mot de passe</h1>
      <p className="mb-8 mt-2 text-encre-2">Toi seul le connaîtras. Si la double authentification est active sur ton compte, elle le reste.</p>
      <NewPasswordForm />
    </>
  );
}
