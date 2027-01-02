import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Import de paquets de chapitre (1 Mo au maximum, contrôlé dans l'action).
  // `serverMinification` : réduire les 20 Mo d'exercices du serveur prenait 1,5 Go pendant la construction (8 Go au plus chez Vercel).
  // Mémoire de la construction (8 Go chez Vercel) : chaque compilation dans son processus, l'une après l'autre ; un seul processus pour
  // les pages ; et pas de cache de compilation gardé d'une construction à l'autre. Ce cache grossissait à chaque envoi, jusqu'à 5 Go :
  // il fallait le relire et le réécrire en entier en plus de compiler, et une construction a manqué de mémoire le 2 janvier 2027.
  experimental: { serverActions: { bodySizeLimit: "2mb" }, serverMinification: false, webpackBuildWorker: true, webpackMemoryOptimizations: true, cpus: 1 },
  // Les types ne se vérifient plus ici : 4,5 Go à eux seuls, et davantage à chaque univers. `npm run typecheck` les vérifie juste avant,
  // sur le même commit, dans `deploy-vercel.yml` : une erreur y arrête l'envoi.
  typescript: { ignoreBuildErrors: true },
  webpack: (c, { dev, isServer, webpack }) => {
    if (!dev) c.cache = Object.freeze({ type: "memory" });
    if (isServer) {
      // Les jeux ne tournent que dans le navigateur : ni Phaser, ni Three.js, ni les scènes en volume (`<univers>-3d`) côté serveur.
      c.resolve.alias = { ...c.resolve.alias, phaser: false, three: false };
      c.plugins.push(new webpack.IgnorePlugin({ resourceRegExp: /^@p2\/game\/src\/[a-z-]+-3d$/ }));
      // Une seule copie des exercices (40 Mo) pour les pages et les actions, au lieu de deux.
      c.module.rules.push({ test: /[\\/]packages[\\/]pedagogy[\\/]src[\\/]/, issuerLayer: { not: ["ssr"] }, layer: "programme" });
    }
    return c;
  },
  transpilePackages: ["@p2/db", "@p2/pedagogy", "@p2/game"],
  serverExternalPackages: ["@node-rs/argon2", "@prisma/client", "pg"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Page ouverte par un lien secret : rien en cache, aucun Referer, aucune indexation.
      { source: "/nouveau-mot-de-passe", headers: [{ key: "Cache-Control", value: "private, no-store" }, { key: "Referrer-Policy", value: "no-referrer" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // Le service worker doit être relu à chaque visite pour que les mises à jour arrivent.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }] },
      // Lecture d'une épreuve sur le téléphone (PDF, photo) : le dossier porte la version, rien n'y change jamais.
      { source: "/lecture/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Décors et personnages en volume : leur nom porte leur empreinte.
      { source: "/univers-3d/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Réponses d'API : jamais en cache, jamais interprétées comme autre chose que du JSON.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
};
export default config;
