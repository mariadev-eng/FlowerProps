import Header from "../components/Header";
import { SiteProviders } from "./providers";
import { CartClient } from "./cart-client";
import CartToast from "../components/CartToast";
import Manutencao from "../components/Manutencao"; // 👈 Importando

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // 👇 MUDE PARA 'false' QUANDO TERMINAR AS EDIÇÕES
  const isMaintenance = false; 

  if (isMaintenance) {
    return <Manutencao />;
  }

  return (
    <SiteProviders>
      <Header />
      {children}
      <CartClient />
      <CartToast />
    </SiteProviders>
  );
}