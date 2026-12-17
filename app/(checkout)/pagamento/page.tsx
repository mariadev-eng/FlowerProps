"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { initMercadoPago, CardPayment } from "@mercadopago/sdk-react";
import { supabase } from "@/lib/supabase";

initMercadoPago(process.env.NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY!, {
  locale: "pt-BR",
});

type CartItem = {
  id: number;
  name: string;
  price: number;
  black_friday_price?: number | null;
  image: string;
  quantity: number;
  type?: string;
  delivery_day?: string;
  selected_flowers?: Array<{ name: string; image: string; extra_price?: number }>;
  selected_color?: string;
  custom_message?: string;
  [key: string]: any;
};

type CustomerData = {
  name: string;
  phone: string;
  email: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  observation: string;
  deliveryMethod: "delivery" | "pickup";
};

const DELIVERY_FEE = 15;

export default function PaymentPage() {
  const router = useRouter();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [customerData, setCustomerData] = useState<CustomerData | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

  const [isFinishing, setIsFinishing] = useState(false);
  const [isProcessingCard, setIsProcessingCard] = useState(false);
  const [showCardBrick, setShowCardBrick] = useState(false);
  const [error, setError] = useState("");

  const [pixData, setPixData] = useState<{
    qrCode: string;
    qrCodeBase64: string;
    paymentId: number;
    orderId: number;
  } | null>(null);

  useEffect(() => {
    const savedCart = localStorage.getItem("flower-cart");
    const savedCheckout = localStorage.getItem("flower-checkout");
    const savedCoupon = localStorage.getItem("flower-applied-coupon");

    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch {
        localStorage.removeItem("flower-cart");
      }
    }

    if (savedCheckout) {
      try {
        setCustomerData(JSON.parse(savedCheckout));
      } catch {
        localStorage.removeItem("flower-checkout");
      }
    }

    if (savedCoupon) {
      try {
        setAppliedCoupon(JSON.parse(savedCoupon));
      } catch {
        localStorage.removeItem("flower-applied-coupon");
      }
    }
  }, []);

  function getItemPrice(item: CartItem) {
    if (item.black_friday_price && item.black_friday_price > 0) {
      return item.black_friday_price;
    }
    return item.price;
  }

  const subtotal = cartItems.reduce(
    (total, item) => total + getItemPrice(item) * item.quantity,
    0
  );

  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discount_type === "percentage") {
      discountAmount = (subtotal * appliedCoupon.discount_value) / 100;
    } else {
      discountAmount = appliedCoupon.discount_value;
    }
  }
  const finalDiscount = Math.min(discountAmount, subtotal);

  const deliveryFee =
    customerData?.deliveryMethod === "delivery" ? DELIVERY_FEE : 0;

  const total = subtotal - finalDiscount + deliveryFee;

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function getDeviceId(): string | null {
    if (typeof window === "undefined") return null;
    return (window as any).MP_DEVICE_SESSION_ID || null;
  }

  function goBack() {
    router.push("/revisao");
  }

  async function saveOrderToSupabase(paymentMethodType: string) {
    if (!customerData) {
      throw new Error("Dados do cliente não encontrados.");
    }

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        customer_name: customerData.name,
        customer_phone: customerData.phone,
        customer_email: customerData.email,
        delivery_method: customerData.deliveryMethod,
        delivery_day:
          cartItems.find((item: any) => item.delivery_day)?.delivery_day ||
          null,
        cep: customerData.cep,
        street: customerData.street,
        number: customerData.number,
        complement: customerData.complement,
        neighborhood: customerData.neighborhood,
        city: customerData.city,
        observation: customerData.observation,
        subtotal,
        delivery_fee: deliveryFee,
        total,
        discount_percent:
          appliedCoupon?.discount_type === "percentage"
            ? appliedCoupon.discount_value
            : 0,
        discount_amount: finalDiscount,
        payment_method: paymentMethodType,
        payment_status: "pending",
        order_status: "pending",
      })
      .select()
      .single();

    if (orderError) {
      console.error("ERRO AO CRIAR PEDIDO:", orderError);
      throw new Error(orderError.message || "Erro ao criar pedido.");
    }

    const orderItems = cartItems.map((item: any) => ({
      order_id: order.id,
      product_id: item.type === "subscription" ? null : item.id,
      product_name: item.name,
      product_price: getItemPrice(item),
      quantity: item.quantity,
      subtotal: getItemPrice(item) * item.quantity,
      item_type: item.type === "subscription" ? "subscription" : "product",
      selected_flowers: item.selected_flowers || [],
      selected_color: item.selected_color || null,
      custom_message: item.custom_message || null,
    }));

    const { error: itemsError } = await supabase
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      console.error("ERRO AO CRIAR ITENS:", itemsError);
      throw new Error("Erro ao salvar produtos do pedido.");
    }

    return order.id;
  }

  async function handlePixPayment() {
    setIsFinishing(true);
    setError("");

    if (!customerData) {
      setError("Dados do cliente não encontrados.");
      setIsFinishing(false);
      return;
    }

    try {
      const orderId = await saveOrderToSupabase("pix");

      const deviceId = getDeviceId();

      const response = await fetch("/api/mercado-pago/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_method_id: "pix",
          transaction_amount: total,
          device_id: deviceId,
          payer: {
            email: customerData.email,
            first_name: customerData.name.split(" ")[0],
            last_name: customerData.name.split(" ").slice(1).join(" "),
          },
          description: `Pedido FLOWER PROPS #${orderId}`,
          external_reference: `FLOWER-${orderId}`,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erro ao gerar Pix.");
      }

      setPixData({
        qrCode: result.qr_code,
        qrCodeBase64: result.qr_code_base64,
        paymentId: result.id,
        orderId,
      });

      localStorage.setItem("flower-order-id", String(orderId));

      setIsFinishing(false);
    } catch (err: any) {
      console.error("Erro no Pix:", err);
      setError(err?.message || "Erro ao gerar Pix. Tente novamente.");
      setIsFinishing(false);
    }
  }

  function copyPixCode() {
    if (!pixData) return;
    navigator.clipboard.writeText(pixData.qrCode);
    alert("Código Pix copiado! Cole no seu app do banco.");
  }

  // Polling do Pix
  useEffect(() => {
    if (!pixData) return;

    const interval = setInterval(async () => {
      try {
        const { data, error } = await supabase
          .from("orders")
          .select("payment_status")
          .eq("id", pixData.orderId)
          .single();

        if (error) {
          console.error("Erro ao verificar pagamento:", error);
          return;
        }

        if (
          data?.payment_status === "paid" ||
          data?.payment_status === "approved"
        ) {
          clearInterval(interval);
          localStorage.setItem("flower-order-id", String(pixData.orderId));
          localStorage.removeItem("flower-cart");
          router.push(`/acompanhar/${pixData.orderId}`);
        }
      } catch (err) {
        console.error("Erro no polling:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [pixData, router]);

  return (
    <main className="payment-page">
      <header className="payment-header">
        <div className="payment-header-inner">
          <a
            href="/"
            className="payment-logo"
            style={{ display: "flex", alignItems: "center" }}
          >
            <img
              src="/images/logonova.png"
              alt="FLOWER"
              style={{ height: "80px", width: "auto", objectFit: "contain" }}
            />
          </a>

          <div className="payment-header-title">Pagamento</div>

          <button type="button" onClick={goBack} className="payment-back">
            ← Voltar à revisão
          </button>
        </div>
      </header>

      <div className="payment-steps">
        <div className="payment-step completed">
          <span>✓</span>
          <p>Carrinho</p>
        </div>
        <div className="payment-line completed" />
        <div className="payment-step completed">
          <span>✓</span>
          <p>Dados</p>
        </div>
        <div className="payment-line completed" />
        <div className="payment-step completed">
          <span>✓</span>
          <p>Revisão</p>
        </div>
        <div className="payment-line active" />
        <div className="payment-step current">
          <span>4</span>
          <p>Pagamento</p>
        </div>
      </div>

      <div className="payment-container">
        <section className="payment-main">
          <div className="payment-intro">
            <span className="payment-eyebrow">FINALIZAÇÃO</span>
            <h1>
              Escolha como
              <br />
              <em>pagar.</em>
            </h1>
            <p>Selecione a forma de pagamento para concluir seu pedido.</p>
          </div>

          {error && (
            <div className="account-message error" style={{ marginBottom: 20 }}>
              {error}
            </div>
          )}

          {!pixData && !showCardBrick && (
            <>
              <section className="payment-card payment-instructions">
                <div className="payment-card-heading">
                  <span>01</span>
                  <div>
                    <h2>Pix</h2>
                    <p>Pagamento instantâneo, sem sair do site</p>
                  </div>
                </div>

                <div className="pix-information">
                  <div className="pix-symbol">PIX</div>
                  <div>
                    <strong>Simples, rápido e seguro</strong>
                    <p>
                      Após finalizar, o QR Code será gerado pra você escanear.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="finish-payment-button"
                  onClick={handlePixPayment}
                  disabled={isFinishing}
                  style={{ marginTop: 16 }}
                >
                  {isFinishing ? "Gerando Pix..." : "Pagar com Pix"}
                  {!isFinishing && <span>→</span>}
                </button>
              </section>

              <section className="payment-card payment-instructions">
                <div className="payment-card-heading">
                  <span>02</span>
                  <div>
                    <h2>Cartão de crédito</h2>
                    <p>Pagamento seguro, sem sair do site</p>
                  </div>
                </div>

                <div
                  className="pix-information"
                  style={{ background: "#dbeafe" }}
                >
                  <div
                    className="pix-symbol"
                    style={{ background: "#1e40af", fontSize: 22 }}
                  >
                    💳
                  </div>
                  <div>
                    <strong>Protegido pelo Mercado Pago</strong>
                    <p>Preencha os dados do cartão abaixo com segurança.</p>
                  </div>
                </div>

                <button
                  type="button"
                  className="finish-payment-button"
                  onClick={() => setShowCardBrick(true)}
                  style={{ marginTop: 16, background: "#1e40af" }}
                >
                  Pagar com cartão de crédito
                  <span>→</span>
                </button>
              </section>

              <p className="payment-note" style={{ marginTop: 24 }}>
                💡 Dica: o Pix é aprovado na hora. Para cartão, o pagamento é
                processado com segurança aqui mesmo no site.
              </p>
            </>
          )}

          {showCardBrick && !pixData && (
            <section className="payment-card payment-instructions">
              <div className="payment-card-heading">
                <span>02</span>
                <div>
                  <h2>Cartão de crédito</h2>
                  <p>Preencha os dados do cartão</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCardBrick(false)}
                style={{
                  background: "transparent",
                  border: 0,
                  color: "#7a7a72",
                  fontSize: 12,
                  textDecoration: "underline",
                  cursor: "pointer",
                  marginBottom: 16,
                }}
              >
                ← Escolher outra forma de pagamento
              </button>

              <CardPayment
                initialization={{ amount: total }}
                customization={{
                  paymentMethods: {
                    types: {
                      excluded: ["debit_card"],
                    },
                  },
                }}
                onSubmit={async (formData) => {
                  setIsProcessingCard(true);
                  setError("");

                  try {
                    const orderId = await saveOrderToSupabase("card_credito");

                    const response = await fetch("/api/mercado-pago/process", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        token: formData.token,
                        payment_method_id: formData.payment_method_id,
                        installments: formData.installments,
                        transaction_amount: total,
                        payer: {
                          email:
                            customerData?.email || "cliente@email.com",
                          first_name:
                            customerData?.name?.split(" ")[0] || "Cliente",
                          last_name:
                            customerData?.name
                              ?.split(" ")
                              .slice(1)
                              .join(" ") || "Flower",
                        },
                        description: `Pedido FLOWER PROPS #${orderId}`,
                        external_reference: `FLOWER-${orderId}`,
                        device_id: (formData as any).device_id,
                      }),
                    });

                    const result = await response.json();

                    if (!response.ok || result.status !== "approved") {
                      throw new Error(
                        result.error ||
                          "Pagamento não aprovado. Verifique os dados do cartão."
                      );
                    }

                    localStorage.setItem("flower-order-id", String(orderId));
                    localStorage.removeItem("flower-cart");

                    router.push(`/acompanhar/${orderId}`);
                  } catch (err: any) {
                    console.error("Erro no pagamento do cartão:", err);
                    setError(
                      err?.message ||
                        "Erro ao processar o pagamento. Verifique os dados do cartão."
                    );
                  } finally {
                    setIsProcessingCard(false);
                  }
                }}
              />

              {isProcessingCard && (
                <p
                  style={{
                    textAlign: "center",
                    fontSize: 13,
                    color: "#7a7a72",
                    marginTop: 16,
                  }}
                >
                  Processando pagamento...
                </p>
              )}
            </section>
          )}

          {pixData && (
            <section className="payment-card payment-instructions">
              <div className="payment-card-heading">
                <span>✓</span>
                <div>
                  <h2>Escaneie o QR Code</h2>
                  <p>Abra o app do seu banco e escaneie o código abaixo.</p>
                </div>
              </div>

              <div
                className="pix-qrcode-container"
                style={{ textAlign: "center", padding: "30px 0" }}
              >
                <img
                  src={`data:image/png;base64,${pixData.qrCodeBase64}`}
                  alt="QR Code Pix"
                  style={{
                    maxWidth: 260,
                    margin: "0 auto 20px",
                    display: "block",
                  }}
                />

                <button
                  type="button"
                  className="button button-primary dark"
                  onClick={copyPixCode}
                  style={{ marginTop: 10 }}
                >
                  Copiar código Pix
                </button>

                <div
                  style={{
                    marginTop: 30,
                    padding: 20,
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: 8,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      border: "3px solid #166534",
                      borderTopColor: "transparent",
                      borderRadius: "50%",
                      animation: "spin 1s linear infinite",
                    }}
                  />
                  <p
                    style={{
                      color: "#166534",
                      fontWeight: 600,
                      margin: 0,
                    }}
                  >
                    Aguardando confirmação do pagamento...
                  </p>
                  <p
                    style={{
                      fontSize: 12,
                      color: "#166534",
                      margin: 0,
                      opacity: 0.8,
                    }}
                  >
                    A página vai mudar automaticamente assim que o Pix for
                    identificado.
                  </p>
                </div>
              </div>
            </section>
          )}
        </section>

        <aside className="payment-summary">
          <div className="payment-summary-heading">
            <span>RESUMO</span>
            <h2>Seu pedido</h2>
          </div>

          <div className="payment-summary-products">
            {cartItems.map((item) => (
              <div className="payment-summary-product" key={item.id}>
                <div className="payment-summary-image">
                  <img src={item.image} alt={item.name} />
                  <span>{item.quantity}</span>
                </div>

                <div>
                  <strong>{item.name}</strong>
                  <p>{formatPrice(getItemPrice(item))}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="payment-values">
            <div>
              <span>Produtos</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>

            {appliedCoupon && (
              <div style={{ color: "#166534" }}>
                <span>Desconto ({appliedCoupon.code})</span>
                <strong>- {formatPrice(finalDiscount)}</strong>
              </div>
            )}

            <div>
              <span>
                {customerData?.deliveryMethod === "pickup"
                  ? "Retirada no ateliê"
                  : "Entrega"}
              </span>

              <strong>
                {deliveryFee === 0 ? "Grátis" : formatPrice(deliveryFee)}
              </strong>
            </div>
          </div>

          <div className="payment-total">
            <span>Total</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          <div className="payment-summary-receiving">
            <span>RECEBIMENTO</span>
            <strong>
              {customerData?.deliveryMethod === "pickup"
                ? "Retirada no ateliê"
                : "Entrega"}
            </strong>
          </div>

          {!pixData && (
            <button
              type="button"
              className="payment-summary-back"
              onClick={goBack}
            >
              ← Voltar à revisão
            </button>
          )}
        </aside>
      </div>
    </main>
  );
}