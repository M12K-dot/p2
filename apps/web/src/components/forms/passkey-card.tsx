"use client";
import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { passkeyRegisterAction, passkeyRegisterOptionsAction, reconnectAction, removePasskeyAction } from "@/app/actions/passkeys";
import { inSentence } from "@/lib/device";
import { createPasskey, deviceErrorMessage, passkeysSupported } from "@/lib/passkey-client";
import { Alert, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Submit } from "./submit";
import { RecoveryCodes } from "./totp-setup";

export type PasskeyRow = { id: string; label: string; added: string; used: string | null; elsewhere: boolean };

/** Carte « Face ID » de la page Sécurité : activer, voir ses appareils, en retirer un. */
export function PasskeyCard({ method, keys, recent }: { method: string; keys: PasskeyRow[]; recent: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ codes?: string[] }>();
  const [removal, removeAction] = useActionState(removePasskeyAction, undefined);
  const ready = useRef<{ at: number; options: ReturnType<typeof passkeyRegisterOptionsAction> } | null>(null);
  const load = useCallback(() => {
    const options = passkeyRegisterOptionsAction();
    options.catch(() => { ready.current = null; });
    ready.current = { at: Date.now(), options };
    return options;
  }, []);
  const on = keys.some((k) => !k.elsewhere) || Boolean(done);
  useEffect(() => { if (recent && passkeysSupported()) load(); }, [recent, load]);

  async function add() {
    if (!passkeysSupported()) return setError("Ce navigateur ne sait pas le faire. Ouvre P2 dans Safari ou Chrome, ou utilise les codes plus bas.");
    setBusy(true); setError(undefined);
    try {
      const o = await (ready.current && Date.now() - ready.current.at < 240_000 ? ready.current.options : load());
      if (o.error !== undefined) { setError(o.error); return; }
      const created = await createPasskey(o.options);
      ready.current = null;
      const r = await passkeyRegisterAction(created);
      if (r.error !== undefined) { setError(r.error); load(); return; }
      setDone({ codes: r.recoveryCodes });
      router.refresh();
    } catch (e) {
      setError(deviceErrorMessage(e, method));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{method === "Ton appareil" || method === "Ton téléphone" ? "Confirmer avec ton appareil" : method}</h2>
        <Badge tone={on ? "kola" : "gris"}>{on ? "Activé" : "Pas encore activé"}</Badge>
      </div>
      {done?.codes ? <RecoveryCodes codes={done.codes} title="C'est activé" /> : done ? <Alert tone="succes" title="C'est activé">À ta prochaine connexion : ton mot de passe, puis {inSentence(method)}.</Alert> : null}
      {error ?? removal?.error ? <Alert tone="erreur">{error ?? removal?.error}</Alert> : null}
      {keys.length ? (
        <ul className="divide-y divide-trait">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold">{k.label}</p>
                <p className="text-sm text-encre-3">{k.elsewhere ? "Fait pour l'ancienne adresse de P2 : à refaire ici." : `Ajouté le ${k.added}${k.used ? ` · dernière connexion ${k.used}` : ""}`}</p>
              </div>
              {recent ? (
                <form action={removeAction}>
                  <input type="hidden" name="passkeyId" value={k.id} />
                  <Submit variant="contour" size="sm" pendingLabel="Retrait…">Retirer</Submit>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      ) : <p className="text-encre-2">Après ton mot de passe, tu confirmes sur cet appareil. Pas de deuxième téléphone, pas de code à recopier.</p>}
      {recent ? (
        <Button type="button" variant={on ? "contour" : "primaire"} onClick={add} disabled={busy} aria-busy={busy}>{busy ? "Un instant…" : on ? "Ajouter un autre appareil" : `Activer ${/^Ton /.test(method) ? "sur cet appareil" : method}`}</Button>
      ) : (
        <form action={reconnectAction} className="space-y-3">
          <p className="text-encre-2">{on ? "Pour ajouter ou retirer un appareil, reconnecte-toi d'abord." : "Pour l'activer, reconnecte-toi d'abord : tu reviendras ici tout de suite après."}</p>
          <Submit variant={on ? "contour" : "primaire"} pendingLabel="Déconnexion…">Me reconnecter</Submit>
        </form>
      )}
    </div>
  );
}
