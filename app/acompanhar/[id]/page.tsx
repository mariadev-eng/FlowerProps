"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Pedido = {
  id: number;
  nome: string;
  data_evento: string;
  tamanho: string;
  detalhes: string;
  valor: number;
  payment_status: string;
  payment_method: string;
  order_status?: string | null;
  created_at: string;
  isNatal?: boolean;
  total?: number;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  delivery_method?: string;
  scheduled_date?: string | null;
  observation?: string | null;
};

const STATUS_STEPS = [
  { key: "pending", label: "Pedido recebido", description: "Recebemos a sua encomenda e estamos preparando tudo com carinho." },
  { key: "preparing", label: "Em preparação", description: "Seu arranjo está sendo montado pela nossa equipe." },
  { key: "production", label: "Em produção", description: "Estamos finalizando os detalhes do seu arranjo." },
  { key: "ready", label: "Pronto para retirada", description: "Seu arranjo está pronto! Pode vir retirar no ateliê." },
  { key: "delivered", label: "Entregue", description: "Pedido entregue. Esperamos que tenha amado!" },
];

export default function AcompanharPedidoPage() {
  const params = useParams();
  const id = Number(params?.id);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!id) {
        setIsLoading(false);
        return;
      }

      // Tenta primeiro na tabela de Natal
      const natalRes = await supabase
        .from("christmas_quotes")
        .select("*")
        .eq("id", id)
        .single();

      if (natalRes.data) {
        setPedido({ ...natalRes.data, isNatal: true });
        setIsLoading(false);
        return;
      }

      // Se não achou em Natal, busca na tabela de pedidos normais
      const orderRes = await supabase
        .from("orders")
        .select("*")
        .eq("id", id)
        .single();

      if (orderRes.data) {
        const o = orderRes.data;
        setPedido({
          id: o.id,
          nome: o.customer_name,
          data_evento: o.scheduled_date || "",
          tamanho: "",
          detalhes: o.observation || "",
          valor: o.total,
          payment_status: o.payment_status,
          payment_method: o.payment_method,
          order_status: o.order_status,
          created_at: o.created_at,
          isNatal: false,
          total: o.total,
          customer_name: o.customer_name,
          customer_email: o.customer_email,
          customer_phone: o.customer_phone,
          delivery_method: o.delivery_method,
          scheduled_date: o.scheduled_date,
          observation: o.observation,
        });
      }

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

  function formatDate(value: string) {
    if (!value) return "A combinar";
    const date = new Date(value + "T12:00:00");
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }

  if (isLoading) {
    return (
      <main style={{ background: "#f7f4ef", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ color: "#7a7a72" }}>Carregando seu pedido...</div>
      </main>
    );
  }

  if (!pedido) {
    return (
      <main style={{ background: "#f7f4ef", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <div style={{ textAlign: "center", maxWidth: 420 }}>
          <h1 style={{ fontFamily: "var(--serif)", color: "#4A0E17", fontSize: 32, marginBottom: 12 }}>
            Pedido não encontrado
          </h1>
          <p style={{ color: "#7a7a72", marginBottom: 24 }}>
            Confira o link ou entre em contato com o ateliê.
          </p>
          <Link href="/" style={{ color: "#b88a44", textDecoration: "underline" }}>
            Voltar para o início
          </Link>
        </div>
      </main>
    );
  }

  const currentStatus = pedido.order_status || "pending";
  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.key === currentStatus);
  const safeIndex = currentStepIndex === -1 ? 0 : currentStepIndex;

  return (
    <main style={{ background: "#f7f4ef", minHeight: "100vh", padding: "60px 20px" }}>
      <div style={{ maxWidth: 680, margin: "0 auto", background: "#fff", borderRadius: 12, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.06)" }}>

        {/* CABEÇALHO BORDÔ */}
        <div style={{ background: "#4A0E17", padding: "40px 30px", textAlign: "center" }}>
          <span style={{ color: "#b88a44", fontSize: 11, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase" }}>
            Acompanhe seu pedido
          </span>
          <h1 style={{ fontFamily: "var(--serif)", color: "#fff", fontSize: 28, margin: "10px 0 4px" }}>
            Pedido #{pedido.id}
          </h1>
          <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: 0 }}>
            {pedido.nome}
          </p>
        </div>

        {/* TIMELINE */}
        <div style={{ padding: "40px 30px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {STATUS_STEPS.map((step, index) => {
              const isCompleted = index < safeIndex;
              const isCurrent = index === safeIndex;
              const isFuture = index > safeIndex;

              return (
                <div key={step.key} style={{ display: "flex", gap: 16 }}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 24 }}>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        background: isCompleted ? "#166534" : isCurrent ? "#b88a44" : "#e5e7eb",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {isCompleted ? "✓" : index + 1}
                    </div>
                    {index < STATUS_STEPS.length - 1 && (
                      <div
                        style={{
                          width: 2,
                          flex: 1,
                          minHeight: 40,
                          background: isCompleted ? "#166534" : "#e5e7eb",
                        }}
                      />
                    )}
                  </div>

                  <div style={{ paddingBottom: 28, flex: 1 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: isCurrent ? 700 : 600,
                        color: isCurrent ? "#4A0E17" : isFuture ? "#9ca3af" : "#2f2a26",
                      }}
                    >
                      {step.label}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: isFuture ? "#d1d5db" : "#7a7a72",
                        marginTop: 4,
                        lineHeight: 1.5,
                      }}
                    >
                      {step.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* INFO RESUMO */}
        <div style={{ borderTop: "1px dashed #e2e5dc", margin: "0 30px" }} />
        <div style={{ padding: "24px 30px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
            {pedido.data_evento && (
              <div>
                <span style={{ color: "#8a8a82", fontSize: 11, textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
                  Data de retirada
                </span>
                <p style={{ margin: "2px 0 0", color: "#2f2a26", fontWeight: 600 }}>
                  {formatDate(pedido.data_evento)}
                </p>
              </div>
            )}
            {pedido.isNatal && pedido.tamanho && (
              <div>
                <span style={{ color: "#8a8a82", fontSize: 11, textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
                  Arranjo
                </span>
                <p style={{ margin: "2px 0 0", color: "#2f2a26", fontWeight: 600 }}>
                  Arranjo de Natal — {pedido.tamanho}
                </p>
              </div>
            )}
            <div>
              <span style={{ color: "#8a8a82", fontSize: 11, textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.05em" }}>
                Valor
              </span>
              <p style={{ margin: "2px 0 0", color: "#b88a44", fontWeight: 700, fontSize: 18 }}>
                {formatPrice(pedido.valor)}
              </p>
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div style={{ background: "#faf6f1", padding: "20px 30px", textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 11, color: "#7a7a72" }}>
            Dúvidas? Fale com a gente no WhatsApp: (22) 99229-8475
          </p>
        </div>
      </div>
    </main>
  );
}