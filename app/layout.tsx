"use client"; // 👈 Adicionado para podermos usar o usePathname

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/app/contexts/CartContext"; 
import { SearchProvider } from "@/app/contexts/SearchContext";
import Header from "@/app/components/Header";
import { usePathname } from "next/navigation"; // 👈 Importando o hook

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  // 👇 Verifica se a rota atual é do admin
  const isAdminRoute = pathname.startsWith("/admin");

  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <SearchProvider>
            
            {/* 👇 Só renderiza o Header da loja se NÃO for rota de admin */}
            {!isAdminRoute && <Header />}
            
            <main className="flex-1 flex flex-col">
              {children}
            </main>

          </SearchProvider>
        </CartProvider>
      </body>
    </html>
  );
}