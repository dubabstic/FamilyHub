import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/ui/motion-provider";
import "./globals.css";

// Polices téléchargées à la construction et servies par l'app (aucun appel à Google côté visiteur).
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: "FamilyHub",
  description: "Une famille bien organisée, une vie plus sereine.",
  applicationName: "FamilyHub",
  // Ouverte depuis l'écran d'accueil de l'iPhone, l'app s'affiche en plein écran.
  appleWebApp: { capable: true, title: "FamilyHub", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#faf8f5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-ui-version="v2" : la V1 a été retirée (choix de Simon), la V2 est la seule interface.
    // Les styles V2 restent écrits avec la variante « v2: » et [data-ui-version="v2"].
    <html
      lang="fr"
      data-ui-version="v2"
      className={`h-full ${inter.variable} ${jakarta.variable}`}
    >
      <body className="flex min-h-full flex-col">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
