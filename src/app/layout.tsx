import type { Metadata, Viewport } from "next";
import "@fontsource-variable/figtree";
import "@fontsource/young-serif";
import "./globals.css";

export const metadata: Metadata = {
  title: "Um Sinal: leitura de mão por foto",
  description:
    "Tire uma foto da palma da mão e veja o que as linhas do coração, da cabeça, da vida e do destino dizem sobre você. Prévia grátis.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1ecf4" },
    { media: "(prefers-color-scheme: dark)", color: "#17111c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
