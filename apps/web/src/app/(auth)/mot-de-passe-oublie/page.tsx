import Link from "next/link";
import { ForgotForm } from "@/components/forms/password-forms";
import { helpContact } from "@/server/auth/reset";
import { system } from "@/server/db";
import { mailer } from "@/server/mail";

export const metadata = { title: "Mot de passe oublié" };
export const dynamic = "force-dynamic";

export default async function MotDePasseOublie() {
  const byEmail = mailer() !== null;
  const contact = await helpContact(system("contact d'aide public, réglé par l'administration"));
  return (
    <>
      <h1 className="text-3xl font-extrabold">Mot de passe oublié</h1>
      {byEmail ? (
        <>
          <p className="mb-8 mt-2 text-encre-2">Indique ton e-mail ou ton identifiant : tu recevras un lien pour choisir un nouveau mot de passe.</p>
          <ForgotForm />
          <h2 className="mb-3 mt-10 text-lg font-bold">Pas d'adresse e-mail dans ton compte ?</h2>
        </>
      ) : <p className="mb-6 mt-2 text-encre-2">L'administration de P2 peut te donner un lien pour en choisir un nouveau.</p>}
      <ol className="list-decimal space-y-3 pl-5 marker:font-bold marker:text-ndop-700">
        <li>{contact
          ? <>Contacte l'administration de P2 : <strong className="break-words">{contact}</strong></>
          : <>Contacte l'administration de P2, ou demande à ton enseignant ou à la personne qui t'a fait connaître P2 de le faire pour toi.</>}</li>
        <li>Donne ton identifiant de connexion. Ne donne jamais ton mot de passe, même à l'administration.</li>
        <li>Ouvre le lien que tu reçois et choisis ton nouveau mot de passe. Le lien marche une seule fois, pendant 24 heures.</li>
      </ol>
      <p className="mt-8 text-center text-encre-2"><Link href="/connexion" className="font-semibold text-ndop-700 underline underline-offset-4">Revenir à la connexion</Link></p>
    </>
  );
}
