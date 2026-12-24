import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Ápice · todos os times da Vercel num painel", template: "%s · Ápice" },
  description: "Painel privado que reúne os times da Vercel de um portfólio de SaaS: projetos, deploys, domínios, aliases e as variáveis de cada projeto.",
  robots: { index: false, follow: false },
  metadataBase: new URL(process.env.APP_URL || "https://vercel.sysresearch.com.br"),
  openGraph: { title: "Ápice", description: "Todos os times da Vercel de um portfólio de SaaS num painel só." },
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
