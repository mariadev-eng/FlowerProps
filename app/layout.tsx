import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/app/contexts/CartContext"; 
import { SearchProvider } from "@/app/contexts/SearchContext"; // 👈 Importando o SearchProvider
import Header from "@/app/components/Header"; // 👈 Importando o Header

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Flower | Buquês & Acessórios",
  description: "Transformando momentos em memórias com arranjos exclusivos.",
  icons: {
    icon: [
      { url: "/icon.png", sizes: "32x32", type: "image/png" },
      { url: "/icon.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icon.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* 👇 Envolvendo tudo com os Provedores (Contextos) */}
        <CartProvider>
          <SearchProvider>
            
            {/* 👇 O Header Global aparecendo em todas as páginas */}
            <Header />
            
            {/* 👇 O conteúdo de cada página */}
            <main className="flex-1 flex flex-col">
              {children}
            </main>

          </SearchProvider>
        </CartProvider>
      </body>
    </html>
  );
}