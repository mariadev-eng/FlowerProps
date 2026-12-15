"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type PedidoNatal = {
  id: number;
  nome: string;
  data_evento: string;
  tipo_arranjo: string;
  tamanho: string;
  detalhes: string;
  valor: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
};

export default function OrcamentoNatalPage() {
  const params = useParams();
  const id = Number(params?.id);
  const [pedido, setPedido] = useState<PedidoNatal | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!id) {
        setIsLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("christmas_quotes")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        console.error("Erro ao carregar pedido de Natal:", error);
        setIsLoading(false);
        return;
      }

      setPedido(data);
      setIsLoading(false);
    }

    load();
  }, [id]);

  function formatPrice(value: number) {
    return Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatDateWithWeekday(value: string) {
    if (!value) return "A combinar";
    const date = new Date(value + "T12:00:00");
    const weekday = date.toLocaleDateString("pt-BR", { weekday: "long" });
    const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
    const day = date.toLocaleDateString("pt-BR", { day: "2-digit" });
    const month = date.toLocaleDateString("pt-BR", { month: "2-digit" });
    const year = date.toLocaleDateString("pt-BR", { year: "numeric" });
    return `${capitalizedWeekday}, ${day}/${month}/${year}`;
  }

  function formatEmittedDate(value: string) {
    if (!value) return "";
    return new Date(value).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  if (isLoading) {
    return (
      <main style={loadingWrapStyle}>
        <div style={{ color: "#7a7a72" }}>Carregando orçamento...</div>
      </main>
    );
  }

  if (!pedido) {
    return (
      <main style={loadingWrapStyle}>
        <div style={notFoundCardStyle}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎄</div>
          <h1 style={{ margin: "0 0 12px", fontSize: 20, fontWeight: 600, color: "#3f493b" }}>
            Orçamento não encontrado
          </h1>
          <p style={{ margin: 0, color: "#7a7a72", fontSize: 14 }}>
            O link pode estar errado ou o pedido foi removido.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main style={pageWrapStyle}>
      <div style={cardStyle}>
        {/* BANNER BORDÔ NATALINO */}
        <div style={christmasBannerStyle}>
          <span style={christmasEyebrowStyle}>ESPÍRITO DE NATAL</span>
          <div style={christmasTitleStyle}>Arranjo de Natal</div>
          <div style={christmasSubtitleStyle}>Orçamento Nº {pedido.id}</div>
        </div>

        {/* CLIENTE */}
        <div style={sectionStyle}>
          <div style={sectionTitleStyle}>Cliente</div>
          <div style={clientNameStyle}>{pedido.nome}</div>
          <div style={clientSubStyle}>Encomenda de Arranjo de Natal</div>
        </div>

        <div style={dashedDividerStyle} />

        {/* RETIRADA */}
        <div style={sectionStyle}>
          <div style={sectionTitleStyle}>Retirada</div>
          <div style={addressLineStyle}>🏪 Retirada no ateliê FLOWER</div>
          <div style={addressLineStyle}>{formatDateWithWeekday(pedido.data_evento)}</div>
        </div>

        <div style={dashedDividerStyle} />

        {/* ITENS + OBSERVAÇÃO LOGO ABAIXO */}
        <div style={sectionStyle}>
          <div style={sectionTitleStyle}>Itens</div>

          <div style={itemRowStyle}>
            <div style={itemNameStyle}>
              <span style={itemQtyStyle}>1×</span>
              Arranjo de Natal — {pedido.tamanho}
            </div>
            <div style={itemPriceStyle}>{formatPrice(pedido.valor)}</div>
          </div>

          {pedido.detalhes && (
            <div style={observationInlineStyle}>
              <span style={observationLabelStyle}>Detalhes:</span>{" "}
              {pedido.detalhes}
            </div>
          )}
        </div>

        <div style={dashedDividerStyle} />

        {/* TOTAL */}
        <div style={sectionStyle}>
          <div style={totalRowStyle}>
            <span style={totalLabelStyle}>Total</span>
            <span style={totalValueStyle}>{formatPrice(pedido.valor)}</span>
          </div>

          <div style={paymentMethodStyle}>Pagamento via cartão de crédito</div>
        </div>

        {/* FOOTER */}
        <div style={footerStyle}>
          <div style={footerBrandStyle}>FLOWER PROPS</div>
          <div style={footerTextStyle}>
            Este orçamento é válido por 7 dias a partir da data de emissão.
          </div>
          <div style={footerTextStyle}>
            www.flowerprops.com.br · @_flowerprops_
          </div>
          <div style={footerDateStyle}>
            Emitido em {formatEmittedDate(pedido.created_at)}
          </div>
        </div>
      </div>
    </main>
  );
}

// ==========================================
// ESTILOS
// ==========================================

const pageWrapStyle: React.CSSProperties = {
  minHeight: "100vh",
  padding: "32px 20px 80px",
  background: "#f5f0ea",
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
};

const loadingWrapStyle: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "#f5f0ea",
  padding: 20,
};

const notFoundCardStyle: React.CSSProperties = {
  maxWidth: 480,
  padding: 40,
  textAlign: "center",
  background: "#fff",
  borderRadius: 12,
  boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
};

const cardStyle: React.CSSProperties = {
  maxWidth: 720,
  margin: "0 auto",
  background: "#fff",
  borderRadius: 12,
  boxShadow: "0 4px 24px rgba(0, 0, 0, 0.06)",
  overflow: "hidden",
};

const christmasBannerStyle: React.CSSProperties = {
  padding: "40px 48px 32px",
  textAlign: "center",
  background: "#4A0E17",
};

const christmasEyebrowStyle: React.CSSProperties = {
  fontSize: 11,
  letterSpacing: "0.3em",
  color: "#e8c49c",
  fontWeight: 700,
  textTransform: "uppercase",
};

const christmasTitleStyle: React.CSSProperties = {
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: 32,
  fontWeight: 700,
  letterSpacing: "0.02em",
  color: "#fff",
  marginTop: 10,
};

const christmasSubtitleStyle: React.CSSProperties = {
  fontFamily: "Georgia, serif",
  fontSize: 16,
  color: "#d4c4b7",
  marginTop: 8,
};

const sectionStyle: React.CSSProperties = {
  padding: "24px 48px",
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 10,
  letterSpacing: "0.2em",
  color: "#7a7a72",
  fontWeight: 700,
  textTransform: "uppercase",
  marginBottom: 12,
};

const clientNameStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: 600,
  color: "#2f2a26",
  marginBottom: 4,
};

const clientSubStyle: React.CSSProperties = {
  fontSize: 13,
  color: "#7a7a72",
};

const dashedDividerStyle: React.CSSProperties = {
  borderTop: "1px dashed #d1d5db",
  margin: "0 48px",
};

const addressLineStyle: React.CSSProperties = {
  fontSize: 14,
  color: "#2f2a26",
  lineHeight: 1.7,
};

const itemRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "10px 0",
  gap: 16,
};

const itemNameStyle: React.CSSProperties = {
  fontSize: 14,
  color: "#2f2a26",
  display: "flex",
  alignItems: "center",
  gap: 8,
};

const itemQtyStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: "#166534",
  background: "#f0f7f0",
  padding: "2px 8px",
  borderRadius: 4,
};

const itemPriceStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: "#2f2a26",
  whiteSpace: "nowrap",
};

const observationInlineStyle: React.CSSProperties = {
  fontSize: 13,
  color: "#7a7a72",
  lineHeight: 1.6,
  marginTop: 6,
  paddingLeft: 32,
  whiteSpace: "pre-wrap",
};

const observationLabelStyle: React.CSSProperties = {
  color: "#2f2a26",
  fontWeight: 600,
};

const totalRowStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "baseline",
  paddingTop: 14,
  marginTop: 6,
  borderTop: "1px solid #e0e0dc",
};

const totalLabelStyle: React.CSSProperties = {
  fontSize: 12,
  letterSpacing: "0.2em",
  color: "#7a7a72",
  fontWeight: 700,
  textTransform: "uppercase",
};

const totalValueStyle: React.CSSProperties = {
  fontFamily: "Georgia, serif",
  fontSize: 28,
  fontWeight: 700,
  color: "#166534",
};

const paymentMethodStyle: React.CSSProperties = {
  fontSize: 12,
  color: "#7a7a72",
  textAlign: "right",
  marginTop: 8,
};

const footerStyle: React.CSSProperties = {
  padding: "32px 48px 40px",
  textAlign: "center",
  background: "#faf6f1",
};

const footerBrandStyle: React.CSSProperties = {
  fontFamily: "Georgia, serif",
  fontSize: 14,
  fontWeight: 700,
  letterSpacing: "0.2em",
  color: "#3f493b",
  marginBottom: 12,
};

const footerTextStyle: React.CSSProperties = {
  fontSize: 11,
  color: "#7a7a72",
  lineHeight: 1.6,
};

const footerDateStyle: React.CSSProperties = {
  fontSize: 10,
  color: "#9ca3af",
  marginTop: 12,
  letterSpacing: "0.05em",
};