"use client";

import { useEffect, useState } from "react";
import ProductCard from "../components/ProductCard"; 
import { supabase } from "../../lib/supabase"; 
import Link from "next/link";
import Snow from "../components/Snow"; 
import { useCart } from "../contexts/CartContext"; 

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
  is_christmas?: boolean | null; // 👈 AQUI: Adicionado o campo para o TypeScript não reclamar
};

type Subscription = {
  id: number;
  name: string;
  description: string;
  price: number;
  frequency: string;
  deliveries_per_month: number;
  image: string | null;
  available: boolean;
};

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isProductsLoading, setIsProductsLoading] = useState(true);
  const [isSubsLoading, setIsSubsLoading] = useState(true);

  const { addToCart } = useCart();

  useEffect(() => {
    async function loadProducts() {
      setIsProductsLoading(true);
      const { data, error } = await supabase.from("products").select("*");
      if (error) {
        console.error("ERRO SUPABASE:", error);
        setProducts([]);
      } else {
        setProducts(data ?? []);
      }
      setIsProductsLoading(false);
    }

    async function loadSubscriptions() {
      setIsSubsLoading(true);
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("available", true)
        .order("display_order", { ascending: true });

      if (error) {
        console.error("ERRO ASSINATURAS:", error);
        setSubscriptions([]);
      } else {
        setSubscriptions(data ?? []);
      }
      setIsSubsLoading(false);
    }

    loadProducts();
    loadSubscriptions();
  }, []);

  const fallbackImage = "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=85";

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  return (
    <main>
      <Snow />

      {/* ==================== HERO ==================== */}
      <section className="hero" id="inicio" style={{ background: "#4A0E17" }}>
        <div 
          className="hero-image" 
          style={{ backgroundImage: "url('https://stqpsaaxejtjhkbyapys.supabase.co/storage/v1/object/public/banners/hero.jpeg')" }} 
        />
        <div className="hero-content">
          <span className="eyebrow">ESPÍRITO DE NATAL</span>
          <h1>
            O seu Natal <br /><em> merece flores.</em>
          </h1>
          <p>Transforme o fim de ano em memórias inesquecíveis com nossos arranjos e presentes exclusivos para as festas.</p>
          <div className="hero-buttons">
            <Link href="/colecao-natal" className="button button-primary">
              Ver Coleção de Natal
            </Link>
            <a href="#assinaturas" className="button button-outline">Conhecer assinaturas</a>
          </div>
        </div>
      </section>

      {/* ==================== COLEÇÃO DE NATAL (VITRINE) ==================== */}
      <section className="section" id="colecao-natal" style={{ padding: "80px 20px", background: "#fdfcfb" }}>
        <div className="section-heading centered" style={{ marginBottom: 40 }}>
          <span className="eyebrow" style={{ color: "#b88a44" }}>ESPÍRITO DE NATAL</span>
          <h2 style={{ fontFamily: "var(--serif)", color: "#1e3a29", fontSize: "42px" }}>
            A nossa <em>Coleção de Natal</em>
          </h2>
          <p style={{ color: "#7a7a72", marginTop: 10, maxWidth: 600, margin: "10px auto" }}>
            Encontre o presente perfeito ou a decoração ideal para iluminar a sua ceia.
          </p>
        </div>

        <div className="product-grid" style={{ maxWidth: "1240px", margin: "0 auto" }}>
          {products
            .filter((p) => p.available && p.is_christmas) 
            .slice(0, 4)
            .map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
        </div>

        <div style={{ textAlign: "center", marginTop: 40 }}>
          <Link href="/colecao-natal" className="button button-outline dark">
            Ver toda a Coleção de Natal
          </Link>
        </div>
      </section>

      {/* ==================== CARDS DE ENCOMENDA DE ARRANJO ==================== */}
      <section style={{ 
        width: "100%", 
        display: "grid", 
        gridTemplateColumns: "1fr 1fr", 
        minHeight: "70vh", 
        background: "#f7f6f2"
      }}>
        
        {/* Card 1: Arranjos de Natal (Foto) */}
        <Link href="/encomendas-natal" style={{ 
          position: "relative", 
          display: "flex",
          alignItems: "flex-end",
          padding: "60px", 
          textDecoration: "none",
          background: `linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 40%), url('https://stqpsaaxejtjhkbyapys.supabase.co/storage/v1/object/public/banners/arranjonatal.jpeg') center/cover`
        }}>
          <div style={{ position: "relative", zIndex: 2, maxWidth: "500px" }}>
            <span style={{ color: "#b88a44", fontSize: "12px", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", display: "block", marginBottom: "16px", textShadow: "1px 1px 3px rgba(0,0,0,0.5)" }}>
              Encomendas Especiais
            </span>
            <h3 style={{ color: "#fff", fontFamily: "var(--serif)", fontSize: "clamp(36px, 4vw, 56px)", margin: 0, lineHeight: 1.1, textShadow: "2px 2px 5px rgba(0,0,0,0.6)" }}>
              Arranjos de Natal
            </h3>
            <p style={{ color: "rgba(255,255,255,0.9)", fontSize: "16px", marginTop: "16px", marginBottom: 0, fontWeight: 300, textShadow: "1px 1px 3px rgba(0,0,0,0.6)" }}>
              Faça sua encomenda exclusiva para iluminar a ceia e a sua casa.
            </p>
          </div>
        </Link>

        {/* Card 2: Detalhes da Encomenda (BORDÔ) */}
        <Link href="/encomendas-natal" style={{ 
          position: "relative", 
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          textAlign: "center",
          padding: "60px",
          textDecoration: "none",
          background: "#5a1c22",
          borderLeft: "1px solid #4a151a"
        }}>
          <div style={{ maxWidth: "400px" }}>
            <span style={{ color: "#e8c49c", fontSize: "12px", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: "20px", display: "block" }}>
              Feito sob medida
            </span>
            
            <h3 style={{ color: "#fff", fontFamily: "var(--serif)", fontSize: "clamp(32px, 3vw, 48px)", margin: 0, lineHeight: 1.2 }}>
              Personalize seu <br />Arranjo
            </h3>
            
            <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "15px", marginTop: "24px", marginBottom: "32px", lineHeight: 1.6 }}>
              Escolha o tamanho, a ocasião e os detalhes florais. Nossa equipe cria uma composição única e exclusiva para o seu momento.
            </p>
            
            <div style={{ textAlign: "left", marginBottom: "40px", display: "inline-block" }}>
              <p style={{ margin: "0 0 10px 0", fontSize: "14px", color: "#fff", fontWeight: 500 }}>
                <span style={{ color: "#e8c49c", marginRight: "10px" }}>✓</span> Flores frescas da semana
              </p>
              <p style={{ margin: "0 0 10px 0", fontSize: "14px", color: "#fff", fontWeight: 500 }}>
                <span style={{ color: "#e8c49c", marginRight: "10px" }}>✓</span> Opções de tamanho (PP a Grande)
              </p>
              <p style={{ margin: "0", fontSize: "14px", color: "#fff", fontWeight: 500 }}>
                <span style={{ color: "#e8c49c", marginRight: "10px" }}>✓</span> Entrega agendada para Dezembro
              </p>
            </div>

            <span style={{ 
              display: "block", 
              padding: "18px 40px", 
              background: "#4a151a", 
              color: "#fff", 
              fontSize: "13px", 
              fontWeight: 700, 
              letterSpacing: "0.15em", 
              textTransform: "uppercase",
              borderRadius: "2px",
              transition: "background 0.3s"
            }}>
              Iniciar Encomenda
            </span>
          </div>
        </Link>

      </section>

      {/* ==================== ASSINATURAS NA HOME ==================== */}
      <section className="section" id="assinaturas" style={{ background: "#f2ece6", padding: "80px 20px", borderRadius: 12, margin: "40px auto", maxWidth: "1240px" }}>
        <div className="section-heading centered" style={{ marginBottom: 40 }}>
          <span className="eyebrow" style={{ color: "#b88a44" }}>FLOWER EM CASA</span>
          <h2 style={{ fontFamily: "var(--serif)", color: "#4A0E17" }}>Assine e receba flores <em style={{ color: "#b88a44" }}>sempre.</em></h2>
          <p style={{ color: "#7a7a72", marginTop: 10 }}>Escolha a frequência e receba flores frescas todos os meses.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
          {isSubsLoading ? (
            <p style={{ width: "100%", textAlign: "center", color: "#7a7a72" }}>Carregando planos...</p>
          ) : subscriptions.length === 0 ? (
            <p style={{ width: "100%", textAlign: "center", color: "#7a7a72" }}>Nenhum plano disponível no momento.</p>
          ) : (
            subscriptions.map((sub) => {
              return (
                <div key={sub.id} className="subscription-card" style={{ border: "1px solid #e2e5dc", borderRadius: 8, overflow: "hidden", background: "#fff" }}>
                  <div className="subscription-card-image" style={{ height: "250px" }}>
                    <img src={sub.image || fallbackImage} alt={sub.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div className="subscription-card-content" style={{ padding: "20px", display: "flex", flexDirection: "column" }}>
                    <span className="eyebrow" style={{ color: "#b88a44" }}>{sub.deliveries_per_month} {sub.deliveries_per_month === 1 ? "entrega por mês" : "entregas por mês"}</span>
                    <h2 style={{ fontFamily: "var(--serif)", color: "#1e3a29", fontSize: "28px", margin: "10px 0" }}>{sub.name}</h2>
                    <p style={{ color: "#7a7a72", fontSize: "13px", marginBottom: "20px" }}>{sub.description}</p>

                    <div style={{ marginTop: "auto", paddingTop: "20px", borderTop: "1px solid #e2e5dc" }}>
                      <strong style={{ color: "#1e3a29", fontSize: "28px", fontFamily: "var(--serif)" }}>
                        {formatPrice(sub.price)}
                      </strong>
                      <span style={{ color: "#7a7a72", fontSize: "12px", marginLeft: 5 }}>/mês</span>
                    </div>

                    <Link href="/assinaturas" style={{ display: "block", textAlign: "center", marginTop: "20px", padding: "12px", background: "#1e3a29", color: "#fff", borderRadius: "4px", fontSize: "11px", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                      Assinar agora
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* ==================== SEÇÃO NATAL ==================== */}
      <section className="christmas-section" id="natal">
        <span className="eyebrow">ESPÍRITO DE NATAL</span>
        <h2>O Natal merece flores.<br />E o seu amor merece a Flower.</h2>
        <p>Estamos preparando uma curadoria especial de presentes, velas e arranjos exclusivos para iluminar o seu fim de ano.</p>
        <Link href="/encomendas-natal" className="button button-gold">
          Encomendar arranjo de Natal
        </Link>
      </section>

      {/* ==================== COMPLEMENTE SEU PRESENTE (CHOCOLATES) ==================== */}
      <section id="produtos" style={{ padding: "80px 0", background: "#fdfcfb", width: "100%", overflow: "hidden" }}>
        <div className="section-heading centered" style={{ padding: "0 20px", marginBottom: 40, maxWidth: "1240px", margin: "0 auto 40px" }}>
          <span className="eyebrow" style={{ color: "#b88a44" }}>UM TOQUE ESPECIAL</span>
          <h2 style={{ fontFamily: "var(--serif)", color: "#1e3a29" }}>Complemente seu presente</h2>
          <p style={{ color: "#7a7a72", marginTop: 10 }}>Adoce o momento com os deliciosos chocolates da Cacau Show.</p>
        </div>

        <div style={{ maxWidth: "1240px", margin: "0 auto", padding: "0 20px" }}>
          <div className="carousel-wrapper">
            <div className="carousel-track">
              {(() => {
                const palavrasChave = ["speculos", "wafer", "lacreme gold", "lacreme pistache", "panetone", "avelã", "lacreme natal"];
                const chocolates = products.filter((p) => {
                  const name = p.name.toLowerCase();
                  return p.category_id === 4 && palavrasChave.some(palavra => name.includes(palavra));
                });
                if (chocolates.length === 0) return <p style={{ color: "#7a7a72" }}>Em breve...</p>;
                return [...chocolates, ...chocolates].map((product, index) => (
                  <div key={`${product.id}-${index}`} className="carousel-card">
                    <ProductCard product={product} />
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== SOBRE ==================== */}
      <section className="about section" id="sobre">
        <span className="eyebrow">O ATELIÊ FLOWER</span>
        <h2>Mais do que flores.<br /><em>Momentos.</em></h2>
        <p>No Ateliê FLOWER, cada composição é pensada para transmitir sentimentos, celebrar pessoas e transformar pequenos momentos em grandes lembranças.</p>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="footer" style={{ background: "#4A0E17" }}>
        <div className="footer-brand">
          <img src="/images/logofooternew.png" alt="FLOWER Buquês & Acessórios" className="footer-logo" style={{ width: "200px" }} />
        </div>
        <div className="footer-links">
          <a href="https://instagram.com/_flowerprops_" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href="https://wa.me/5522992298475" target="_blank" rel="noopener noreferrer">WhatsApp</a>
          <a href="#">Contato</a>
          <a href="#">Política de privacidade</a>
        </div>
        <p>© 2026 FLOWER. Todos os direitos reservados.</p>
      </footer>
    </main>
  );
}