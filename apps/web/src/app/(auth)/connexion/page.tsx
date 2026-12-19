import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms/login-form";
import { getSession, homeFor } from "@/server/auth/session";

export const metadata = { title: "Connexion" };

export default async function Connexion() {
  const s = await getSession();
  if (s?.mfaPassed) redirect(homeFor(s.user.roles));
  if (s && !s.mfaPassed) redirect("/connexion/verification");
  return (
    <>
      <h1 className="text-3xl font-extrabold">Bon retour !</h1>
      <p className="mb-8 mt-2 text-encre-2">Connecte-toi pour reprendre ta progression.</p>
      <LoginForm />
      <p className="mt-6 text-center text-encre-2">
        Pas encore de compte ? <Link href="/inscription" className="font-semibold text-ndop-700 underline underline-offset-4">Créer un compte</Link>
      </p>
    </>
  );
}
