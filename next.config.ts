import type { NextConfig } from "next";

// En-têtes de sécurité appliqués à toutes les pages.
const securityHeaders = [
  // Interdit d'afficher FamilyHub dans un cadre d'un autre site (anti « clickjacking »).
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // N'envoie jamais l'adresse complète (qui peut contenir un lien d'invitation) à un autre site.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Documents des enfants : fichiers jusqu'à 10 Mo (marge pour l'enveloppe du formulaire).
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
    proxyClientMaxBodySize: "12mb",
  },
  async headers() {
    // Sauf la sortie des documents des enfants, qui pose ses propres en-têtes
    // (affichage autorisé dans la page de l'app elle-même, pour les PDF).
    return [{ source: "/((?!enfants/[^/]+/documents/[^/]+/fichier).*)", headers: securityHeaders }];
  },
  // Les pages de FamilyHub dépendent toutes de la session et du foyer :
  // on ne met volontairement aucune donnée familiale en cache côté serveur.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
