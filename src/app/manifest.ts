import type { MetadataRoute } from "next";

/**
 * Carte d'identité de l'app pour les téléphones (« Sur l'écran d'accueil »).
 * Grâce à elle, l'iPhone traite FamilyHub comme une vraie app : icône, nom,
 * plein écran et ouverture directe sur l'accueil.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FamilyHub",
    short_name: "FamilyHub",
    description: "Une famille bien organisée, une vie plus sereine.",
    lang: "fr",
    start_url: "/accueil",
    scope: "/",
    display: "standalone",
    background_color: "#faf8f5",
    theme_color: "#faf8f5",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
