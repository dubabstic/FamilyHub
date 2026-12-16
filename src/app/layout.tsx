import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { MotionProvider } from "@/components/ui/motion-provider";
import { OrganicPatternBg } from "@/components/ui-v2/organic-pattern-bg";
import { DEFAULT_UI_VERSION, UI_VERSION_BOOT_SCRIPT } from "@/lib/ui-version";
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
    // data-ui-version : V1 ou V2, corrigé avant l'affichage par le script ci-dessous
    // (d'où suppressHydrationWarning, limité à cet attribut de <html>).
    <html
      lang="fr"
      data-ui-version={DEFAULT_UI_VERSION}
      suppressHydrationWarning
      className={`h-full ${inter.variable} ${jakarta.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: UI_VERSION_BOOT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <OrganicPatternBg />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
