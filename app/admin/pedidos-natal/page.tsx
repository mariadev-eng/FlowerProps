"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Pedido = {
  id: number;
  nome: string;
  data_evento: string;
  tipo_arranjo: string;
  tamanho: string;
  detalhes: string;
  valor: number;
  payment_status: string;
  order_status?: string | null;
  created_at: string;
};

const STATUS_OPTIONS = [
  { value: "pending", label: "Pedido recebido" },
  { value: "preparing", label: "Em preparação" },
  { value: "production", label: "Em produção" },
  { value: "ready", label: "Pronto para retirada" },
  { value: "delivered", label: "Entregue" },
];

export default function PedidosNatalAdmin() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandido, setExpandido] = useState<number | null>(null);
  const [savingStatus, setSavingStatus] = useState<number | null>(null);

  async function carregarPedidos() {
    setLoading(true);
    const { data, error } = await supabase
      .from("christmas_quotes")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setPedidos(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    carregarPedidos();
  }, []);

  async function atualizarStatus(id: number, newStatus: string) {
    setSavingStatus(id);
    const { error } = await supabase
      .from("christmas_quotes")
      .update({ order_status: newStatus })
      .eq("id", id);

    if (error) {
      alert("Erro ao atualizar status: " + error.message);
    } else {
      setPedidos((current) =>
        current.map((p) => (p.id === id ? { ...p, order_status: newStatus } : p))
      );
    }
    setSavingStatus(null);
  }

  function formatPrice(value: number) {
    return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatDate(dateString: string) {
    if (!dateString) return "";
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "#7a7a72" }}>Carregando...</div>;

  return (
    <div style={{ padding: "40px 20px", maxWidth: 1000, margin: "0 auto", background: "#fdfcfb", minHeight: "100vh" }}>
      <div style={{ marginBottom: 30 }}>
        <h1 style={{ fontFamily: "var(--serif)", color: "#1e3a29", fontSize: 32, margin: 0 }}>Encomendas de Natal</h1>
        <p style={{ color: "#7a7a72", marginTop: 10 }}>Atualize o status de cada pedido para que o cliente acompanhe.</p>
      </div>

      {pedidos.length === 0 ? (
        <div style={{ padding: 40, textAlign: "center", color: "#7a7a72" }}>Nenhum pedido ainda.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
          {pedidos.map((pedido) => {
            const isOpen = expandido === pedido.id;
            const currentStatus = pedido.order_status || "pending";

            return (
              <div key={pedido.id} style={{ border: "1px solid #e2e5dc", borderRadius: 8, background: "#fff", overflow: "hidden" }}>
                <div
                  onClick={() => setExpandido(isOpen ? null : pedido.id)}
                  style={{ padding: 20, display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer", background: isOpen ? "#f8f9fa" : "#fff" }}
                >
                  <div>
                    <strong style={{ color: "#1e3a29", fontSize: 18 }}>{pedido.nome}</strong>
                    <p style={{ margin: "5px 0 0", fontSize: 13, color: "#7a7a72" }}>
                      Pedido #{pedido.id} · {formatDate(pedido.created_at)} · {formatPrice(pedido.valor)}
                    </p>
                  </div>
                  <div style={{ color: "#b88a44", fontWeight: 600, fontSize: 14 }}>
                    {isOpen ? "Ocultar ▲" : "Ver Detalhes ▼"}
                  </div>
                </div>

                {isOpen && (
                  <div style={{ padding: 20, borderTop: "1px solid #e2e5dc", background: "#fdfcfb" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 15, marginBottom: 20 }}>
                      <div style={{ background: "#fff", padding: 15, borderRadius: 6, border: "1px solid #e2e5dc" }}>
                        <span style={{ fontSize: 11, color: "#7a7a72", textTransform: "uppercase", fontWeight: 700 }}>Tamanho</span>
                        <p style={{ margin: "5px 0 0", fontWeight: 600, color: "#1e3a29" }}>{pedido.tamanho}</p>
                      </div>
                      <div style={{ background: "#fff", padding: 15, borderRadius: 6, border: "1px solid #e2e5dc" }}>
                        <span style={{ fontSize: 11, color: "#7a7a72", textTransform: "uppercase", fontWeight: 700 }}>Data de Retirada</span>
                        <p style={{ margin: "5px 0 0", fontWeight: 600, color: "#1e3a29" }}>
                          {pedido.data_evento ? new Date(pedido.data_evento + "T12:00:00").toLocaleDateString("pt-BR") : "Não informada"}
                        </p>
                      </div>
                      <div style={{ background: "#fff", padding: 15, borderRadius: 6, border: "1px solid #e2e5dc", gridColumn: "1 / -1" }}>
                        <span style={{ fontSize: 11, color: "#7a7a72", textTransform: "uppercase", fontWeight: 700 }}>Detalhes do Arranjo</span>
                        <p style={{ margin: "5px 0 0", color: "#1e3a29", whiteSpace: "pre-wrap" }}>{pedido.detalhes || "Nenhum detalhe informado."}</p>
                      </div>
                    </div>

                    {/* SELETOR DE STATUS */}
                    <div style={{ background: "#fff", padding: 15, borderRadius: 6, border: "1px solid #e2e5dc" }}>
                      <label style={{ fontSize: 11, color: "#7a7a72", textTransform: "uppercase", fontWeight: 700, display: "block", marginBottom: 8 }}>
                        Status do Pedido
                      </label>
                      <select
                        value={currentStatus}
                        onChange={(e) => atualizarStatus(pedido.id, e.target.value)}
                        disabled={savingStatus === pedido.id}
                        style={{
                          width: "100%",
                          padding: 10,
                          border: "1px solid #d1d5db",
                          borderRadius: 6,
                          fontSize: 14,
                          background: "#fff",
                          cursor: savingStatus === pedido.id ? "wait" : "pointer"
                        }}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                      {savingStatus === pedido.id && (
                        <p style={{ fontSize: 11, color: "#7a7a72", marginTop: 6 }}>Salvando...</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}