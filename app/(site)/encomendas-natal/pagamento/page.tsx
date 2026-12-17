"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { initMercadoPago, CardPayment } from "@mercadopago/sdk-react";

initMercadoPago(process.env.NEXT_PUBLIC_MERCADO_PAGO_PUBLIC_KEY!, {
  locale: "pt-BR",
});

type DadosPedido = {
  nome: string;
  dataEvento: string;
  horarioRetirada?: string;
  tamanho: string;
  detalhes: string;
  valor: number;
};

export default function PagamentoArranjoPage() {
  const router = useRouter();
  const [pedido, setPedido] = useState<DadosPedido | null>(null);
  const [isGeneratingPix, setIsGeneratingPix] = useState(false);
  const [showCardBrick, setShowCardBrick] = useState(false);
  const [isProcessingCard, setIsProcessingCard] = useState(false);
  const [pixData, setPixData] = useState<{
    qrCode: string;
    qrCodeBase64: string;
    paymentId: number;
    orderId: number;
  } | null>(null);
  const [error, setError] = useState("");
  const [cardStatus, setCardStatus] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("flower-natal-pedido");
    if (saved) {
      try {
        setPedido(JSON.parse(saved));
      } catch {
        localStorage.removeItem("flower-natal-pedido");
      }
    }
  }, []);

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatDate(dateStr: string) {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T12:00:00");
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  async function handlePixPayment() {
    if (!pedido) return;
    setIsGeneratingPix(true);
    setError("");

    try {
      const orderId = localStorage.getItem("flower-natal-order-id");

      const response = await fetch("/api/mercado-pago/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payment_method_id: "pix",
          transaction_amount: pedido.valor,
          payer: {
            email: "cliente@email.com",
            first_name: pedido.nome.split(" ")[0],
            last_name: pedido.nome.split(" ").slice(1).join(" ") || "Natal",
          },
          description: `Arranjo de Natal - ${pedido.tamanho}`,
          external_reference: orderId || `NATAL-${Date.now()}`,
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
        orderId: result.id,
      });
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Erro ao gerar Pix. Tente novamente.");
    } finally {
      setIsGeneratingPix(false);
    }
  }

  function copyPixCode() {
    if (!pixData) return;
    navigator.clipboard.writeText(pixData.qrCode);
    alert("Código Pix copiado! Cole no seu app do banco.");
  }

  if (!pedido) {
    return (
      <main style={{ background: "#f7f4ef", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div style={{ textAlign: "center", maxWidth: 420 }}>
          <h1 style={{ fontFamily: "var(--serif)", color: "#4A0E17", fontSize: 32, marginBottom: 12 }}>
            Nenhum pedido encontrado
          </h1>
          <p style={{ color: "#7a7a72", marginBottom: 24 }}>
            Volte e refaça a sua encomenda de Natal.
          </p>
          <Link
            href="/encomendas-natal"
            style={{
              display: "inline-block",
              padding: "14px 28px",
              background: "#4A0E17",
              color: "#fff",
              textDecoration: "none",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              borderRadius: 4,
            }}
          >
            Voltar para a encomenda
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main style={{ background: "#f7f4ef", minHeight: "100vh", paddingBottom: 80 }}>

      {/* CABEÇALHO BORDÔ */}
      <section style={{ background: "#4A0E17", padding: "80px 20px 60px", textAlign: "center" }}>
        <span style={{ color: "#b88a44", fontSize: 12, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          Finalizar Encomenda
        </span>
        <h1 style={{ fontFamily: "var(--serif)", color: "#fff", fontSize: "clamp(36px, 5vw, 56px)", margin: "12px 0 8px" }}>
          Pagamento do <em style={{ color: "#d4c4b7" }}>Arranjo</em>
        </h1>
        <p style={{ color: "rgba(255,255,255,0.8)", fontSize: 15, maxWidth: 560, margin: "0 auto" }}>
          Finalize o seu pedido para garantir a sua data de retirada na loja.
        </p>
      </section>

      <div
        style={{
          maxWidth: 1080,
          margin: "-40px auto 0",
          padding: "0 20px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 24,
          position: "relative",
          zIndex: 2,
        }}
      >
        {/* RESUMO DO PEDIDO */}
        <div
          style={{
            background: "#fff",
            borderRadius: 12,
            padding: 32,
            boxShadow: "0 20px 40px rgba(0,0,0,0.06)",
            border: "1px solid #ece6dc",
          }}
        >
          <span style={{ color: "#b88a44", fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" }}>
            Seu pedido
          </span>
          <h2 style={{ fontFamily: "var(--serif)", color: "#4A0E17", fontSize: 28, margin: "8px 0 24px" }}>
            Resumo
          </h2>

          <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 14 }}>
            <div>
              <span style={{ fontSize: 11, color: "#8a8a82", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>Cliente</span>
              <p style={{ margin: "2px 0 0", color: "#2f2a26", fontWeight: 600 }}>{pedido.nome}</p>
            </div>

            <div>
              <span style={{ fontSize: 11, color: "#8a8a82", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>Data de retirada</span>
              <p style={{ margin: "2px 0 0", color: "#2f2a26", fontWeight: 600 }}>
                {formatDate(pedido.dataEvento)}
                {pedido.horarioRetirada ? ` às ${pedido.horarioRetirada}` : ""}
              </p>
            </div>

            <div>
              <span style={{ fontSize: 11, color: "#8a8a82", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>Tamanho</span>
              <p style={{ margin: "2px 0 0", color: "#2f2a26", fontWeight: 600 }}>{pedido.tamanho}</p>
            </div>

            <div>
              <span style={{ fontSize: 11, color: "#8a8a82", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>Detalhes do arranjo</span>
              <p style={{ margin: "4px 0 0", color: "#2f2a26", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {pedido.detalhes || "Sem detalhes informados."}
              </p>
            </div>
          </div>

          <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid #ece6dc" }}>
            <span style={{ fontSize: 11, color: "#8a8a82", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
              Valor do arranjo
            </span>
            <p style={{ margin: "6px 0 0", fontFamily: "var(--serif)", fontSize: 34, color: "#b88a44", fontWeight: 700 }}>
              {formatPrice(pedido.valor)}
            </p>
          </div>

          <div style={{ marginTop: 18, padding: "12px 14px", background: "#fdf3f3", border: "1px solid #f5c2c7", borderRadius: 8, fontSize: 12, color: "#7a1e1e", textAlign: "center" }}>
            📍 Retirada exclusiva na loja.
          </div>
        </div>

        {/* PAGAMENTO */}
        <div
          style={{
            background: "#fff",
            borderRadius: 12,
            padding: 32,
            boxShadow: "0 20px 40px rgba(0,0,0,0.06)",
            border: "1px solid #ece6dc",
          }}
        >
          <span style={{ color: "#b88a44", fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" }}>
            Escolha a forma de pagamento
          </span>
          <h2 style={{ fontFamily: "var(--serif)", color: "#4A0E17", fontSize: 28, margin: "8px 0 24px" }}>
            Como deseja pagar?
          </h2>

          {error && (
            <div style={{ padding: "12px 14px", background: "#fee2e2", border: "1px solid #fecaca", color: "#991b1b", borderRadius: 8, fontSize: 13, marginBottom: 18 }}>
              {error}
            </div>
          )}

          {!pixData && !showCardBrick && (
            <>
              {/* PIX */}
              <button
                type="button"
                onClick={handlePixPayment}
                disabled={isGeneratingPix}
                style={{
                  width: "100%",
                  padding: "18px",
                  background: "#1e3a29",
                  color: "#fff",
                  border: 0,
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: "0.05em",
                  cursor: isGeneratingPix ? "wait" : "pointer",
                  marginBottom: 8,
                }}
              >
                {isGeneratingPix ? "Gerando Pix..." : "Pagar com Pix"}
              </button>

              <p style={{ fontSize: 12, color: "#8a8a82", textAlign: "center", lineHeight: 1.6, marginBottom: 18 }}>
                O Pix é aprovado na hora. Você pode pagar escaneando o QR Code ou copiando o código.
              </p>

              {/* CARTÃO DE CRÉDITO - ABRE O BRICK */}
              <button
                type="button"
                onClick={() => setShowCardBrick(true)}
                style={{
                  width: "100%",
                  padding: "18px",
                  background: "#1e40af",
                  color: "#fff",
                  border: 0,
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  letterSpacing: "0.05em",
                  cursor: "pointer",
                  marginBottom: 8,
                }}
              >
                Cartão de Crédito
              </button>

              <p style={{ fontSize: 12, color: "#8a8a82", textAlign: "center", lineHeight: 1.6, marginBottom: 18 }}>
                Pagamento seguro com cartão de crédito. Os dados são protegidos pelo Mercado Pago.
              </p>
            </>
          )}

          {/* BRICK DO CARTÃO DE CRÉDITO */}
          {showCardBrick && !pixData && (
            <div>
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
  initialization={{
    amount: pedido.valor,
  }}
  customization={{
    paymentMethods: {
      types: {
        excluded: ["debit_card"], // 👈 aceita só crédito
      },
    },
  }}
  onSubmit={async (formData) => { // 👈 sem desestruturar
    setIsProcessingCard(true);
    setError("");

    try {
      const orderId = localStorage.getItem("flower-natal-order-id");

      const response = await fetch("/api/mercado-pago/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: formData.token,
          payment_method_id: formData.payment_method_id,
          installments: formData.installments,
          transaction_amount: pedido.valor,
          payer: {
            email: formData.payer?.email || "cliente@email.com",
            first_name: pedido.nome.split(" ")[0],
            last_name: pedido.nome.split(" ").slice(1).join(" ") || "Natal",
          },
          description: `Arranjo de Natal - ${pedido.tamanho}`,
          external_reference: orderId || `NATAL-${Date.now()}`,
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

      if (orderId) {
        localStorage.setItem("flower-natal-order-id", orderId);
      }

      window.location.href = orderId
        ? `/acompanhar/${orderId}`
        : "/acompanhar";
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
                <p style={{ textAlign: "center", fontSize: 13, color: "#7a7a72", marginTop: 16 }}>
                  Processando pagamento...
                </p>
              )}
            </div>
          )}

          {/* QR CODE PIX */}
          {pixData && (
            <div style={{ textAlign: "center" }}>
              <p style={{ fontSize: 13, color: "#1e3a29", fontWeight: 600, marginBottom: 16 }}>
                Escaneie o QR Code abaixo para pagar
              </p>

              <img
                src={`data:image/png;base64,${pixData.qrCodeBase64}`}
                alt="QR Code Pix"
                style={{ maxWidth: 240, margin: "0 auto 16px", display: "block" }}
              />

              <button
                type="button"
                onClick={copyPixCode}
                style={{
                  padding: "12px 24px",
                  background: "#b88a44",
                  color: "#fff",
                  border: 0,
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  marginBottom: 20,
                }}
              >
                Copiar código Pix
              </button>

              <div style={{ padding: 16, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, fontSize: 13, color: "#166534" }}>
                Aguardando confirmação do pagamento...
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: 30 }}>
        <Link href="/encomendas-natal" style={{ color: "#7a7a72", fontSize: 13, textDecoration: "underline" }}>
          ← Voltar e editar a encomenda
        </Link>
      </div>

    </main>
  );
}