import { redirect } from "next/navigation";
import { MfaForm } from "@/components/forms/mfa-form";
import { logoutAction } from "@/app/actions/auth";
import { getSession, homeFor } from "@/server/auth/session";

export const metadata = { title: "Vérification en deux étapes" };

export default async function Verification() {
  const s = await getSession();
  if (!s) redirect("/connexion");
  if (s.mfaPassed) redirect(homeFor(s.user.roles));
  return (
    <>
      <h1 className="text-3xl font-extrabold">Vérification en deux étapes</h1>
      <p className="mb-8 mt-2 text-encre-2">Ton compte est protégé par un code temporaire.</p>
      <MfaForm />
      <form action={logoutAction} className="mt-6 text-center">
        <button className="text-sm font-semibold text-encre-3 underline underline-offset-4">Annuler et se déconnecter</button>
      </form>
    </>
  );
}
