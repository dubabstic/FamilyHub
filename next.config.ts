import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
