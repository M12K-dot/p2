import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "P2 maths — les maths en mode aventure",
    short_name: "P2 maths",
    description: "Leçons, exercices corrigés et jeux de maths pour les élèves du Cameroun.",
    lang: "fr",
    start_url: "/tableau-de-bord",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fbf7ef",
    theme_color: "#212a6b",
    categories: ["education"],
    icons: [
      { src: "/icones/p2-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/p2-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icones/p2-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icones/p2.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
