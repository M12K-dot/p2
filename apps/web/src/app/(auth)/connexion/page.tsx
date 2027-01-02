import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms/login-form";
import { Alert } from "@/components/ui/card";
import { getSession, homeFor } from "@/server/auth/session";

export const metadata = { title: "Connexion" };

export default async function Connexion({ searchParams }: { searchParams: Promise<{ mdp?: string }> }) {
  const s = await getSession();
  if (s?.mfaPassed) redirect(homeFor(s.user.roles));
  if (s && !s.mfaPassed) redirect("/connexion/verification");
  return (
    <>
      <h1 className="text-3xl font-extrabold">Bon retour !</h1>
      <p className="mb-8 mt-2 text-encre-2">Connecte-toi pour reprendre ta progression.</p>
      {(await searchParams).mdp === "1" ? <div className="mb-5"><Alert tone="succes" title="Ton nouveau mot de passe est enregistré.">Connecte-toi avec. Les appareils déjà connectés à ce compte ont été déconnectés.</Alert></div> : null}
      <LoginForm />
      <p className="mt-6 text-center text-encre-2">
        Pas encore de compte ? <Link href="/inscription" className="font-semibold text-ndop-700 underline underline-offset-4">Créer un compte</Link>
      </p>
    </>
  );
}
