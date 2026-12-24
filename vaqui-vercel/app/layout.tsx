import Script from "next/script";
import "./globals.css";
export const metadata = {
  title: "VAQUI News | Negócios do Vale do Taquari",
  description: "Economia, empresas e artigos do Vale do Taquari.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}<Script src="/abel-contato.js" data-marca="vaqui" strategy="afterInteractive" /></body>
    </html>
  );
}
