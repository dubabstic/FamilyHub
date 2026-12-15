import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FamilyHub",
  description: "Organisation familiale partagée",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
