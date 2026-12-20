
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "StageConnect | Votre avenir commence ici",
  description:
    "StageConnect connecte les étudiants et les entreprises pour simplifier la recherche de stages, les candidatures et les conventions.",
  applicationName: "StageConnect",
  keywords: [
    "StageConnect",
    "Stages",
    "Étudiants",
    "Entreprises",
    "Recrutement",
    "Conventions de stage",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
