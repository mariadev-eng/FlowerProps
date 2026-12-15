"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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
  payment_method: string;
  created_at: string;
};

export default function PedidoNatalPage() {
  const params = useParams();
  const id = Number(params?.id);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!id) return;
      const { data, error } = await supabase
        .from("christmas_quotes")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        console.error("Erro ao carregar pedido:", error);
      } else {
        setPedido(data);
      }
      setIsLoading(false);
    }
    load();
  }, [id]);

  function formatPrice(v: number) {
    return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function formatDate(d: string) {
    if (!d) return "A combinar";
    return new Date(d + "T12:00:00").toLocaleDateString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric",
    });
  }

  if (isLoading) return <div style={{ padding: 60, textAlign: "center" }}>Carregando...</div>;
  if (!pedido) return <div style={{ padding: 60, textAlign: "center" }}>Pedido não encontrado.</div>;

  return (
    <main style={{ background: "#f7f4ef", minHeight: "100vh", padding: "60px 20px" }}>
      <div style={{ maxWidth: 620, margin: "0 auto", background: "#fff", borderRadius: 12, padding: 40, boxShadow: "0 20px 40px rgba(0,0,0,0.06)" }}>
        <span style={{ color: "#b88a44", fontSize: 11, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase" }}>
          Pedido de Natal
        </span>
        <h1 style={{ fontFamily: "var(--serif)", color: "#4A0E17", fontSize: 32, margin: "8px 0 4px" }}>
          Arranjo de Natal
        </h1>
        <p style={{ color: "#8a8a82", fontSize: 13, marginBottom: 24 }}>
          Pedido #{pedido.id}
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <strong style={{ fontSize: 11, color: "#8a8a82" }}>CLIENTE:</strong>
            <p style={{ margin: "2px 0 0", fontWeight: 600 }}>{pedido.nome}</p>
          </div>
          <div>
            <strong style={{ fontSize: 11, color: "#8a8a82" }}>DATA DE RETIRADA:</strong>
            <p style={{ margin: "2px 0 0", fontWeight: 600 }}>{formatDate(pedido.data_evento)}</p>
          </div>
          <div>
            <strong style={{ fontSize: 11, color: "#8a8a82" }}>TAMANHO:</strong>
            <p style={{ margin: "2px 0 0", fontWeight: 600 }}>{pedido.tamanho}</p>
          </div>
          <div>
            <strong style={{ fontSize: 11, color: "#8a8a82" }}>DETALHES:</strong>
            <p style={{ margin: "2px 0 0", whiteSpace: "pre-wrap" }}>{pedido.detalhes}</p>
          </div>
          <div>
            <strong style={{ fontSize: 11, color: "#8a8a82" }}>FORMA DE PAGAMENTO:</strong>
            <p style={{ margin: "2px 0 0", fontWeight: 600 }}>
              {pedido.payment_method === "card_credito" ? "Cartão de Crédito" : pedido.payment_method}
            </p>
          </div>
        </div>

        <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid #ece6dc" }}>
          <strong style={{ fontSize: 11, color: "#8a8a82" }}>VALOR:</strong>
          <p style={{ margin: "4px 0 0", fontFamily: "var(--serif)", fontSize: 32, color: "#b88a44", fontWeight: 700 }}>
            {formatPrice(pedido.valor)}
          </p>
        </div>

        <div style={{ marginTop: 24, padding: "14px", background: "#fdf3f3", border: "1px solid #f5c2c7", borderRadius: 8, fontSize: 12, color: "#7a1e1e", textAlign: "center" }}>
          📍 Retirada exclusiva na loja. 📅 Entre 20/12 e 30/12.
        </div>
      </div>
    </main>
  );
}