import type { Metadata, Viewport } from "next";
import "./globals.css";
import Abertura from "@/components/abertura";

export const metadata: Metadata = {
  title: { default: "Ápice · todos os times da Vercel num painel", template: "%s · Ápice" },
  description: "Painel que reúne os times da Vercel de um portfólio de SaaS: projetos, deploys, domínios, aliases e variáveis que faltam em cada projeto.",
  applicationName: "Ápice",
  authors: [{ name: "Estevam Souza", url: "https://www.estevamsouza.com.br" }],
  robots: { index: false, follow: false }, // só o site público, em (site)/layout.tsx, aparece nos buscadores,
  metadataBase: new URL(process.env.APP_URL || "https://apice.sysresearch.com.br"),
  openGraph: { type: "website", siteName: "Ápice", locale: "pt_BR", images: [{ url: "/brand/og.png", width: 1200, height: 630, alt: "Ápice" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans"><Abertura />{children}</body>
    </html>
  );
}
