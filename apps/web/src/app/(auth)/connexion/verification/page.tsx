import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MfaForm } from "@/components/forms/mfa-form";
import { PasskeyLogin } from "@/components/forms/passkey-login";
import { logoutAction } from "@/app/actions/auth";
import { deviceNames } from "@/lib/device";
import { authDeps, rpOrNull } from "@/server/auth/deps";
import { hasUsablePasskey } from "@/server/auth/passkeys";
import { getSession, homeFor } from "@/server/auth/session";

export const metadata = { title: "Confirmer la connexion" };

export default async function Verification({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const s = await getSession();
  if (!s) redirect("/connexion");
  if (s.mfaPassed) redirect(homeFor(s.user.roles));
  // Clé d'accès d'abord ; le code n'est qu'un secours, derrière un lien.
  const site = rpOrNull();
  const passkey = site !== null && (await hasUsablePasskey(authDeps(), site, s.user.id));
  const withCode = !passkey || (await searchParams).code === "1";
  const { method } = deviceNames((await headers()).get("user-agent"));
  return (
    <>
      <h1 className="text-3xl font-extrabold">{withCode ? "Vérification en deux étapes" : "Confirme que c'est toi"}</h1>
      <p className="mb-8 mt-2 text-encre-2">{withCode ? "Ton compte est protégé par un code temporaire." : `Ton mot de passe est bon. ${method} fait le reste.`}</p>
      {withCode ? <MfaForm /> : <PasskeyLogin method={method} />}
      {passkey ? (
        <p className="mt-6 text-center text-sm">
          <Link href={withCode ? "/connexion/verification" : "/connexion/verification?code=1"} className="font-semibold text-encre-3 underline underline-offset-4">
            {withCode ? `Revenir à ${/^Ton /.test(method) ? "mon appareil" : method}` : "Utiliser un code de secours"}
          </Link>
        </p>
      ) : null}
      <form action={logoutAction} className="mt-6 text-center">
        <button className="text-sm font-semibold text-encre-3 underline underline-offset-4">Annuler et se déconnecter</button>
      </form>
    </>
  );
}
