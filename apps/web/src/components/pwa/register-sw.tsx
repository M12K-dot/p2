"use client";
import { useEffect } from "react";

/** Installe le service worker (production seulement : en développement il gênerait le rechargement à chaud). */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => { /* navigateur sans prise en charge : l'appli marche sans */ });
  }, []);
  return null;
}
