"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

// ==========================================
// TIPOS
// ==========================================

type OrderItem = {
  id: number;
  order_id: number;
  product_name: string;
  product_price: number;
  quantity: number;
  subtotal: number;
  item_type: string;
  description?: string | null;
  selected_flowers?: Array<{
    name: string;
    image: string;
    extra_price: number;
  }> | null;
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
  payment_status: string;
  order_status: string;
  created_at: string;
  order_items?: OrderItem[];
  discount_percent?: number | null;
  discount_amount?: number | null;
  isNatal?: boolean;
  tamanho?: string;
  tipo_arranjo?: string;
  data_evento?: string
};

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
  category_id: number;
  image: string | null;
  available: boolean;
  requires_flower_selection: boolean;
  max_flowers: number | null;
  colors: ProductColor[] | null;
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
  display_order: number;
};

type Flower = {
  name: string;
  image: string;
  extra_price?: number;
};

type CartLine = {
  id: string;
  kind: "product" | "subscription";
  product: Product | Subscription;
  quantity: number;
  delivery_day?: "saturday" | "sunday";
  selectedFlowers: Flower[];
  selectedColor: ProductColor | null;
};

const CATEGORIES = [
  { id: 1, name: "Buquês" },
  { id: 3, name: "Presentes" },
  { id: 4, name: "Acessórios" },
];

const HOURS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
];

const PAYMENT_METHODS = [
  { value: "dinheiro", label: "💵 Dinheiro" },
  { value: "pix", label: "⚡ Pix" },
  { value: "card", label: "💳 Cartão (maquininha)" },
  { value: "checkout_pro", label: "🔗 Link MP" },
];

// ==========================================
// CÁLCULO DA PRIMEIRA ENTREGA
// ==========================================

function calculateFirstDelivery(
  deliveryDay: "saturday" | "sunday",
  fromDate: Date = new Date()
): Date {
  const targetDay = deliveryDay === "saturday" ? 6 : 0;

  const result = new Date(fromDate);
  result.setHours(12, 0, 0, 0);

  while (result.getDay() !== targetDay) {
    result.setDate(result.getDate() + 1);
  }

  const diffDays = Math.floor(
    (result.getTime() - fromDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays <= 7) {
    result.setDate(result.getDate() + 7);
  }

  return result;
}

function formatDeliveryDate(date: Date): string {
  const dayName = date
    .toLocaleDateString("pt-BR", { weekday: "long" })
    .replace(/^\w/, (c) => c.toUpperCase());
  const day = date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return `${dayName}, ${day}`;
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

export default function CaixaPage() {
  const [activeTab, setActiveTab] = useState<"fila" | "novo">("fila");

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h1
          style={{
            margin: "0 0 16px",
            fontSize: 22,
            fontWeight: 600,
            color: "#2f2a26",
          }}
        >
          Caixa
        </h1>

        <div
          style={{
            display: "flex",
            gap: 4,
            borderBottom: "1px solid #e0e0dc",
          }}
        >
          <SubTab
            active={activeTab === "fila"}
            onClick={() => setActiveTab("fila")}
          >
            📋 Fila de Pedidos
          </SubTab>
          <SubTab
            active={activeTab === "novo"}
            onClick={() => setActiveTab("novo")}
          >
            ➕ Novo Pedido
          </SubTab>
        </div>
      </div>

      {activeTab === "fila" && <FilaPedidos />}
      {activeTab === "novo" && <NovoPedido onCreated={() => setActiveTab("fila")} />}
    </div>
  );
}

// ==========================================
// SUB-ABA
// ==========================================

function SubTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "10px 16px",
        background: "transparent",
        border: 0,
        borderBottom: active ? "2px solid #2f2a26" : "2px solid transparent",
        color: active ? "#2f2a26" : "#7a7a72",
        fontSize: 13,
        fontWeight: active ? 600 : 500,
        cursor: "pointer",
        marginBottom: -1,
      }}
    >
      {children}
    </button>
  );
}

// ==========================================
// FILA DE PEDIDOS
// ==========================================

function FilaPedidos() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deliveryFilter, setDeliveryFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("today");
  const [filterDate, setFilterDate] = useState("");
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  async function loadOrders() {
    setIsLoading(true);

    const now = new Date();
    
    // Define a data de corte: 1º de Novembro do ano atual
    const startOfNovember = `${now.getFullYear()}-11-01T00:00:00Z`;

    let dateCondition = "";
    if (dateFilter === "today") {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      dateCondition = start.toISOString();
    } else if (dateFilter === "week") {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      dateCondition = start.toISOString();
    }

    // 1. Pedidos Normais (Criados a partir de 1º de Novembro e que NÃO foram entregues/cancelados)
    let query = supabase
  .from("orders")
  .select(`*, order_items:order_items(*)`)
  .eq("order_status", "confirmed")   // 👈 só confirmados (não mostra pendentes)
  .eq("payment_status", "paid")      // 👈 só pagos
  .gte("created_at", startOfNovember)
  .order("created_at", { ascending: true });

    // Mantém o filtro de "Hoje" ou "Últimos 7 dias" se o usuário clicar no topo
    if (dateCondition) query = query.gte("created_at", dateCondition);
    const { data: normalOrders } = await query;

       // 2. Pedidos de Natal (Criados a partir de 1º de Novembro e JÁ PAGOS)
    let natalQuery = supabase
      .from("christmas_quotes")
      .select("*")
      .eq("payment_status", "paid")        
      .gte("created_at", startOfNovember)
      .order("created_at", { ascending: true });

    if (dateCondition) natalQuery = natalQuery.gte("created_at", dateCondition);
    const { data: natalData } = await natalQuery;

    // 3. Unifica os dois
    const formattedNatal: Order[] = (natalData || []).map((n: any) => ({
      id: n.id,
      customer_name: n.nome,
      customer_phone: "Via Site",
      customer_email: "",
      delivery_method: "delivery",
      delivery_day: null,
      scheduled_date: n.data_evento,
      scheduled_time: null,
      cep: null, street: null, number: null, complement: null, neighborhood: null, city: null,
      observation: n.detalhes,
      subtotal: n.valor || 0,
      delivery_fee: 0,
      total: n.valor || 0,
      payment_method: n.payment_method || "pix",
      payment_status: n.payment_status || "pending",
      order_status: n.order_status || "pending",
      created_at: n.created_at,
      isNatal: true,
      tamanho: n.tamanho,
      tipo_arranjo: n.tipo_arranjo,
      data_evento: n.data_evento,
    }));

    const allOrders = [...formattedNatal, ...(normalOrders || [])].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    setOrders(allOrders);
    setIsLoading(false);
  }
  
  useEffect(() => {
    loadOrders();
 }, [dateFilter, filterDate]);

  const filtered = orders.filter((o) => {
    if (deliveryFilter !== "all" && o.delivery_method !== deliveryFilter) {
      return false;
    }
    return true;
  });
  async function cancelOrder(id: number, isNatal: boolean) {
    if (!confirm("Cancelar esse pedido? Essa ação não pode ser desfeita.")) return;
    setActionLoading(id);

    try {
      if (isNatal) {
        // Para pedidos de Natal, deleta da tabela christmas_quotes
        const { error } = await supabase
          .from("christmas_quotes")
          .delete()
          .eq("id", id);

        if (error) {
          console.error("Erro ao deletar pedido de Natal:", error);
          alert("Erro ao cancelar: " + error.message);
          setActionLoading(null);
          return;
        }
      } else {
        // Para pedidos normais, atualiza order_status para cancelled
        const { error } = await supabase
          .from("orders")
          .update({
            order_status: "cancelled",
            cancelled_at: new Date().toISOString(),
          })
          .eq("id", id);

        if (error) {
          console.error("Erro ao cancelar pedido normal:", error);
          alert("Erro ao cancelar: " + error.message);
          setActionLoading(null);
          return;
        }
      }

      // Se deu tudo certo, remove da tela
      setOrders((current) => current.filter((o) => o.id !== id));
    } catch (err: any) {
      console.error("Erro inesperado ao cancelar:", err);
      alert("Erro inesperado: " + (err?.message || "desconhecido"));
    } finally {
      setActionLoading(null);
    }
  }

  async function markAsDelivered(id: number, isNatal: boolean) {
    if (!confirm("Marcar esse pedido como ENTREGUE?")) return;
    setActionLoading(id);

        if (isNatal) {
      const { error } = await supabase
        .from("christmas_quotes")
        .update({ order_status: "delivered" })
        .eq("id", id);
      if (error) alert("Erro: " + error.message);
    } else {
      // Para pedidos normais, atualiza o status para entregue
      const { error } = await supabase
        .from("orders")
        .update({
          order_status: "delivered",
          delivered_at: new Date().toISOString(),
        })
        .eq("id", id);
      if (error) alert("Erro: " + error.message);
    }

    setActionLoading(null);
    setOrders((current) => current.filter((o) => o.id !== id));
  }

  function handlePrint(orderId: number, isNatal: boolean = false) {
  window.open(`/admin/caixa/imprimir/${orderId}${isNatal ? "?tipo=natal" : ""}`, "_blank");
}

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function handleOrcamento(order: Order) {
    const baseUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://www.flowerprops.com.br";

    const linkOrcamento = `${baseUrl}/orcamento/${order.id}`;

    const rawPhone = (order.customer_phone || "").replace(/\D/g, "");
    let phone = rawPhone;
    if (phone.length === 10 || phone.length === 11) {
      phone = "55" + phone;
    } else if (phone.length < 12) {
      phone = "55" + phone;
    }

    const nomeFormatado = order.customer_name
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");

    const mensagem = `Olá ${nomeFormatado}!

Segue o orçamento do seu pedido #${order.id}:
${linkOrcamento}

Qualquer dúvida, estamos à disposição!`;

    const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(mensagem)}`;
    window.open(waUrl, "_blank");
  }

  function formatDate(value: string) {
    const date = new Date(value);
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatScheduled(dateStr: string | null, timeStr: string | null) {
    if (!dateStr && !timeStr) return null;

    let dayName = "";
    if (dateStr) {
      const d = new Date(dateStr + "T12:00:00");
      dayName = d.toLocaleDateString("pt-BR", { weekday: "long" });
      dayName = dayName.charAt(0).toUpperCase() + dayName.slice(1);
    }

    const parts = [];
    if (dayName) parts.push(dayName);
    if (dateStr)
      parts.push(
        new Date(dateStr + "T12:00:00").toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
        })
      );
    if (timeStr) parts.push(`às ${timeStr}`);

    return parts.join(" ");
  }

  return (
    <>
      <div
        style={{
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <p style={{ margin: 0, color: "#7a7a72", fontSize: 13 }}>
          {filtered.length}{" "}
          {filtered.length === 1
            ? "pedido aguardando"
            : "pedidos aguardando"}{" "}
          entrega
        </p>

        <div style={{ display: "flex", gap: 8 }}>
               <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#fff", padding: "4px 8px", borderRadius: 6, border: "1px solid #d1d5db" }}>
            <span style={{ fontSize: 12, color: "#7a7a72" }}>Dia da entrega:</span>
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              style={{ border: 0, outline: "none", fontSize: 13, color: "#2f2a26" }}
            />
            {filterDate && (
              <button
                onClick={() => setFilterDate("")}
                style={{ background: "transparent", border: 0, cursor: "pointer", color: "#991b1b", fontWeight: "bold" }}
                title="Limpar data"
              >
                ×
              </button>
            )}
          </div>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            style={selectStyle}
          >
            <option value="today">Hoje</option>
            <option value="week">Últimos 7 dias</option>
            <option value="all">Todos</option>
          </select>

          <select
            value={deliveryFilter}
            onChange={(e) => setDeliveryFilter(e.target.value)}
            style={selectStyle}
          >
            <option value="all">Todos os tipos</option>
            <option value="delivery">Entrega</option>
            <option value="pickup">Retirada</option>
          </select>

          <button
            type="button"
            onClick={loadOrders}
            disabled={isLoading}
            style={refreshBtnStyle}
          >
            {isLoading ? "..." : "↻"}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div style={emptyStyle}>Carregando pedidos...</div>
      ) : filtered.length === 0 ? (
        <div style={emptyStyle}>🎉 Nenhum pedido aguardando entrega.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.map((order) => (
            <div
              key={order.id}
              style={{
                background: "#fff",
                border: "1px solid #e0e0dc",
                borderRadius: 8,
                padding: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 16,
                  marginBottom: 12,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 4,
                      flexWrap: "wrap",
                    }}
                  >
                                        <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: order.isNatal ? "#166534" : "#7a7a72",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      {order.isNatal ? `🎄 Natal #${order.id}` : `Pedido #${order.id}`}
                      {order.isNatal && (
  <span style={{ marginLeft: 6, padding: "2px 8px", borderRadius: 4, fontSize: 10, fontWeight: 600, background: "#dcfce7", color: "#166534" }}>
    {order.order_status === "pending" ? "Pedido recebido"
      : order.order_status === "preparing" ? "Em preparação"
      : order.order_status === "production" ? "Em produção"
      : order.order_status === "ready" ? "Pronto para retirada"
      : order.order_status === "delivered" ? "Entregue"
      : "Pedido recebido"}
  </span>
)}
                    </span>
                    <span
                      style={{
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 600,
                        background:
                          order.delivery_method === "delivery"
                            ? "#dbeafe"
                            : "#fef3c7",
                        color:
                          order.delivery_method === "delivery"
                            ? "#1e40af"
                            : "#854d0e",
                      }}
                    >
                      {order.delivery_method === "delivery"
                        ? "🚚 Entrega"
                        : "🏪 Retirada"}
                    </span>
                    {(order.scheduled_date || order.scheduled_time) && (
                      <span
                        style={{
                          fontSize: 11,
                          color: "#166534",
                          fontWeight: 600,
                        }}
                      >
                        📅{" "}
                        {formatScheduled(
                          order.scheduled_date,
                          order.scheduled_time
                        )}
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      color: "#2f2a26",
                    }}
                  >
                    {order.customer_name}
                  </div>

                  <div
                    style={{
                      fontSize: 12,
                      color: "#7a7a72",
                      marginTop: 2,
                    }}
                  >
                    {order.customer_phone} · {formatDate(order.created_at)}
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: 18,
                      fontWeight: 700,
                      color: "#166534",
                    }}
                  >
                    {formatPrice(order.total)}
                  </div>
                  {order.discount_amount && order.discount_amount > 0 ? (
                    <div
                      style={{
                        fontSize: 10,
                        color: "#dc2626",
                        fontWeight: 600,
                        marginTop: 2,
                      }}
                    >
                      Desconto aplicado
                    </div>
                  ) : null}
                  <div
                    style={{
                      fontSize: 10,
                      color: "#7a7a72",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      marginTop: 2,
                    }}
                  >
                    {order.payment_method}
                  </div>
                </div>
              </div>
              {order.isNatal ? (
                <div
                  style={{
                    padding: "12px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: 6,
                    marginBottom: 12,
                    fontSize: 13,
                    color: "#166534",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <strong>🎄 Arranjo {order.tamanho || "Não informado"}</strong>
                    <span style={{ fontSize: 11, background: "#dcfce7", padding: "2px 6px", borderRadius: 4 }}>
                      {order.tipo_arranjo || "Natal"}
                    </span>
                  </div>
                  
                  <div style={{ fontSize: 12, marginBottom: 4 }}>
                    <strong>Data do Evento:</strong> {order.scheduled_date ? new Date(order.scheduled_date + "T12:00:00").toLocaleDateString("pt-BR") : "Não informada"}
                  </div>

                  <div style={{ fontStyle: "italic", marginTop: 8, borderLeft: "2px solid #bbf7d0", paddingLeft: 8 }}>
                    <span style={{ fontSize: 11, opacity: 0.8 }}>Detalhes: </span>
                    &ldquo;{order.observation || "Sem detalhes"}&rdquo;
                  </div>
                                    {/* SELETOR DE STATUS DE ACOMPANHAMENTO */}
                  <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid #bbf7d0" }}>
                    <label style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "#166534", display: "block", marginBottom: 6 }}>
                      Status de Acompanhamento
                    </label>
                    <select
                      value={order.order_status || "pending"}
                      onChange={async (e) => {
                        const newStatus = e.target.value;
                        setActionLoading(order.id);

                        const { error } = await supabase
                          .from("christmas_quotes")
                          .update({ order_status: newStatus })
                          .eq("id", order.id);

                        if (error) {
                          alert("Erro ao atualizar status: " + error.message);
                        } else {
                          setOrders((current) =>
                            current.map((o) =>
                              o.id === order.id && o.isNatal
                                ? { ...o, order_status: newStatus }
                                : o
                            )
                          );
                        }

                        setActionLoading(null);
                      }}
                      disabled={actionLoading === order.id}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #86efac",
                        borderRadius: 6,
                        fontSize: 13,
                        background: "#fff",
                        color: "#166534",
                        fontWeight: 600,
                        cursor: actionLoading === order.id ? "wait" : "pointer",
                      }}
                    >
                      <option value="pending">Pedido recebido</option>
                      <option value="preparing">Em preparação</option>
                      <option value="production">Em produção</option>
                      <option value="ready">Pronto para retirada</option>
                      <option value="delivered">Entregue</option>
                    </select>
                  </div>
                </div>
              ) : (
                (order.order_items && order.order_items.length > 0) && (
                  <div
                    style={{
                      padding: "8px 12px",
                      background: "#f9f9f7",
                      borderRadius: 6,
                      marginBottom: 12,
                      fontSize: 12,
                      color: "#2f2a26",
                    }}
                  >
                    {order.order_items?.map((item, i) => (
                      <div
                        key={item.id}
                        style={{
                          paddingTop: i > 0 ? 8 : 0,
                          marginTop: i > 0 ? 8 : 0,
                          borderTop: i > 0 ? "1px solid #e0e0dc" : "none",
                        }}
                      >
                        <strong>{item.quantity}x</strong> {item.product_name}
                        {item.item_type === "subscription" && (
                          <span
                            style={{
                              marginLeft: 6,
                              padding: "1px 6px",
                              borderRadius: 3,
                              fontSize: 10,
                              fontWeight: 600,
                              background: "#ede9fe",
                              color: "#6d28d9",
                            }}
                          >
                            🌸 Assinatura
                          </span>
                        )}
                        {item.custom_message && (
                          <div style={{ fontSize: 11, fontStyle: "italic", color: "#7a7a72", marginTop: 2 }}>
                            💌 &ldquo;{item.custom_message}&rdquo;
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )
              )}
               

              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                
                  <button
                    type="button"
                    onClick={() => handlePrint(order.id)}
                    disabled={actionLoading === order.id}
                    style={btnSecondaryStyle}
                  >
                    🖨️ Imprimir
                  </button>
                

                {!order.isNatal && (
                  <button
                    type="button"
                    onClick={() => handleOrcamento(order)}
                    disabled={actionLoading === order.id}
                    style={btnWhatsAppStyle}
                  >
                    📄 Enviar orçamento
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => cancelOrder(order.id, !!order.isNatal)}
                  disabled={actionLoading === order.id}
                  style={btnDangerStyle}
                >
                  {actionLoading === order.id ? "..." : "❌ Cancelar"}
                </button>

                <button
                  type="button"
                  onClick={() => markAsDelivered(order.id, !!order.isNatal)}
                  disabled={actionLoading === order.id}
                  style={btnSuccessStyle}
                >
                  {actionLoading === order.id ? "..." : "✅ Entregue"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
// ==========================================
// NOVO PEDIDO
// ==========================================

function NovoPedido({ onCreated }: { onCreated: () => void }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [weeklyFlowers, setWeeklyFlowers] = useState<Flower[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [cart, setCart] = useState<CartLine[]>([]);

  const [editingLine, setEditingLine] = useState<CartLine | null>(null);
  const [editingColorLine, setEditingColorLine] = useState<CartLine | null>(
    null
  );
  const [pendingColorProduct, setPendingColorProduct] = useState<Product | null>(
    null
  );
  const [pendingSubscription, setPendingSubscription] =
    useState<Subscription | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"delivery" | "pickup">(
    "pickup"
  );

  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");

  const [cep, setCep] = useState("");
  const [street, setStreet] = useState("");
  const [number, setNumber] = useState("");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("dinheiro");
  const [observation, setObservation] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [customQty, setCustomQty] = useState("1");
  const [customDescription, setCustomDescription] = useState("");

  // Estado do desconto
  const [discountPercent, setDiscountPercent] = useState("");

  useEffect(() => {
    async function loadData() {
      setIsLoadingProducts(true);

      const [productsRes, subscriptionsRes, flowersRes] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("available", true)
          .order("name", { ascending: true }),
        supabase
          .from("subscriptions")
          .select("*")
          .eq("available", true)
          .order("display_order", { ascending: true }),
        supabase
          .from("weekly_flowers")
          .select("*")
          .eq("active", true)
          .order("position", { ascending: true }),
      ]);

      setProducts(productsRes.data ?? []);
      setSubscriptions(subscriptionsRes.data ?? []);

      if (flowersRes.data) {
        setWeeklyFlowers(
          flowersRes.data.map((f) => ({
            name: f.name,
            image: f.image || "",
            extra_price: Number(f.extra_price) || 0,
          }))
        );
      }

      setIsLoadingProducts(false);
    }

    loadData();
  }, []);

  const filteredProducts = products.filter((p) => {
    if (categoryFilter !== "all" && String(p.category_id) !== categoryFilter) {
      return false;
    }
    if (searchTerm.trim()) {
      if (!p.name.toLowerCase().includes(searchTerm.toLowerCase().trim())) {
        return false;
      }
    }
    return true;
  });

  const filteredSubscriptions = subscriptions.filter((s) => {
    if (categoryFilter !== "all") return false;
    if (searchTerm.trim()) {
      if (!s.name.toLowerCase().includes(searchTerm.toLowerCase().trim())) {
        return false;
      }
    }
    return true;
  });

  function addProductToCart(product: Product) {
    const activeColors = (product.colors || []).filter((c) => c.active);

    if (activeColors.length > 0) {
      setPendingColorProduct(product);
      return;
    }

    const id = `${product.id}-${Date.now()}`;

    const newLine: CartLine = {
      id,
      kind: "product",
      product,
      quantity: 1,
      selectedFlowers: [],
      selectedColor: null,
    };

    if (product.requires_flower_selection) {
      setEditingLine(newLine);
      return;
    }

    setCart((current) => [...current, newLine]);
  }

  function confirmColorAndAdd(product: Product, color: ProductColor) {
    const id = `${product.id}-${Date.now()}`;

    const newLine: CartLine = {
      id,
      kind: "product",
      product,
      quantity: 1,
      selectedFlowers: [],
      selectedColor: color,
    };

    setPendingColorProduct(null);

    if (product.requires_flower_selection) {
      setEditingLine(newLine);
      return;
    }

    setCart((current) => [...current, newLine]);
  }

  function updateColorOnLine(line: CartLine, color: ProductColor) {
    setCart((current) =>
      current.map((l) =>
        l.id === line.id ? { ...l, selectedColor: color } : l
      )
    );
    setEditingColorLine(null);
  }

  function addSubscriptionToCart(
    subscription: Subscription,
    deliveryDay: "saturday" | "sunday"
  ) {
    const id = `sub-${subscription.id}-${Date.now()}`;

    const newLine: CartLine = {
      id,
      kind: "subscription",
      product: subscription,
      quantity: 1,
      delivery_day: deliveryDay,
      selectedFlowers: [],
      selectedColor: null,
    };

    setCart((current) => [...current, newLine]);
    setPendingSubscription(null);

    if (!scheduledDate) {
      const firstDelivery = calculateFirstDelivery(deliveryDay);
      const year = firstDelivery.getFullYear();
      const month = String(firstDelivery.getMonth() + 1).padStart(2, "0");
      const day = String(firstDelivery.getDate()).padStart(2, "0");
      setScheduledDate(`${year}-${month}-${day}`);
    }
  }

  function saveEditedLine() {
    if (!editingLine) return;
    setCart((current) => [...current, editingLine]);
    setEditingLine(null);
  }

  function updateLineQuantity(lineId: string, quantity: number) {
    if (quantity <= 0) {
      setCart((current) => current.filter((l) => l.id !== lineId));
      return;
    }
    setCart((current) =>
      current.map((l) => (l.id === lineId ? { ...l, quantity } : l))
    );
  }

  function removeLine(lineId: string) {
    setCart((current) => current.filter((l) => l.id !== lineId));
  }

  function addCustomItemToCart() {
    if (!customName.trim()) {
      alert("Informe o nome do item.");
      return;
    }

    const price = Number(customPrice.replace(",", "."));
    if (!price || price <= 0) {
      alert("Informe um valor válido.");
      return;
    }

    const qty = Number(customQty) || 1;

    const fakeProduct: Product = {
      id: -Date.now(),
      name: customName.trim(),
      description: customDescription.trim(),
      price,
      category_id: 0,
      image: null,
      available: true,
      requires_flower_selection: false,
      max_flowers: null,
      colors: null,
    };

    const newLine: CartLine = {
      id: `custom-${Date.now()}`,
      kind: "product",
      product: fakeProduct,
      quantity: qty,
      selectedFlowers: [],
      selectedColor: null,
    };

    setCart((current) => [...current, newLine]);

    setCustomName("");
    setCustomPrice("");
    setCustomQty("1");
    setCustomDescription("");
  }

  const subtotal = cart.reduce((total, line) => {
    const flowersExtra = line.selectedFlowers.reduce(
      (sum, f) => sum + (Number(f.extra_price) || 0),
      0
    );
    return total + (line.product.price + flowersExtra) * line.quantity;
  }, 0);

  const hasSubscription = cart.some((line) => line.kind === "subscription");

  const deliveryFee =
    deliveryMethod === "delivery" && !hasSubscription ? 15 : 0;

  // Cálculo do desconto (apenas nos produtos, frete cheio)
  const parsedDiscount = Number(discountPercent) || 0;
  const discountAmount = (subtotal * parsedDiscount) / 100;
  const finalSubtotal = subtotal - discountAmount;
  const total = finalSubtotal + deliveryFee;

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatCep(value: string): string {
    const numbers = value.replace(/\D/g, "").slice(0, 8);
    if (numbers.length <= 5) return numbers;
    return `${numbers.slice(0, 5)}-${numbers.slice(5)}`;
  }

  async function searchCep(rawCep: string) {
    const cleanCep = rawCep.replace(/\D/g, "");

    if (cleanCep.length !== 8) return;

    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${cleanCep}/json/`
      );

      if (!response.ok) throw new Error("Erro ao consultar CEP.");

      const data = await response.json();

      if (data.erro) {
        alert("CEP não encontrado.");
        return;
      }

      setStreet(data.logradouro || "");
      setNeighborhood(data.bairro || "");
      setCity(data.localidade || "");
    } catch (err) {
      console.error("Erro ao buscar CEP:", err);
      alert("Não foi possível consultar o CEP. Tente novamente.");
    }
  }

  function getDayOfWeek(dateStr: string): string {
    if (!dateStr) return "";
    const d = new Date(dateStr + "T12:00:00");
    const dayName = d.toLocaleDateString("pt-BR", { weekday: "long" });
    return dayName.charAt(0).toUpperCase() + dayName.slice(1);
  }

  // ==========================================
  // CÁLCULO DA PRÓXIMA RENOVAÇÃO (VERSÃO BLINDADA)
  // ==========================================

  function calculateNextRenewal(sub: Subscription): string {
    const d = new Date();

    const deliveries = sub.deliveries_per_month;

    if (deliveries >= 4) {
      d.setDate(d.getDate() + 7); // semanal
    } else if (deliveries === 2) {
      d.setDate(d.getDate() + 15); // quinzenal
    } else {
      d.setMonth(d.getMonth() + 1); // mensal (default)
    }

    return d.toISOString();
  }

  async function handleSave() {
    if (cart.length === 0) {
      alert("Adicione pelo menos 1 item.");
      return;
    }

    if (!customerName.trim()) {
      alert("Informe o nome do cliente.");
      return;
    }

    if (!customerPhone.trim()) {
      alert("Informe o telefone do cliente.");
      return;
    }

    const subsInCart = cart.filter((l) => l.kind === "subscription");
    for (const line of subsInCart) {
      if (!line.delivery_day) {
        alert("Escolha o dia da entrega de todas as assinaturas.");
        return;
      }
    }

    if (deliveryMethod === "delivery") {
      if (
        !street.trim() ||
        !number.trim() ||
        !neighborhood.trim() ||
        !city.trim()
      ) {
        alert("Preencha o endereço completo.");
        return;
      }
    }

    setIsSaving(true);

    try {
      const now = new Date().toISOString();
      const hasOnlySubscriptions = cart.every(
        (l) => l.kind === "subscription"
      );

      // ==========================================
      // CASO 1: SÓ ASSINATURA → não cria orders
      // ==========================================
      if (hasOnlySubscriptions) {
        const subscriptionOrders = subsInCart.map((line) => {
          const sub = line.product as Subscription;
          return {
            user_id: null,
            plan_name: sub.name,
            plan_frequency: sub.frequency,
            plan_price: sub.price,
            deliveries_per_month: sub.deliveries_per_month,
            delivery_day: line.delivery_day,
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            customer_email: customerEmail.trim() || "",
            delivery_method: deliveryMethod,
            cep: deliveryMethod === "delivery" ? cep : null,
            street: deliveryMethod === "delivery" ? street : null,
            number: deliveryMethod === "delivery" ? number : null,
            complement: deliveryMethod === "delivery" ? complement : null,
            neighborhood: deliveryMethod === "delivery" ? neighborhood : null,
            city: deliveryMethod === "delivery" ? city : null,
            state: null,
            payment_method: paymentMethod,
            payment_status: "paid",
            last_payment_at: now,
            next_renewal_at: calculateNextRenewal(sub),
          };
        });

        const { error: subsError } = await supabase
          .from("subscription_orders")
          .insert(subscriptionOrders);

        if (subsError) throw subsError;

        alert(
          `✅ Assinatura criada com sucesso!\n\nEla aparece em "Assinaturas" pra você controlar as entregas e renovações.`
        );
        onCreated();
        return;
      }

      // ==========================================
      // CASO 2: PRODUTO (com ou sem assinatura)
      // ==========================================
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_email: customerEmail.trim() || "",
          delivery_method: deliveryMethod,
          scheduled_date: scheduledDate || null,
          scheduled_time: scheduledTime || null,
          cep: deliveryMethod === "delivery" ? cep : null,
          street: deliveryMethod === "delivery" ? street : null,
          number: deliveryMethod === "delivery" ? number : null,
          complement: deliveryMethod === "delivery" ? complement : null,
          neighborhood: deliveryMethod === "delivery" ? neighborhood : null,
          city: deliveryMethod === "delivery" ? city : null,
          observation: observation.trim() || null,
          subtotal,
          delivery_fee: deliveryFee,
          total,
          payment_method: paymentMethod,
          payment_status: "paid",
          order_status: "confirmed",
          discount_percent: parsedDiscount,
          discount_amount: discountAmount,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      const orderItems = cart.map((line) => {
        let productName = line.product.name;

        if (line.selectedColor) {
          productName = `${line.product.name} - ${line.selectedColor.name}`;
        }

        const extraFromFlowers = line.selectedFlowers.reduce(
          (sum, f) => sum + (Number(f.extra_price) || 0),
          0
        );

        const isCustomItem =
          line.id.startsWith("custom-") ||
          (line.product as Product).id < 0;

        return {
          order_id: order.id,
          product_id: isCustomItem
            ? null
            : line.kind === "product"
            ? (line.product as Product).id
            : null,
          product_name: productName,
          product_price: line.product.price + extraFromFlowers,
          quantity: line.quantity,
          subtotal: (line.product.price + extraFromFlowers) * line.quantity,
          item_type: line.kind === "product" ? "product" : "subscription",
          description: isCustomItem
            ? (line.product as Product).description || null
            : null,
          selected_flowers: line.selectedFlowers.map((f) => ({
            name: f.name,
            image: f.image,
            extra_price: Number(f.extra_price) || 0,
          })),
          selected_color: line.selectedColor?.name || null,
          custom_message: null,
        };
      });

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Se tem PRODUTO + ASSINATURA → cria a assinatura também
      if (subsInCart.length > 0) {
        const subscriptionOrders = subsInCart.map((line) => {
          const sub = line.product as Subscription;
          return {
            user_id: null,
            plan_name: sub.name,
            plan_frequency: sub.frequency,
            plan_price: sub.price,
            deliveries_per_month: sub.deliveries_per_month,
            delivery_day: line.delivery_day,
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            customer_email: customerEmail.trim() || "",
            delivery_method: deliveryMethod,
            cep: deliveryMethod === "delivery" ? cep : null,
            street: deliveryMethod === "delivery" ? street : null,
            number: deliveryMethod === "delivery" ? number : null,
            complement: deliveryMethod === "delivery" ? complement : null,
            neighborhood: deliveryMethod === "delivery" ? neighborhood : null,
            city: deliveryMethod === "delivery" ? city : null,
            state: null,
            payment_method: paymentMethod,
            payment_status: "paid",
            last_payment_at: now,
            next_renewal_at: calculateNextRenewal(sub),
          };
        });

        const { error: subsError } = await supabase
          .from("subscription_orders")
          .insert(subscriptionOrders);

        if (subsError) {
          console.error("Erro ao criar assinaturas:", subsError);
          alert(
            "Pedido criado, mas houve erro ao registrar a assinatura: " +
              subsError.message
          );
        }
      }

      alert(`✅ Pedido #${order.id} criado com sucesso!`);
      onCreated();
    } catch (error: any) {
      console.error("Erro ao salvar pedido:", error);
      alert("Erro ao salvar: " + (error?.message || "desconhecido"));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
      {/* COLUNA ESQUERDA */}
      <div>
        <h2
          style={{
            margin: "0 0 12px",
            fontSize: 15,
            fontWeight: 600,
            color: "#2f2a26",
          }}
        >
          Itens disponíveis
        </h2>

        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar produto ou assinatura..."
            style={{ ...inputStyle, flex: 1 }}
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={selectStyle}
          >
            <option value="all">Todas</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
            maxHeight: 600,
            overflowY: "auto",
          }}
        >
          {isLoadingProducts ? (
            <div style={emptyStyle}>Carregando...</div>
          ) : (
            <>
              {filteredProducts.length > 0 && (
                <div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#7a7a72",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      marginBottom: 8,
                    }}
                  >
                    🌸 Produtos
                  </div>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 8 }}
                  >
                    {filteredProducts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addProductToCart(p)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          padding: 12,
                          background: "#fff",
                          border: "1px solid #e0e0dc",
                          borderRadius: 8,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        {p.image && (
                          <img
                            src={p.image}
                            alt={p.name}
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: "cover",
                              borderRadius: 6,
                            }}
                          />
                        )}

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 600,
                              color: "#2f2a26",
                            }}
                          >
                            {p.name}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: "#166534",
                              fontWeight: 600,
                              marginTop: 2,
                            }}
                          >
                            {formatPrice(p.price)}
                          </div>
                        </div>

                        <span style={{ fontSize: 20, color: "#9ca3af" }}>
                          +
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredSubscriptions.length > 0 && (
                <div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#6d28d9",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      marginBottom: 8,
                    }}
                  >
                    📅 Assinaturas
                  </div>
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 8 }}
                  >
                    {filteredSubscriptions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setPendingSubscription(s)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          padding: 12,
                          background: "#faf5ff",
                          border: "1px solid #e9d5ff",
                          borderRadius: 8,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        {s.image && (
                          <img
                            src={s.image}
                            alt={s.name}
                            style={{
                              width: 48,
                              height: 48,
                              objectFit: "cover",
                              borderRadius: 6,
                            }}
                          />
                        )}

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 600,
                                color: "#2f2a26",
                              }}
                            >
                              {s.name}
                            </span>
                            <span
                              style={{
                                padding: "1px 6px",
                                borderRadius: 3,
                                fontSize: 9,
                                fontWeight: 700,
                                background: "#ede9fe",
                                color: "#6d28d9",
                                textTransform: "uppercase",
                                letterSpacing: "0.05em",
                              }}
                            >
                              Assinatura
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: "#6d28d9",
                              fontWeight: 600,
                              marginTop: 2,
                            }}
                          >
                            {formatPrice(s.price)} /mês ·{" "}
                            {s.deliveries_per_month}{" "}
                            {s.deliveries_per_month === 1
                              ? "entrega"
                              : "entregas"}
                          </div>
                        </div>

                        <span style={{ fontSize: 20, color: "#a78bfa" }}>
                          +
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredProducts.length === 0 &&
                filteredSubscriptions.length === 0 && (
                  <div style={emptyStyle}>Nenhum item encontrado.</div>
                )}
            </>
          )}
        </div>
      </div>

      {/* COLUNA DIREITA */}
      <div>
        <h2
          style={{
            margin: "0 0 12px",
            fontSize: 15,
            fontWeight: 600,
            color: "#2f2a26",
          }}
        >
          Pedido
        </h2>

        {/* ✏️ ADICIONAR ITEM AVULSO */}
        <div
          style={{
            padding: 12,
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 8,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#854d0e",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              marginBottom: 8,
            }}
          >
            ✏️ Adicionar item manual
          </div>

          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Nome do item (ex: 6 rosas na papelaria)"
            style={{
              ...inputStyle,
              width: "100%",
              marginBottom: 8,
            }}
          />

          <textarea
            value={customDescription}
            onChange={(e) => setCustomDescription(e.target.value)}
            placeholder="Descrição do item (opcional)"
            rows={2}
            style={{
              width: "100%",
              padding: 10,
              border: "1px solid #d1d5db",
              borderRadius: 6,
              fontSize: 13,
              fontFamily: "inherit",
              resize: "vertical",
              marginBottom: 8,
              boxSizing: "border-box",
            }}
          />

          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input
              type="number"
              step="0.01"
              min="0"
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              placeholder="Valor (R$)"
              style={{ ...inputStyle, flex: 2 }}
            />

            <input
              type="number"
              min="1"
              value={customQty}
              onChange={(e) => setCustomQty(e.target.value)}
              placeholder="Qtd"
              style={{ ...inputStyle, flex: 1 }}
            />
          </div>

          <button
            type="button"
            onClick={addCustomItemToCart}
            disabled={!customName.trim() || !customPrice}
            style={{
              width: "100%",
              padding: "8px 14px",
              background:
                !customName.trim() || !customPrice ? "#a3a3a3" : "#f59e0b",
              color: "#fff",
              border: 0,
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
              cursor:
                !customName.trim() || !customPrice
                  ? "not-allowed"
                  : "pointer",
            }}
          >
            ➕ Adicionar ao pedido
          </button>
        </div>

        {cart.length === 0 ? (
          <div style={emptyStyle}>Carrinho vazio.</div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 8,
              marginBottom: 16,
            }}
          >
            {cart.map((line) => (
              <div
                key={line.id}
                style={{
                  padding: 12,
                  background: line.kind === "subscription" ? "#faf5ff" : "#fff",
                  border:
                    line.kind === "subscription"
                      ? "1px solid #e9d5ff"
                      : "1px solid #e0e0dc",
                  borderRadius: 8,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#2f2a26",
                        }}
                      >
                        {line.product.name}
                      </span>
                      {line.kind === "subscription" && (
                        <span
                          style={{
                            padding: "1px 6px",
                            borderRadius: 3,
                            fontSize: 9,
                            fontWeight: 700,
                            background: "#ede9fe",
                            color: "#6d28d9",
                            textTransform: "uppercase",
                          }}
                        >
                          Assinatura
                        </span>
                      )}
                    </div>

                    {line.product.description && (
                      <div
                        style={{
                          fontSize: 11,
                          color: "#7a7a72",
                          fontStyle: "italic",
                          marginTop: 2,
                        }}
                      >
                        {line.product.description}
                      </div>
                    )}

                    <div
                      style={{
                        fontSize: 12,
                        color:
                          line.kind === "subscription"
                            ? "#6d28d9"
                            : "#166534",
                        fontWeight: 600,
                      }}
                    >
                      {formatPrice(
                        (line.product.price +
                          line.selectedFlowers.reduce(
                            (sum, f) => sum + (Number(f.extra_price) || 0),
                            0
                          )) *
                          line.quantity
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeLine(line.id)}
                    style={{
                      background: "transparent",
                      border: 0,
                      color: "#991b1b",
                      fontSize: 18,
                      cursor: "pointer",
                    }}
                  >
                    ×
                  </button>
                </div>

                {line.selectedFlowers.length > 0 && (
                  <div
                    style={{
                      fontSize: 11,
                      color: "#7a7a72",
                      marginBottom: 6,
                    }}
                  >
                    🌸{" "}
                    {line.selectedFlowers
                      .map((f) => {
                        const extra = Number(f.extra_price) || 0;
                        return extra > 0
                          ? `${f.name} (+${formatPrice(extra)})`
                          : f.name;
                      })
                      .join(", ")}
                  </div>
                )}

                {line.selectedColor && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 8,
                      marginBottom: 6,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        color: "#7a7a72",
                      }}
                    >
                      🎨 {line.selectedColor.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (line.kind === "product") {
                          setEditingColorLine(line);
                        }
                      }}
                      style={{
                        background: "transparent",
                        border: 0,
                        color: "#166534",
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                    >
                      Trocar
                    </button>
                  </div>
                )}

                {line.kind === "subscription" && line.delivery_day && (
                  <div
                    style={{
                      fontSize: 11,
                      color: "#6d28d9",
                      fontWeight: 600,
                      marginBottom: 6,
                    }}
                  >
                    📅{" "}
                    {line.delivery_day === "saturday" ? "Sábado" : "Domingo"}
                  </div>
                )}

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() =>
                      updateLineQuantity(line.id, line.quantity - 1)
                    }
                    style={qtyBtnStyle}
                  >
                    −
                  </button>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      minWidth: 24,
                      textAlign: "center",
                    }}
                  >
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateLineQuantity(line.id, line.quantity + 1)
                    }
                    style={qtyBtnStyle}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div
          style={{
            padding: 16,
            background: "#fff",
            border: "1px solid #e0e0dc",
            borderRadius: 8,
            marginBottom: 16,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <h3 style={sectionTitleStyle}>Cliente</h3>

          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nome completo"
            style={inputStyle}
          />
          <input
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="Telefone"
            style={inputStyle}
          />
          <input
            type="email"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            placeholder="Email (opcional)"
            style={inputStyle}
          />
        </div>

        <div
          style={{
            padding: 16,
            background: "#fff",
            border: "1px solid #e0e0dc",
            borderRadius: 8,
            marginBottom: 16,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <h3 style={sectionTitleStyle}>Entrega</h3>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setDeliveryMethod("pickup")}
              style={{
                flex: 1,
                padding: 10,
                background: deliveryMethod === "pickup" ? "#2f2a26" : "#fff",
                color: deliveryMethod === "pickup" ? "#fff" : "#2f2a26",
                border: "1px solid #d1d5db",
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              🏪 Retirada
            </button>
            <button
              type="button"
              onClick={() => setDeliveryMethod("delivery")}
              style={{
                flex: 1,
                padding: 10,
                background: deliveryMethod === "delivery" ? "#2f2a26" : "#fff",
                color: deliveryMethod === "delivery" ? "#fff" : "#2f2a26",
                border: "1px solid #d1d5db",
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              🚚 Entrega
            </button>
          </div>

          {deliveryMethod === "delivery" && (
            <>
              <div>
                <input
                  type="text"
                  value={cep}
                  onChange={(e) => {
                    const formatted = formatCep(e.target.value);
                    setCep(formatted);
                    if (formatted.replace(/\D/g, "").length === 8) {
                      searchCep(formatted);
                    }
                  }}
                  placeholder="CEP (00000-000)"
                  inputMode="numeric"
                  maxLength={9}
                  style={inputStyle}
                />
                <div
                  style={{
                    fontSize: 11,
                    color: "#7a7a72",
                    marginTop: 4,
                  }}
                >
                  💡 Digite o CEP e o endereço aparece automaticamente.
                </div>
              </div>
              <input
                type="text"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Rua"
                style={inputStyle}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  type="text"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="Número"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <input
                  type="text"
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  placeholder="Complemento"
                  style={{ ...inputStyle, flex: 2 }}
                />
              </div>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="Bairro"
                style={inputStyle}
              />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Cidade"
                style={inputStyle}
              />
            </>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            <div style={{ flex: 2 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 11,
                  color: "#7a7a72",
                  marginBottom: 4,
                }}
              >
                Data da entrega
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                style={{ ...inputStyle, width: "100%" }}
              />
              {scheduledDate && (
                <div
                  style={{
                    fontSize: 11,
                    color: "#166534",
                    fontWeight: 600,
                    marginTop: 4,
                  }}
                >
                  📅 {getDayOfWeek(scheduledDate)}
                </div>
              )}
            </div>

            <div style={{ flex: 1 }}>
              <label
                style={{
                  display: "block",
                  fontSize: 11,
                  color: "#7a7a72",
                  marginBottom: 4,
                }}
              >
                Horário
              </label>
              <select
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                style={{ ...selectStyle, width: "100%" }}
              >
                <option value="">—</option>
                {HOURS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div
          style={{
            padding: 16,
            background: "#fff",
            border: "1px solid #e0e0dc",
            borderRadius: 8,
            marginBottom: 16,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <h3 style={sectionTitleStyle}>Pagamento</h3>

          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            style={selectStyle}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={observation}
            onChange={(e) => setObservation(e.target.value)}
            placeholder="Observações (opcional)"
            style={inputStyle}
          />
        </div>

        {/* ========================================== */}
        {/* TOTAIS E DESCONTO */}
        {/* ========================================== */}
        <div
          style={{
            padding: 16,
            background: "#f9f9f7",
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 13,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <span>Subtotal</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 6,
              paddingTop: 6,
              borderTop: "1px solid #e0e0dc",
            }}
          >
            <span style={{ fontSize: 13, color: "#7a7a72" }}>
              Desconto (%)
            </span>
            <input
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              placeholder="0"
              style={{
                width: 70,
                height: 30,
                padding: "0 8px",
                border: "1px solid #d1d5db",
                borderRadius: 6,
                fontSize: 13,
                textAlign: "right",
              }}
            />
          </div>

          {discountAmount > 0 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 6,
                color: "#dc2626",
              }}
            >
              <span>Desconto aplicado</span>
              <strong>- {formatPrice(discountAmount)}</strong>
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <span>
              {deliveryMethod === "delivery"
                ? hasSubscription
                  ? "Entrega (inclusa)"
                  : "Entrega"
                : "Retirada"}
            </span>
            <strong>
              {deliveryFee === 0 ? "Grátis" : formatPrice(deliveryFee)}
            </strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: 8,
              borderTop: "1px solid #d1d5db",
              fontSize: 15,
            }}
          >
            <strong>Total</strong>
            <strong style={{ color: "#166534" }}>{formatPrice(total)}</strong>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || cart.length === 0}
          style={{
            width: "100%",
            padding: "14px 20px",
            background:
              isSaving || cart.length === 0 ? "#a3a3a3" : "#166534",
            color: "#fff",
            border: 0,
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            cursor:
              isSaving || cart.length === 0 ? "not-allowed" : "pointer",
          }}
        >
          {isSaving ? "Salvando..." : "✅ Salvar Pedido"}
        </button>
      </div>

      {editingLine && (
        <CustomizeModal
          line={editingLine}
          weeklyFlowers={weeklyFlowers}
          onChange={setEditingLine}
          onSave={saveEditedLine}
          onCancel={() => setEditingLine(null)}
        />
      )}

      {pendingColorProduct && (
        <ColorPickerModal
          product={pendingColorProduct}
          onConfirm={confirmColorAndAdd}
          onCancel={() => setPendingColorProduct(null)}
        />
      )}

      {editingColorLine && (
        <ColorPickerModal
          product={editingColorLine.product as Product}
          initialColor={editingColorLine.selectedColor}
          onConfirm={(_, color) => updateColorOnLine(editingColorLine, color)}
          onCancel={() => setEditingColorLine(null)}
        />
      )}

      {pendingSubscription && (
        <SubscriptionModal
          subscription={pendingSubscription}
          onConfirm={addSubscriptionToCart}
          onCancel={() => setPendingSubscription(null)}
        />
      )}
    </div>
  );
}

// ==========================================
// MODAL DE ESCOLHA DE COR
// ==========================================

function ColorPickerModal({
  product,
  initialColor,
  onConfirm,
  onCancel,
}: {
  product: Product;
  initialColor?: ProductColor | null;
  onConfirm: (product: Product, color: ProductColor) => void;
  onCancel: () => void;
}) {
  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(
    initialColor || null
  );

  const activeColors = (product.colors || []).filter((c) => c.active);

  function handleConfirm() {
    if (!selectedColor) {
      alert("Escolha uma cor.");
      return;
    }
    onConfirm(product, selectedColor);
  }

  return (
    <>
      <div
        onClick={onCancel}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 40,
        }}
      />

      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "min(500px, 90%)",
          maxHeight: "85vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          zIndex: 50,
          padding: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {product.name}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            style={{
              background: "transparent",
              border: 0,
              fontSize: 24,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        {product.image && (
          <img
            src={product.image}
            alt={product.name}
            style={{
              width: "100%",
              maxHeight: 200,
              objectFit: "cover",
              borderRadius: 8,
              marginBottom: 20,
            }}
          />
        )}

        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: "#2f2a26",
            marginBottom: 12,
          }}
        >
          Escolha a cor:
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
            gap: 10,
            marginBottom: 20,
          }}
        >
          {activeColors.map((color) => {
            const isSelected = selectedColor?.name === color.name;

            return (
              <button
                key={color.name}
                type="button"
                onClick={() => setSelectedColor(color)}
                style={{
                  padding: 10,
                  background: isSelected ? "#f0f7f0" : "#fff",
                  border: isSelected
                    ? "2px solid #166534"
                    : "1px solid #e0e0dc",
                  borderRadius: 8,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                  transition: "all 0.15s",
                }}
              >
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 8,
                    overflow: "hidden",
                    background: "#f2ece6",
                    border: "1px solid rgba(0,0,0,0.05)",
                  }}
                >
                  {color.image ? (
                    <img
                      src={color.image}
                      alt={color.name}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        background: color.hex,
                      }}
                    />
                  )}
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span
                    style={{
                      display: "inline-block",
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background: color.hex,
                      border: "1px solid rgba(0,0,0,0.1)",
                    }}
                  />
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: isSelected ? 700 : 500,
                      color: isSelected ? "#166534" : "#2f2a26",
                    }}
                  >
                    {color.name}
                  </span>
                </div>

                {isSelected && (
                  <span style={{ fontSize: 11, color: "#166534" }}>✓</span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!selectedColor}
          style={{
            width: "100%",
            padding: 14,
            background: selectedColor ? "#166534" : "#a3a3a3",
            color: "#fff",
            border: 0,
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            cursor: selectedColor ? "pointer" : "not-allowed",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {initialColor ? "Trocar cor" : "Adicionar ao pedido"}
        </button>
      </div>
    </>
  );
}

// ==========================================
// MODAL DE ASSINATURA
// ==========================================

function SubscriptionModal({
  subscription,
  onConfirm,
  onCancel,
}: {
  subscription: Subscription;
  onConfirm: (sub: Subscription, day: "saturday" | "sunday") => void;
  onCancel: () => void;
}) {
  const [day, setDay] = useState<"saturday" | "sunday" | null>(null);

  const firstDelivery = day ? calculateFirstDelivery(day) : null;

  function handleConfirm() {
    if (!day) {
      alert("Escolha o dia da entrega.");
      return;
    }
    onConfirm(subscription, day);
  }

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  return (
    <>
      <div
        onClick={onCancel}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 40,
        }}
      />

      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "min(480px, 90%)",
          maxHeight: "85vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          zIndex: 50,
          padding: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            🌸 {subscription.name}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            style={{
              background: "transparent",
              border: 0,
              fontSize: 24,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        {subscription.image && (
          <img
            src={subscription.image}
            alt={subscription.name}
            style={{
              width: "100%",
              maxHeight: 180,
              objectFit: "cover",
              borderRadius: 8,
              marginBottom: 16,
            }}
          />
        )}

        <div
          style={{
            padding: 16,
            background: "#faf5ff",
            borderRadius: 8,
            marginBottom: 20,
            border: "1px solid #e9d5ff",
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: "#6d28d9",
            }}
          >
            {formatPrice(subscription.price)}
            <span
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: "#7a7a72",
                marginLeft: 6,
              }}
            >
              /mês
            </span>
          </div>
          <div
            style={{
              fontSize: 12,
              color: "#7a7a72",
              marginTop: 4,
            }}
          >
            {subscription.deliveries_per_month}{" "}
            {subscription.deliveries_per_month === 1
              ? "entrega por mês"
              : "entregas por mês"}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: "#2f2a26",
              marginBottom: 10,
            }}
          >
            Escolha o dia da entrega:
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setDay("saturday")}
              style={{
                flex: 1,
                padding: 14,
                background: day === "saturday" ? "#6d28d9" : "#fff",
                color: day === "saturday" ? "#fff" : "#2f2a26",
                border:
                  day === "saturday"
                    ? "2px solid #6d28d9"
                    : "1px solid #d1d5db",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Sábado
            </button>
            <button
              type="button"
              onClick={() => setDay("sunday")}
              style={{
                flex: 1,
                padding: 14,
                background: day === "sunday" ? "#6d28d9" : "#fff",
                color: day === "sunday" ? "#fff" : "#2f2a26",
                border:
                  day === "sunday"
                    ? "2px solid #6d28d9"
                    : "1px solid #d1d5db",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Domingo
            </button>
          </div>

          {firstDelivery && (
            <div
              style={{
                marginTop: 16,
                padding: 14,
                background: "#f0f7f0",
                border: "1px solid #86efac",
                borderRadius: 8,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#166534",
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  marginBottom: 6,
                }}
              >
                📅 Primeira entrega
              </div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#166534",
                }}
              >
                {formatDeliveryDate(firstDelivery)}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!day}
          style={{
            width: "100%",
            padding: 14,
            background: day ? "#6d28d9" : "#a3a3a3",
            color: "#fff",
            border: 0,
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            cursor: day ? "pointer" : "not-allowed",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          Adicionar ao pedido
        </button>
      </div>
    </>
  );
}

// ==========================================
// MODAL DE CUSTOMIZAÇÃO
// ==========================================

function CustomizeModal({
  line,
  weeklyFlowers,
  onChange,
  onSave,
  onCancel,
}: {
  line: CartLine;
  weeklyFlowers: Flower[];
  onChange: (line: CartLine) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const max = (line.product as Product).max_flowers;

  function toggleFlower(flower: Flower) {
    const exists = line.selectedFlowers.find((f) => f.name === flower.name);

    if (exists) {
      onChange({
        ...line,
        selectedFlowers: line.selectedFlowers.filter(
          (f) => f.name !== flower.name
        ),
      });
      return;
    }

    if (max && line.selectedFlowers.length >= max) {
      alert(`Máximo de ${max} flores.`);
      return;
    }

    onChange({
      ...line,
      selectedFlowers: [...line.selectedFlowers, flower],
    });
  }

  function formatPrice(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  return (
    <>
      <div
        onClick={onCancel}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          zIndex: 40,
        }}
      />

      <div
        style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "min(700px, 90%)",
          maxHeight: "85vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 12,
          zIndex: 50,
          padding: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {line.product.name}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            style={{
              background: "transparent",
              border: 0,
              fontSize: 24,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </div>

        {weeklyFlowers.length === 0 ? (
          <div style={emptyStyle}>Nenhuma flor disponível.</div>
        ) : (
          <>
            <div
              style={{
                fontSize: 12,
                color: "#7a7a72",
                marginBottom: 12,
              }}
            >
              Escolha as flores
              {max ? ` (máximo ${max})` : ""}:
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                gap: 8,
                marginBottom: 20,
              }}
            >
              {weeklyFlowers.map((flower) => {
                const selected = line.selectedFlowers.some(
                  (f) => f.name === flower.name
                );
                const hasExtra = Number(flower.extra_price) > 0;

                return (
                  <button
                    key={flower.name}
                    type="button"
                    onClick={() => toggleFlower(flower)}
                    style={{
                      padding: 10,
                      background: selected ? "#f0fdf4" : "#fff",
                      border: selected
                        ? "2px solid #166534"
                        : "1px solid #e0e0dc",
                      borderRadius: 8,
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: "50%",
                        overflow: "hidden",
                        background: "#f2ece6",
                      }}
                    >
                      {flower.image && (
                        <img
                          src={flower.image}
                          alt={flower.name}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      )}
                    </div>
                    <span style={{ fontSize: 11, textAlign: "center" }}>
                      {flower.name}
                    </span>
                    {hasExtra && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: "#166534",
                        }}
                      >
                        +{formatPrice(flower.extra_price!)}
                      </span>
                    )}
                    {selected && (
                      <span style={{ fontSize: 11, color: "#166534" }}>✓</span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onSave}
          style={{
            width: "100%",
            padding: 14,
            background: "#166534",
            color: "#fff",
            border: 0,
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 700,
            cursor: "pointer",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          Adicionar ao pedido
        </button>
      </div>
    </>
  );
}

// ==========================================
// ESTILOS
// ==========================================

const inputStyle: React.CSSProperties = {
  height: 38,
  padding: "0 12px",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  fontSize: 13,
  outline: "none",
  fontFamily: "inherit",
  boxSizing: "border-box",
};

const selectStyle: React.CSSProperties = {
  height: 38,
  padding: "0 12px",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  fontSize: 13,
  outline: "none",
  background: "#fff",
  cursor: "pointer",
  boxSizing: "border-box",
};

const refreshBtnStyle: React.CSSProperties = {
  height: 38,
  padding: "0 14px",
  background: "#fff",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  fontSize: 13,
  cursor: "pointer",
};

const emptyStyle: React.CSSProperties = {
  padding: 24,
  textAlign: "center",
  color: "#7a7a72",
  fontSize: 13,
  background: "#fff",
  border: "1px solid #e0e0dc",
  borderRadius: 8,
};

const sectionTitleStyle: React.CSSProperties = {
  margin: "0 0 4px",
  fontSize: 11,
  fontWeight: 700,
  color: "#7a7a72",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
};

const btnSecondaryStyle: React.CSSProperties = {
  padding: "8px 16px",
  background: "#fff",
  color: "#2f2a26",
  border: "1px solid #d1d5db",
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const btnDangerStyle: React.CSSProperties = {
  padding: "8px 16px",
  background: "#fff",
  color: "#991b1b",
  border: "1px solid #fecaca",
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const btnSuccessStyle: React.CSSProperties = {
  padding: "8px 16px",
  background: "#166534",
  color: "#fff",
  border: 0,
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const btnWhatsAppStyle: React.CSSProperties = {
  padding: "8px 16px",
  background: "#25D366",
  color: "#fff",
  border: 0,
  borderRadius: 6,
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const qtyBtnStyle: React.CSSProperties = {
  width: 28,
  height: 28,
  background: "#fff",
  border: "1px solid #d1d5db",
  borderRadius: 4,
  fontSize: 14,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

