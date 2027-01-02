"use client";
import { useActionState } from "react";
import { beginTotpAction, confirmTotpAction, disableTotpAction } from "@/app/actions/auth";
import { Field, Input } from "@/components/ui/field";
import { Alert, Badge } from "@/components/ui/card";
import { Submit } from "./submit";

const codeInput = "text-center font-mono text-2xl tracking-[0.3em]";

/**
 * Carte TOTP complète. Elle reste montée quel que soit l'état, pour que les
 * codes de secours renvoyés par l'activation restent affichés même quand la
 * page se recharge avec la double authentification déjà active (avec ou sans JS).
 */
export function TotpCard({ enabled, mandatory }: { enabled: boolean; mandatory: boolean }) {
  const [begin, beginAction] = useActionState(beginTotpAction, undefined);
  const [confirm, confirmAction] = useActionState(confirmTotpAction, undefined);
  const [off, offAction] = useActionState(disableTotpAction, undefined);
  const recovery = confirm?.data?.recoveryCodes as string[] | undefined;
  const isOn = Boolean(recovery) || (enabled && !off?.ok);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Double authentification (TOTP)</h2>
        <Badge tone={isOn ? "kola" : "gris"}>{isOn ? "Activée" : "Désactivée"}</Badge>
      </div>
      {recovery ? <RecoveryCodes codes={recovery} /> : isOn ? (
        mandatory ? <p className="text-encre-2">Obligatoire pour les administrateurs et les relecteurs : elle ne peut pas être désactivée.</p> : (
          <form action={offAction} className="space-y-4">
            {off?.error ? <Alert tone="erreur">{off.error}</Alert> : null}
            <Field label="Code actuel pour la désactiver" htmlFor="totp-off">
              <Input id="totp-off" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required className={codeInput} />
            </Field>
            <Submit variant="danger" pendingLabel="Désactivation…">Désactiver</Submit>
          </form>
        )
      ) : (
        <Setup begin={begin} beginAction={beginAction} confirm={confirm} confirmAction={confirmAction} offOk={off?.ok} />
      )}
    </div>
  );
}

type St = { error?: string; ok?: string; data?: Record<string, unknown> } | undefined;

function Setup({ begin, beginAction, confirm, confirmAction, offOk }: { begin: St; beginAction: (f: FormData) => void; confirm: St; confirmAction: (f: FormData) => void; offOk?: string }) {
  const qr = begin?.data?.qrSvg as string | undefined;
  const secret = begin?.data?.secret as string | undefined;
  if (!qr || !secret) {
    return (
      <form action={beginAction} className="space-y-3">
        {offOk ? <Alert tone="succes">{offOk}</Alert> : null}
        {begin?.error ? <Alert tone="erreur">{begin.error}</Alert> : null}
        {confirm?.error ? <Alert tone="erreur">{confirm.error}. Recommence la configuration : une nouvelle clé sera générée.</Alert> : null}
        <p className="text-encre-2">Tu auras besoin d'une application d'authentification : Google Authenticator, Authy, ou ton gestionnaire de mots de passe.</p>
        <Submit pendingLabel="Préparation…">Configurer la double authentification</Submit>
      </form>
    );
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-3">
        <p className="font-semibold">1. Scanne ce code avec ton application</p>
        <div className="w-56 rounded-2xl border border-trait bg-white p-3" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="text-sm text-encre-3">Pas de caméra ? Saisis cette clé à la main :</p>
        <code className="block break-all rounded-xl bg-craie-2 px-3 py-2 font-mono text-sm">{secret.replace(/(.{4})/g, "$1 ").trim()}</code>
      </div>
      <form action={confirmAction} className="space-y-4">
        <p className="font-semibold">2. Entre le code affiché par l'application</p>
        {confirm?.error ? <Alert tone="erreur">{confirm.error}</Alert> : null}
        <Field label="Code à 6 chiffres" htmlFor="totp-code">
          <Input id="totp-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required className={codeInput} />
        </Field>
        <Submit className="w-full" pendingLabel="Vérification…">Activer</Submit>
      </form>
    </div>
  );
}

export function RecoveryCodes({ codes, title = "Double authentification activée" }: { codes: string[]; title?: string }) {
  return (
    <div className="space-y-4">
      <Alert tone="succes" title={title}>
        Note ces 10 codes de secours et range-les en lieu sûr. Chacun ne sert qu'une fois, et ils ne seront plus jamais affichés.
      </Alert>
      <ol className="grid grid-cols-2 gap-2 font-mono text-lg">
        {codes.map((c) => <li key={c} className="rounded-xl bg-craie-2 px-3 py-2 text-center">{c}</li>)}
      </ol>
    </div>
  );
}
