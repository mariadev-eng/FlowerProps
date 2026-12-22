"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type OrderItem = {
  id: number;
  product_name: string;
  product_price: number;
  quantity: number;
  subtotal: number;
  selected_flowers?: Array<{ name: string; image: string }> | null;
  selected_color?: string | null;
  custom_message?: string | null;
};

type Order = {
  id: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_method: string;
  delivery_day: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  cep: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  neighborhood: string | null;
  city: string | null;
  observation: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_method: string;
  created_at: string;
  payment_status: string;
  order_items: OrderItem[];
  isNatal?: boolean;
  tamanho?: string;
};

export default function ImprimirPedidoPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = Number(params?.id);

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [printerType, setPrinterType] = useState<"a4" | "thermal">("a4");

  useEffect(() => {
    async function loadOrder() {
      if (!orderId) return;

      const tipo = searchParams.get("tipo");
      const isNatal = tipo === "natal";

      if (isNatal) {
        // Buscar da tabela christmas_quotes
        const { data, error } = await supabase
          .from("christmas_quotes")
          .select("*")
          .eq("id", orderId)
          .single();

        if (error || !data) {
          console.error("Erro ao carregar pedido de Natal:", error);
          setIsLoading(false);
          return;
        }

        // Adaptar o formato do pedido de Natal para o formato Order
        setOrder({
          id: data.id,
          customer_name: data.nome,
          customer_phone: "Via Site",
          customer_email: "",
          delivery_method: "pickup",
          delivery_day: null,
          scheduled_date: data.data_evento,
          scheduled_time: null,
          cep: null,
          street: null,
          number: null,
          complement: null,
          neighborhood: null,
          city: null,
          observation: data.detalhes,
          subtotal: data.valor || 0,
          delivery_fee: 0,
          total: data.valor || 0,
          payment_method: data.payment_method || "pix",
          created_at: data.created_at,
          payment_status: data.payment_status || "pending",
          isNatal: true,
          tamanho: data.tamanho,
          order_items: [
            {
              id: 1,
              product_name: `Arranjo de Natal — ${data.tamanho}`,
              product_price: data.valor || 0,
              quantity: 1,
              subtotal: data.valor || 0,
              selected_flowers: null,
              selected_color: null,
              custom_message: data.detalhes || null,
            },
          ],
        });
        setIsLoading(false);
        return;
      }

      // Pedido normal: buscar da tabela orders
      const { data, error } = await supabase
        .from("orders")
        .select(`*, order_items:order_items(*)`)
        .eq("id", orderId)
        .single();

      if (error || !data) {
        console.error("Erro ao carregar pedido:", error);
        setIsLoading(false);
        return;
      }

      setOrder(data);
      setIsLoading(false);
    }

    loadOrder();
  }, [orderId, searchParams]);

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatDate(value: string) {
    const date = new Date(value);
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatScheduledDate(dateStr: string | null) {
    if (!dateStr) return "";
    const date = new Date(dateStr + "T12:00:00");

    const dayName = date.toLocaleDateString("pt-BR", { weekday: "long" });
    const formattedDayName = dayName.charAt(0).toUpperCase() + dayName.slice(1);
    const formattedDate = date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

    return `${formattedDayName}, ${formattedDate}`;
  }

  if (isLoading) {
    return <div style={{ padding: 40 }}>Carregando...</div>;
  }

  if (!order) {
    return <div style={{ padding: 40 }}>Pedido não encontrado.</div>;
  }

  const isThermal = printerType === "thermal";

  return (
    <>
      {/* BARRA DE CONTROLE (não sai na impressão) */}
      <div className="no-print" style={controlBarStyle}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => setPrinterType("a4")}
            style={{
              ...printerBtnStyle,
              background: printerType === "a4" ? "#2f2a26" : "#fff",
              color: printerType === "a4" ? "#fff" : "#2f2a26",
            }}
          >
            📄 A4
          </button>
          <button
            type="button"
            onClick={() => setPrinterType("thermal")}
            style={{
              ...printerBtnStyle,
              background: printerType === "thermal" ? "#2f2a26" : "#fff",
              color: printerType === "thermal" ? "#fff" : "#2f2a26",
            }}
          >
            🧾 Térmica 80mm
          </button>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          style={{
            padding: "10px 20px",
            background: "#166534",
            color: "#fff",
            border: 0,
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          🖨️ Imprimir
        </button>
      </div>

      {/* CUPOM */}
      <div
        className="print-area"
        style={{
          padding: isThermal ? 12 : 40,
          maxWidth: isThermal ? 320 : 700,
          margin: "0 auto",
          fontFamily: isThermal ? "monospace" : "system-ui",
          fontSize: isThermal ? 11 : 13,
          color: "#000",
          background: "#fff",
          paddingTop: isThermal ? 60 : 80,
        }}
      >
        {/* Header */}
        <div
          style={{
            textAlign: "center",
            borderBottom: "1px dashed #000",
            paddingBottom: 8,
            marginBottom: 12,
          }}
        >
          <div
            style={{
              fontSize: isThermal ? 14 : 18,
              fontWeight: 700,
              letterSpacing: "0.05em",
            }}
          >
            FLOWER PROPS
          </div>
          <div style={{ fontSize: isThermal ? 10 : 11, marginTop: 2 }}>
            Emitido em: {formatDate(order.created_at)}
          </div>
          <div
            style={{
              fontSize: isThermal ? 12 : 14,
              fontWeight: 700,
              marginTop: 4,
            }}
          >
            {order.isNatal ? `ARRANJO DE NATAL #${order.id}` : `PEDIDO #${order.id}`}
          </div>
        </div>

        {/* Cliente */}
        <div style={{ marginBottom: 10 }}>
          <div>
            <strong>Cliente:</strong> {order.customer_name}
          </div>
          <div>
            <strong>Telefone:</strong> {order.customer_phone}
          </div>
          {order.customer_email && (
            <div>
              <strong>E-mail:</strong> {order.customer_email}
            </div>
          )}
        </div>

        {/* Entrega */}
        <div
          style={{
            paddingTop: 8,
            borderTop: "1px dashed #000",
            marginTop: 8,
          }}
        >
          {order.isNatal ? (
            <div style={{ fontWeight: 700, marginBottom: 4 }}>
              🏪 RETIRADA NO ATELIÊ
            </div>
          ) : order.delivery_method === "delivery" ? (
            <>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>
                🚚 ENTREGA
                {order.delivery_day &&
                  ` — ${
                    order.delivery_day === "saturday" ? "Sábado" : "Domingo"
                  }`}
              </div>
              <div>
                {order.street}, {order.number}
                {order.complement && ` — ${order.complement}`}
              </div>
              <div>{order.neighborhood}</div>
              <div>{order.city}</div>
              {order.cep && <div>CEP {order.cep}</div>}
            </>
          ) : (
            <div style={{ fontWeight: 700, marginBottom: 4 }}>
              🏪 RETIRADA NO ATELIÊ
            </div>
          )}

          {(order.scheduled_date || order.scheduled_time) && (
            <div
              style={{
                marginTop: 10,
                padding: 8,
                background: "#f0f0f0",
                border: "1px solid #000",
                borderRadius: 4,
                fontWeight: 700,
                fontSize: isThermal ? 11 : 13,
              }}
            >
              📅 <strong>{order.isNatal ? "DATA DE RETIRADA:" : "DATA DE ENTREGA:"}</strong>{" "}
              {order.scheduled_date
                ? formatScheduledDate(order.scheduled_date)
                : "Não agendada"}
              {order.scheduled_time && ` às ${order.scheduled_time}`}
            </div>
          )}
        </div>

        {/* Itens */}
        <div
          style={{
            paddingTop: 8,
            borderTop: "1px dashed #000",
            marginTop: 8,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 6 }}>ITENS:</div>
          {order.order_items.map((item) => (
            <div key={item.id} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>
                  {item.quantity}x {item.product_name}
                </span>
                <span>{formatPrice(item.subtotal)}</span>
              </div>

              {item.selected_color && (
                <div
                  style={{
                    fontSize: isThermal ? 10 : 11,
                    paddingLeft: 12,
                    marginTop: 2,
                  }}
                >
                  🎨 Cor: {item.selected_color}
                </div>
              )}

              {item.selected_flowers && item.selected_flowers.length > 0 && (
                <div
                  style={{
                    fontSize: isThermal ? 10 : 11,
                    paddingLeft: 12,
                    marginTop: 2,
                  }}
                >
                  🌸{" "}
                  {item.selected_flowers.map((f: any) => f.name).join(", ")}
                </div>
              )}

              {item.custom_message && (
                <div
                  style={{
                    fontSize: isThermal ? 10 : 11,
                    paddingLeft: 12,
                    marginTop: 4,
                    fontStyle: "italic",
                    borderLeft: "2px solid #000",
                    paddingTop: 2,
                    paddingBottom: 2,
                    whiteSpace: "pre-line",
                  }}
                >
                  💌 &ldquo;{item.custom_message}&rdquo;
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Total */}
        <div
          style={{
            paddingTop: 8,
            borderTop: "1px dashed #000",
            marginTop: 8,
          }}
        >
          {order.delivery_fee > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Subtotal</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
          )}
          {order.delivery_fee > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Entrega</span>
              <span>{formatPrice(order.delivery_fee)}</span>
            </div>
          )}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: isThermal ? 13 : 16,
              fontWeight: 700,
              marginTop: 4,
            }}
          >
            <span>TOTAL</span>
            <span>{formatPrice(order.total)}</span>
          </div>
          <div
            style={{
              textAlign: "center",
              marginTop: 6,
              fontSize: isThermal ? 10 : 11,
            }}
          >
            {order.payment_status === "paid"
              ? `Pago via ${order.payment_method}`
              : `⚠️ AGUARDANDO PAGAMENTO (${order.payment_method})`}
          </div>
        </div>

        {/* Observações */}
        {order.observation && (
          <div
            style={{
              paddingTop: 8,
              borderTop: "1px dashed #000",
              marginTop: 8,
              fontSize: isThermal ? 10 : 11,
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: 2 }}>OBS:</div>
            <div style={{ whiteSpace: "pre-line" }}>{order.observation}</div>
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            textAlign: "center",
            marginTop: 16,
            fontSize: isThermal ? 9 : 10,
            paddingTop: 8,
            borderTop: "1px dashed #000",
          }}
        >
          www.flowerprops.com.br
        </div>
      </div>

      {/* ESTILOS DE IMPRESSÃO */}
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            margin: 0;
            padding: 0;
          }
          @page {
            size: ${isThermal ? "80mm auto" : "A4"};
            margin: ${isThermal ? "5mm" : "15mm"};
          }
        }
      `}</style>
    </>
  );
}

const controlBarStyle: React.CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  padding: "12px 20px",
  background: "#fff",
  borderBottom: "1px solid #e0e0dc",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  zIndex: 10,
};

const printerBtnStyle: React.CSSProperties = {
  padding: "8px 16px",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};