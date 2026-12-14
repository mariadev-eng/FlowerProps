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
        .eq("available", true) // Só puxa os disponíveis
        .eq("is_christmas", true)
        .order("id", { ascending: false }); // Puxa os mais recentes primeiro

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

      {/* CABEÇALHO DA PÁGINA */}
      <section 
        style={{ 
          display: "flex", 
          flexDirection: "column", 
          alignItems: "center", 
          justifyContent: "center", 
          padding: "100px 20px 60px", // Menos padding em baixo para os produtos ficarem perto
          textAlign: "center",
          position: "relative",
          zIndex: 10
        }}
      >
        <span className="eyebrow" style={{ color: "#b88a44", letterSpacing: "0.2em", fontWeight: 600 }}>
          ESPÍRITO DE NATAL
        </span>
        
        <h1 style={{ 
          fontFamily: "var(--serif)", 
          color: "#1e3a29", 
          fontSize: "clamp(42px, 6vw, 64px)", 
          margin: "16px 0 24px",
          lineHeight: 1.1,
          fontWeight: 500
        }}>
          A nossa Coleção<br />
          de Natal.
        </h1>
        
        <p style={{ 
          color: "#7a7a72", 
          maxWidth: "560px", 
          margin: "0 auto 0", 
          fontSize: "15px", 
          lineHeight: 1.8 
        }}>
          Encontre o presente perfeito ou a decoração ideal para iluminar a sua ceia.
        </p>
      </section>

      {/* VITRINE DE PRODUTOS */}
      <section style={{ padding: "0 20px 80px", position: "relative", zIndex: 10 }}>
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
            background: "transparent",
            border: "1px solid #b88a44",
            color: "#b88a44",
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

    </main>
  );
}