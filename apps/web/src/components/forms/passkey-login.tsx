"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { passkeyLoginAction, passkeyLoginOptionsAction } from "@/app/actions/passkeys";
import { deviceErrorMessage, passkeysSupported, signWithPasskey } from "@/lib/passkey-client";
import { Alert } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Options = Awaited<ReturnType<typeof passkeyLoginOptionsAction>>;

/**
 * Second facteur par Face ID. Le défi est demandé dès l'affichage : au toucher,
 * l'appareil peut répondre tout de suite (Safari exige un geste tout frais).
 */
export function PasskeyLogin({ method }: { method: string }) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const ready = useRef<{ at: number; options: Promise<Options> } | null>(null);
  const load = useCallback(() => {
    const options = passkeyLoginOptionsAction();
    options.catch(() => { ready.current = null; });
    ready.current = { at: Date.now(), options };
    return options;
  }, []);
  useEffect(() => { if (passkeysSupported()) load(); }, [load]);

  async function go() {
    if (!passkeysSupported()) return setError("Ce navigateur ne sait pas le faire. Ouvre P2 dans Safari ou Chrome.");
    setBusy(true); setError(undefined);
    try {
      // Un défi vit cinq minutes : au-delà de quatre, on en prend un neuf.
      const fresh = ready.current && Date.now() - ready.current.at < 240_000 ? ready.current.options : load();
      const o = await fresh;
      if (o.error !== undefined) { setError(o.error); return; }
      const signed = await signWithPasskey(o.options);
      ready.current = null;
      const r = await passkeyLoginAction(signed);
      if (r.error !== undefined) { setError(r.error); load(); return; }
      // Page rechargée en entier : l'espace s'ouvre avec la session validée.
      window.location.assign(r.to);
    } catch (e) {
      setError(deviceErrorMessage(e, method));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {error ? <Alert tone="erreur">{error}</Alert> : null}
      <Button type="button" size="lg" className="w-full" onClick={go} disabled={busy} aria-busy={busy}>{busy ? "Vérification…" : "Continuer"}</Button>
    </div>
  );
}
