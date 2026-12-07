"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useCart, CartItem } from "@/app/contexts/CartContext";

// ==========================================
// TIPOS
// ==========================================

type ProductColor = {
  name: string;
  hex: string;
  image: string;
  active: boolean;
};

type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  black_friday_price?: number | null;
  category_id: number;
  image: string | null;
  available: boolean;
  requires_flower_selection: boolean;
  colors: ProductColor[] | null;
  included_complements?: string[] | null;
  is_complement?: boolean;
  complement_order?: number;
  max_flowers?: number | null;
  requires_packaging?: boolean | null;
};

type Flower = {
  name: string;
  image: string;
  extra_price?: number;
};

type PackagingOption = {
  id: string;
  type: "paper" | "ribbon";
  name: string;
  model: string | null;
  packaging_unit: string | null;
  description: string | null;
  image: string | null;
  active: boolean;
  display_order: number;
};

// ==========================================
// PÁGINA
// ==========================================

export default function ProdutoPage() {
  const params = useParams();
  const router = useRouter();
  const productId = Number(params?.id);
  const { addToCart: addToGlobalCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedFlowers, setSelectedFlowers] = useState<Flower[]>([]);
  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(null);
  const [currentImage, setCurrentImage] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");
  const [customMessage, setCustomMessage] = useState("");
  const MESSAGE_MAX = 100;

  const [complements, setComplements] = useState<Product[]>([]);
  const [weeklyFlowers, setWeeklyFlowers] = useState<Flower[]>([]);

  // Finalização
  const [packagingPapers, setPackagingPapers] = useState<PackagingOption[]>([]);
  const [packagingRibbons, setPackagingRibbons] = useState<PackagingOption[]>([]);
  const [selectedPapers, setSelectedPapers] = useState<PackagingOption[]>([]);
  const [selectedRibbon, setSelectedRibbon] = useState<PackagingOption | null>(null);

  // Drawers
  const [isFlowersDrawerOpen, setIsFlowersDrawerOpen] = useState(false);
  const [isFinalizationDrawerOpen, setIsFinalizationDrawerOpen] = useState(false);

  // ==========================================
  // CARREGAR PRODUTO
  // ==========================================

  useEffect(() => {
    async function loadProduct() {
      if (!productId || isNaN(productId)) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", productId)
        .single();

      if (error || !data) {
        console.error("Erro ao carregar produto:", error);
        setNotFound(true);
        setIsLoading(false);
        return;
      }

      setProduct(data);

      const activeColors = (data.colors || []).filter(
        (c: ProductColor) => c.active
      );

      if (activeColors.length > 0) {
        setSelectedColor(activeColors[0]);
        setCurrentImage(activeColors[0].image || data.image || "");
      } else {
        setCurrentImage(data.image || "");
      }

      const { data: flowersData } = await supabase
        .from("weekly_flowers")
        .select("*")
        .eq("active", true)
        .order("position", { ascending: true });

      if (flowersData) {
        const filtered = flowersData.filter((f) => {
          const allowed: string[] = f.allowed_products || [];
          return allowed.includes(data.name);
        });

        setWeeklyFlowers(
          filtered.map((f) => ({
            name: f.name,
            image: f.image || "",
            extra_price: Number(f.extra_price) || 0,
          }))
        );
      }

      if (data.requires_packaging) {
        const { data: packagingData } = await supabase
          .from("packaging_options")
          .select("*")
          .eq("active", true)
          .order("display_order", { ascending: true });

        if (packagingData) {
          setPackagingPapers(packagingData.filter((p) => p.type === "paper"));
          setPackagingRibbons(packagingData.filter((p) => p.type === "ribbon"));
        }
      }

      if (data.category_id !== 4) {
        const { data: complementsData, error: complementsError } = await supabase
          .from("products")
          .select("*")
          .eq("is_complement", true)
          .order("complement_order", { ascending: true });

        if (complementsError) {
          console.error("Erro ao carregar complementos:", complementsError);
          setComplements([]);
        } else {
          const alreadyIncluded = (data.included_complements || []).map(
            (s: string) => s.toLowerCase().trim()
          );

          const filteredComp = (complementsData ?? []).filter(
            (c: Product) => !alreadyIncluded.includes(c.name.toLowerCase().trim())
          );

          setComplements(filteredComp);
        }
      } else {
        setComplements([]);
      }

      setIsLoading(false);
    }

    loadProduct();
  }, [productId]);

  // ==========================================
  // HELPERS
  // ==========================================

  function getAvailableFlowers(): Flower[] {
    return weeklyFlowers;
  }

  function getFlowersExtra(): number {
    return selectedFlowers.reduce((sum, f) => sum + (f.extra_price || 0), 0);
  }

  function handleSelectColor(color: ProductColor) {
    setSelectedColor(color);
    setCurrentImage(color.image || product?.image || "");
  }

  function getActiveColors(): ProductColor[] {
    if (!product?.colors) return [];
    return product.colors.filter((c) => c.active);
  }

  function toggleFlower(flower: Flower) {
    let blocked = false;

    setSelectedFlowers((current) => {
      const exists = current.find((f) => f.name === flower.name);

      if (exists) {
        return current.filter((f) => f.name !== flower.name);
      }

      if (product?.max_flowers && current.length >= product.max_flowers) {
        blocked = true;
        return current;
      }

      return [...current, flower];
    });

    if (blocked) {
      setError(
        `Você pode escolher no máximo ${product?.max_flowers} ${
          product?.max_flowers === 1 ? "flor" : "flores"
        }.`
      );
    } else {
      setError("");
    }
  }

  function isSelected(flower: Flower): boolean {
    return selectedFlowers.some((f) => f.name === flower.name);
  }

  function isFlowerBlocked(flower: Flower): boolean {
    if (!product?.max_flowers) return false;
    if (isSelected(flower)) return false;
    return selectedFlowers.length >= product.max_flowers;
  }

  function togglePaper(paper: PackagingOption) {
    setSelectedPapers((current) => {
      const exists = current.find((p) => p.id === paper.id);

      if (exists) {
        return current.filter((p) => p.id !== paper.id);
      }

      if (current.length >= 2) {
        setError("Você pode escolher no máximo 2 papéis.");
        return current;
      }

      return [...current, paper];
    });
  }

  function toggleRibbon(ribbon: PackagingOption) {
    setSelectedRibbon((current) => (current?.id === ribbon.id ? null : ribbon));
  }

  async function handleShare() {
    if (!product) return;

    const baseUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://www.flowerprops.com.br";

    const productUrl = `${baseUrl}/produto/${product.id}`;
    const shareText = `Olha esse ${product.name} da FLOWER — ${productUrl}`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Olha esse ${product.name} da FLOWER`,
          url: productUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        console.error("Erro ao compartilhar:", err);
      }
    }

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, "_blank");
  }

  function addComplementToCart(complement: Product) {
    const hasPromo = complement.black_friday_price && complement.black_friday_price > 0;
    const complementPrice = hasPromo ? complement.black_friday_price! : complement.price;

    const cartItem: CartItem = {
      ...complement,
      price: complementPrice,
      quantity: 1,
      image: complement.image,
    };

    addToGlobalCart(cartItem);
  }

  function handleAddToCart() {
    if (!product) return;

    const activeColors = getActiveColors();

    if (activeColors.length > 0 && !selectedColor) {
      setError("Escolha uma cor para continuar.");
      return;
    }

    if (product.requires_flower_selection) {
      if (selectedFlowers.length === 0) {
        setError("Escolha pelo menos 1 flor para continuar.");
        return;
      }
    }

    if (product.requires_packaging) {
      if (selectedPapers.length === 0) {
        setError("Escolha a finalização do seu produto (papelaria).");
        return;
      }

      if (!selectedRibbon) {
        setError("Escolha a finalização do seu produto (fita).");
        return;
      }
    }

    const extraFromFlowers = getFlowersExtra();
    const hasPromo = product.black_friday_price && product.black_friday_price > 0;
    const basePrice = hasPromo ? product.black_friday_price! : product.price;
    const finalPrice = basePrice + extraFromFlowers;

    const cartItem: CartItem = {
      ...product,
      quantity: quantity,
      price: finalPrice,
      black_friday_price: product.black_friday_price,
      selected_flowers: selectedFlowers.length > 0 ? selectedFlowers : undefined,
      selected_color: selectedColor?.name,
      image: currentImage || product.image,
      extra_from_flowers: extraFromFlowers,
      custom_message: customMessage.trim() || undefined,
      selected_papers:
        selectedPapers.length > 0
          ? selectedPapers.map((p) => ({
              id: p.id,
              name: p.name,
              model: p.model,
              image: p.image,
            }))
          : undefined,
      selected_ribbon: selectedRibbon
        ? {
            id: selectedRibbon.id,
            name: selectedRibbon.name,
            image: selectedRibbon.image,
          }
        : null,
    };

    addToGlobalCart(cartItem);
  }

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  // ==========================================
  // LOADING & NOT FOUND
  // ==========================================

  if (isLoading) {
    return (
      <main className="product-page">
        <div className="checkout-container">
          <p>Carregando produto...</p>
        </div>
      </main>
    );
  }

  if (notFound || !product) {
    return (
      <main className="product-page">
        <div className="checkout-container" style={{ textAlign: "center", padding: "100px 20px" }}>
          <h1 style={{ fontFamily: "var(--serif)", fontSize: 32, color: "#1e3a29", marginBottom: 20 }}>
            Produto não encontrado
          </h1>
          <p style={{ color: "#7a7a72", marginBottom: 30 }}>
            O produto que você está procurando pode ter sido removido ou o link está incorreto.
          </p>
          <Link href="/" className="button button-primary">
            Voltar para a Home
          </Link>
        </div>
      </main>
    );
  }

  const availableFlowers = getAvailableFlowers();
  const hasFlowers = availableFlowers.length > 0;
  const activeColors = getActiveColors();
  const hasColors = activeColors.length > 0;
  const flowersExtra = getFlowersExtra();

  const hasPromo = product.black_friday_price && product.black_friday_price > 0;
  const displayOriginalPrice = hasPromo ? product.price : 0;
  const displayBasePrice = hasPromo ? product.black_friday_price! : product.price;
  const finalPrice = displayBasePrice + flowersExtra;

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <main className="product-page">
      <section className="product-detail section">
        <Link href="/" className="product-back">
          ← Voltar
        </Link>

        <div className="product-detail-grid">
          {/* IMAGEM */}
          <div className="product-detail-image-wrapper">
            <div className="product-detail-image">
              {currentImage ? (
                <img src={currentImage} alt={product.name} />
              ) : (
                <div className="product-detail-placeholder">🌸</div>
              )}
            </div>

            {product.requires_flower_selection && (
              <div className="product-message">
                <div className="product-message-header">
                  <div>
                    <span className="product-message-label">
                      Uma mensagem especial
                    </span>
                    <span className="product-message-sublabel">
                      Escreva algo pro destinatário (opcional)
                    </span>
                  </div>
                </div>

                <textarea
                  id="custom-message"
                  value={customMessage}
                  onChange={(e) => {
                    if (e.target.value.length <= MESSAGE_MAX) {
                      setCustomMessage(e.target.value);
                    }
                  }}
                  placeholder="Ex: Feliz aniversário, te amo!"
                  maxLength={MESSAGE_MAX}
                  rows={3}
                  className="product-message-input"
                />

                <span
                  className={`product-message-count ${
                    customMessage.length >= MESSAGE_MAX ? "limit" : ""
                  }`}
                >
                  {customMessage.length}/{MESSAGE_MAX}
                </span>
              </div>
            )}
          </div>

          {/* INFO */}
          <div className="product-detail-info">
            <span className="eyebrow">FLOWER PROPS</span>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 16,
                marginBottom: 8,
              }}
            >
              {/* NOME */}
              <h1 style={{ margin: 0 }}>{product.name}</h1>

              <button
                type="button"
                onClick={handleShare}
                aria-label="Compartilhar produto"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "8px 14px",
                  background: "transparent",
                  border: "1px solid #d1d5db",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 600,
                  color: "#3f493b",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  flexShrink: 0,
                  fontFamily: "inherit",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "#166534";
                  e.currentTarget.style.color = "#166534";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#d1d5db";
                  e.currentTarget.style.color = "#3f493b";
                }}
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                <span>Compartilhar</span>
              </button>
            </div>

            {/* PREÇO AQUI (Logo abaixo do nome) */}
            <div className="product-detail-price" style={{ display: "flex", flexDirection: "column", gap: 4, marginBottom: 24 }}>
              {hasPromo && (
                <span style={{ fontSize: 16, color: "#9ca3af", textDecoration: "line-through" }}>
                  {formatPrice(displayOriginalPrice)}
                </span>
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ color: hasPromo ? "#b88a44" : "inherit", fontWeight: "bold", fontSize: 24 }}>
                  {formatPrice(finalPrice)}
                </span>
                {hasPromo && (
                  <span style={{
                    background: "linear-gradient(135deg, #1e3a29 0%, #0f1f15 100%)",
                    color: "#f4e6d3",
                    padding: "4px 8px",
                    borderRadius: "4px",
                    fontSize: "12px",
                    fontWeight: "bold",
                    letterSpacing: "0.1em",
                  }}>
                    BLACK FRIDAY
                  </span>
                )}
              </div>
              {flowersExtra > 0 && (
                <span
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 500,
                    color: "#166534",
                    marginTop: 6,
                    fontFamily: "system-ui",
                    letterSpacing: 0,
                  }}
                >
                  (inclui {formatPrice(flowersExtra)} de flores adicionais)
                </span>
              )}
            </div>

            {/* DESCRIÇÃO AQUI (Logo abaixo do preço) */}
            <p 
              className="product-detail-description"
              style={{ 
                fontSize: "14px", 
                lineHeight: "1.8", 
                color: "#7a7a72", 
                maxWidth: "480px", 
                marginBottom: "24px" 
              }}
            >
              {product.description}
            </p>

            {/* BOTÕES DE QUANTIDADE E COMPRAR AQUI (Logo abaixo da descrição) */}
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 24 }}>
              <div style={{ 
                display: "flex", 
                alignItems: "center", 
                border: "1px solid #d1d5db", 
                borderRadius: 2, 
                height: 58,
                background: "#fff",
                flexShrink: 0
              }}>
                <button 
                  type="button" 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  style={{ width: 46, height: "100%", background: "transparent", border: 0, fontSize: 20, cursor: "pointer", color: "#3f493b" }}
                >
                  −
                </button>
                <span style={{ width: 30, textAlign: "center", fontSize: 14, fontWeight: 600, color: "#3f493b" }}>
                  {quantity}
                </span>
                <button 
                  type="button" 
                  onClick={() => setQuantity(quantity + 1)}
                  style={{ width: 46, height: "100%", background: "transparent", border: 0, fontSize: 20, cursor: "pointer", color: "#3f493b" }}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                className="product-detail-button"
                onClick={handleAddToCart}
                disabled={product.requires_flower_selection && !hasFlowers}
                style={{ flex: 1, minHeight: 58 }}
              >
                Adicionar ao carrinho
                {flowersExtra > 0 && ` (${formatPrice(finalPrice * quantity)})`}
                <span>→</span>
              </button>
            </div>

            {/* VARIAÇÕES DE COR */}
            {hasColors && (
              <div className="product-colors" style={{ marginBottom: 24 }}>
                <div className="product-colors-dots">
                  {activeColors.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      className={`product-color-dot ${
                        selectedColor?.name === color.name ? "active" : ""
                      }`}
                      onClick={() => handleSelectColor(color)}
                      aria-label={`Cor ${color.name}`}
                      title={color.name}
                    >
                      <span
                        className="product-color-swatch"
                        style={{ background: color.hex }}
                      />
                    </button>
                  ))}
                </div>

                {selectedColor && (
                  <span
                    style={{
                      display: "block",
                      fontSize: 12,
                      color: "#7a7a72",
                      marginTop: 8,
                    }}
                  >
                    Cor: <strong style={{ color: "#3f493b" }}>{selectedColor.name}</strong>
                  </span>
                )}
              </div>
            )}

            {product.requires_flower_selection && (
              <p className="product-detail-note">
                Imagem ilustrativa — sua composição será feita com as flores
                escolhidas por você.
              </p>
            )}

            {product.requires_flower_selection && (
              <div style={{ marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setIsFlowersDrawerOpen(true)}
                  disabled={!hasFlowers}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "16px 20px",
                    background: "#fff",
                    border:
                      selectedFlowers.length > 0
                        ? "2px solid #166534"
                        : "1px solid #d1d5db",
                    borderRadius: 8,
                    cursor: !hasFlowers ? "not-allowed" : "pointer",
                    textAlign: "left",
                    fontFamily: "inherit",
                    opacity: !hasFlowers ? 0.5 : 1,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "var(--serif)",
                        fontSize: 18,
                        fontWeight: 500,
                        color: "#3f493b",
                      }}
                    >
                      Escolha suas flores
                    </div>
                    {selectedFlowers.length > 0 && (
                      <div
                        style={{
                          fontSize: 12,
                          color: "#166534",
                          marginTop: 4,
                        }}
                      >
                        {selectedFlowers.length}{" "}
                        {selectedFlowers.length === 1
                          ? "flor escolhida"
                          : "flores escolhidas"}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 20, color: "#9ca3af" }}>→</span>
                </button>
              </div>
            )}

            {product.requires_packaging && (
              <div style={{ marginTop: 16 }}>
                <button
                  type="button"
                  onClick={() => setIsFinalizationDrawerOpen(true)}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "16px 20px",
                    background: "#fff",
                    border:
                      selectedPapers.length > 0 && selectedRibbon
                        ? "2px solid #166534"
                        : "1px solid #d1d5db",
                    borderRadius: 8,
                    cursor: "pointer",
                    textAlign: "left",
                    fontFamily: "inherit",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "var(--serif)",
                        fontSize: 18,
                        fontWeight: 500,
                        color: "#3f493b",
                      }}
                    >
                      Escolha a finalização do seu produto
                    </div>
                    {(selectedPapers.length > 0 || selectedRibbon) && (
                      <div
                        style={{
                          fontSize: 12,
                          color: "#166534",
                          marginTop: 4,
                        }}
                      >
                        {selectedPapers.length > 0 &&
                          selectedPapers.map((p) => p.name).join(", ")}
                        {selectedPapers.length > 0 && selectedRibbon && " · "}
                        {selectedRibbon && `Fita: ${selectedRibbon.name}`}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 20, color: "#9ca3af" }}>→</span>
                </button>
              </div>
            )}

            {error && <div className="account-message error" style={{ marginTop: 16 }}>{error}</div>}
          </div>
        </div>

        {/* COMPLEMENTOS */}
        {complements.length > 0 && product.category_id !== 4 && (
          <div className="product-complements">
            <div className="product-complements-heading">
              <h2>Complete seu presente</h2>
              <span>Combina com o que você escolheu</span>
            </div>

            <div className="product-complements-carousel">
              {complements.map((complement) => {
                const compHasPromo = complement.black_friday_price && complement.black_friday_price > 0;
                const compPrice = compHasPromo ? complement.black_friday_price! : complement.price;

                return (
                  <div key={complement.id} className="product-complement-card">
                    <div className="product-complement-image">
                      {complement.image ? (
                        <img src={complement.image} alt={complement.name} />
                      ) : (
                        <span>🎁</span>
                      )}
                    </div>

                    <div className="product-complement-info">
                      <span className="product-complement-name">
                        {complement.name}
                      </span>
                      <strong className="product-complement-price">
                        {formatPrice(compPrice)}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="product-complement-add"
                      onClick={() => addComplementToCart(complement)}
                      aria-label={`Adicionar ${complement.name} ao carrinho`}
                    >
                      +
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* ========================================== */}
      {/* 🌸 DRAWER: ESCOLHA SUAS FLORES */}
      {/* ========================================== */}
      {product.requires_flower_selection && isFlowersDrawerOpen && (
        <DrawerShell onClose={() => setIsFlowersDrawerOpen(false)}>
          <DrawerHeader
            title="Escolha suas flores"
            subtitle={`${selectedFlowers.length} ${
              selectedFlowers.length === 1 ? "flor escolhida" : "flores escolhidas"
            }`}
            onClose={() => setIsFlowersDrawerOpen(false)}
          />

          <div style={{ padding: 20, flex: 1, overflowY: "auto" }}>
            {!hasFlowers ? (
              <div style={{ textAlign: "center", padding: 40, color: "#7a7a72" }}>
                Flores da semana em atualização.
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 10,
                }}
              >
                {availableFlowers.map((flower) => {
                  const blocked = isFlowerBlocked(flower);
                  const hasExtra = Number(flower.extra_price) > 0;
                  const selected = isSelected(flower);

                  return (
                    <button
                      key={flower.name}
                      type="button"
                      className={`drawer-item-card ${selected ? "active" : ""}`}
                      onClick={() => toggleFlower(flower)}
                      disabled={blocked}
                      style={{
                        opacity: blocked ? 0.4 : 1,
                        cursor: blocked ? "not-allowed" : "pointer",
                      }}
                    >
                      <div className="drawer-item-card-image">
                        {flower.image ? (
                          <img src={flower.image} alt={flower.name} />
                        ) : (
                          <span>🌸</span>
                        )}
                      </div>
                      <span className="drawer-item-card-name">{flower.name}</span>
                      {hasExtra && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            color: "#166534",
                            position: "relative",
                            zIndex: 2,
                          }}
                        >
                          +{formatPrice(flower.extra_price!)}
                        </span>
                      )}
                      {selected && (
                        <span className="drawer-item-card-check">✓</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <DrawerFooter
            onConfirm={() => setIsFlowersDrawerOpen(false)}
            disabled={selectedFlowers.length === 0}
          />
        </DrawerShell>
      )}

      {/* ========================================== */}
      {/* 🎀 DRAWER: ESCOLHA A FINALIZAÇÃO */}
      {/* ========================================== */}
      {product.requires_packaging && isFinalizationDrawerOpen && (
        <DrawerShell onClose={() => setIsFinalizationDrawerOpen(false)}>
          <DrawerHeader
            title="Escolha a finalização do seu produto"
            subtitle={`${selectedPapers.length}/2 papéis · ${
              selectedRibbon ? "1 fita" : "0 fita"
            }`}
            onClose={() => setIsFinalizationDrawerOpen(false)}
          />

          <div style={{ padding: 20, flex: 1, overflowY: "auto" }}>
            <div style={{ marginBottom: 32 }}>
              <h3
                style={{
                  margin: "0 0 4px",
                  fontFamily: "var(--serif)",
                  fontSize: 18,
                  fontWeight: 500,
                  color: "#3f493b",
                }}
              >
                Papelaria
              </h3>
              <p style={{ margin: "0 0 12px", fontSize: 11, color: "#7a7a72" }}>
                Escolha até 2 tipos de papel
              </p>

              {packagingPapers.length === 0 ? (
                <div style={{ textAlign: "center", padding: 20, color: "#7a7a72" }}>
                  Nenhum papel cadastrado.
                </div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 10,
                  }}
                >
                  {packagingPapers.map((paper) => {
                    const isSel = selectedPapers.some((p) => p.id === paper.id);

                    return (
                      <button
                        key={paper.id}
                        type="button"
                        className={`drawer-item-card ${isSel ? "active" : ""}`}
                        onClick={() => togglePaper(paper)}
                      >
                        <div className="drawer-item-card-image">
                          {paper.image ? (
                            <img src={paper.image} alt={paper.name} />
                          ) : (
                            <span>📄</span>
                          )}
                        </div>
                        <span className="drawer-item-card-name">{paper.name}</span>
                        {paper.model && (
                          <span className="drawer-item-card-model">
                            {paper.model}
                          </span>
                        )}
                        {isSel && <span className="drawer-item-card-check">✓</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <h3
                style={{
                  margin: "0 0 4px",
                  fontFamily: "var(--serif)",
                  fontSize: 18,
                  fontWeight: 500,
                  color: "#3f493b",
                }}
              >
                Fita
              </h3>
              <p style={{ margin: "0 0 12px", fontSize: 11, color: "#7a7a72" }}>
                Escolha 1 fita
              </p>

              {packagingRibbons.length === 0 ? (
                <div style={{ textAlign: "center", padding: 20, color: "#7a7a72" }}>
                  Nenhuma fita cadastrada.
                </div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 10,
                  }}
                >
                  {packagingRibbons.map((ribbon) => {
                    const isSel = selectedRibbon?.id === ribbon.id;

                    return (
                      <button
                        key={ribbon.id}
                        type="button"
                        className={`drawer-item-card ${isSel ? "active" : ""}`}
                        onClick={() => toggleRibbon(ribbon)}
                      >
                        <div className="drawer-item-card-image">
                          {ribbon.image ? (
                            <img src={ribbon.image} alt={ribbon.name} />
                          ) : (
                            <span>🎀</span>
                          )}
                        </div>
                        <span className="drawer-item-card-name">{ribbon.name}</span>
                        {ribbon.description && (
                          <span className="drawer-item-card-model">
                            {ribbon.description}
                          </span>
                        )}
                        {isSel && <span className="drawer-item-card-check">✓</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <DrawerFooter
            onConfirm={() => setIsFinalizationDrawerOpen(false)}
            disabled={selectedPapers.length === 0 || !selectedRibbon}
          />
        </DrawerShell>
      )}
    </main>
  );
}

// ==========================================
// COMPONENTES DE DRAWER
// ==========================================

function DrawerShell({
  onClose,
  children,
}: {
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.4)",
          zIndex: 100,
        }}
      />

      <aside
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: "min(560px, 100%)",
          background: "#fff",
          zIndex: 101,
          display: "flex",
          flexDirection: "column",
          boxShadow: "-4px 0 24px rgba(0,0,0,0.12)",
        }}
      >
        {children}
      </aside>
    </>
  );
}

function DrawerHeader({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "20px 24px",
        borderBottom: "1px solid #e0e0dc",
        flexShrink: 0,
      }}
    >
      <div>
        <h2
          style={{
            margin: 0,
            fontFamily: "var(--serif)",
            fontSize: 22,
            fontWeight: 500,
            color: "#3f493b",
          }}
        >
          {title}
        </h2>
        {subtitle && (
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "#7a7a72" }}>
            {subtitle}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        style={{
          background: "transparent",
          border: 0,
          fontSize: 28,
          cursor: "pointer",
          color: "#2f2a26",
          lineHeight: 1,
          padding: 4,
        }}
      >
        ×
      </button>
    </div>
  );
}

function DrawerFooter({
  onConfirm,
  disabled,
}: {
  onConfirm: () => void;
  disabled?: boolean;
}) {
  return (
    <div
      style={{
        padding: "16px 24px",
        borderTop: "1px solid #e0e0dc",
        flexShrink: 0,
        background: "#fff",
      }}
    >
      <button
        type="button"
        onClick={onConfirm}
        disabled={disabled}
        style={{
          width: "100%",
          padding: "14px 20px",
          background: disabled ? "#a3a3a3" : "#166534",
          color: "#fff",
          border: 0,
          borderRadius: 6,
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          cursor: disabled ? "not-allowed" : "pointer",
        }}
      >
        Confirmar
      </button>
    </div>
  );
}