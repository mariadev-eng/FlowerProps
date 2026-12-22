"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Snow from "../../components/Snow";
import ProductCard from "../../components/ProductCard";
import { supabase } from "@/lib/supabase";

type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  black_friday_price?: number | null;
  category_id: number;
  image: string | null;
  available: boolean;
  featured?: boolean;
  is_christmas?: boolean | null; // 👈 Adicionado para tipagem
};

export default function ColecaoNatalPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadProducts() {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("available", true)
        .eq("is_christmas", true)
        .order("id", { ascending: false });

      if (error) {
        console.error("Erro ao carregar produtos de natal:", error);
      } else {
        setProducts(data ?? []);
      }
      setIsLoading(false);
    }

    loadProducts();
  }, []);

  return (
    <main style={{ 
      background: "#f9f6f0", 
      minHeight: "100vh", 
      display: "flex", 
      flexDirection: "column",
      position: "relative"
    }}>
      
      <Snow />

      {/* 👇 CABEÇALHO BANNER BORDÔ */}
      <section 
        style={{ 
          background: "#4A0E17", // Cor Marsala/Bordô
          display: "flex", 
          flexDirection: "column", 
          alignItems: "center", 
          justifyContent: "center", 
          padding: "100px 20px 80px",
          textAlign: "center",
          position: "relative",
          zIndex: 10,
          width: "100%"
        }}
      >
        <span className="eyebrow" style={{ color: "#b88a44", letterSpacing: "0.2em", fontWeight: 600 }}>
          ESPÍRITO DE NATAL
        </span>
        
        <h1 style={{ 
          fontFamily: "var(--serif)", 
          color: "#fff", // Texto branco para destacar no bordô
          fontSize: "clamp(36px, 6vw, 64px)", 
          margin: "16px 0 24px",
          lineHeight: 1.1,
          fontWeight: 500
        }}>
          Flores que celebram<br />
          o Natal.
        </h1>
        
        <p style={{ 
          color: "rgba(255,255,255,0.8)", 
          maxWidth: "560px", 
          margin: "0 auto 0", 
          fontSize: "15px", 
          lineHeight: 1.8 
        }}>
          Encontre o presente perfeito ou a decoração ideal para iluminar a sua ceia.
        </p>
      </section>

      {/* VITRINE DE PRODUTOS */}
      <section style={{ padding: "60px 20px", position: "relative", zIndex: 10 }}>
        <div className="product-grid" style={{ maxWidth: "1240px", margin: "0 auto" }}>
          {isLoading ? (
            <p style={{ textAlign: "center", width: "100%", color: "#7a7a72" }}>Carregando coleção...</p>
          ) : products.length === 0 ? (
            <p style={{ textAlign: "center", width: "100%", color: "#7a7a72" }}>Nenhum produto disponível no momento.</p>
          ) : (
            products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))
          )}
        </div>
      </section>

      {/* BOTÃO PARA ENCOMENDA DE ARRANJO */}
      <section style={{ padding: "0 20px 100px", textAlign: "center", position: "relative", zIndex: 10 }}>
        <p style={{ color: "#7a7a72", fontSize: "15px", marginBottom: "20px" }}>
          Quer um arranjo exclusivo feito sob medida?
        </p>
        <Link 
          href="/encomendas-natal" 
          className="button" 
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px 32px",
            background: "#4A0E17", // Botão bordô
            border: "1px solid #4A0E17",
            color: "#fff",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            textDecoration: "none",
            transition: "all 0.3s ease"
          }}
        >
          Encomendar Arranjo de Natal
        </Link>
      </section>

      {/* ESTILOS RESPONSIVOS PARA MOBILE */}
      <style jsx>{`
        @media (max-width: 768px) {
          .product-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 10px !important;
          }
          section {
            padding-left: 15px !important;
            padding-right: 15px !important;
          }
        }
        @media (max-width: 480px) {
          .product-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

    </main>
  );
}