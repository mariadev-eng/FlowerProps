"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type OrcamentoNatal = {
  id: number;
  nome: string;
  data_evento: string;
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
  const [pedido, setPedido] = useState<OrcamentoNatal | null>(null);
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
        console.error("Erro ao carregar orçamento:", error);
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

  if (isLoading) {
    return <div style={{ padding: 60, textAlign: "center", fontFamily: "system-ui" }}>Carregando orçamento...</div>;
  }

  if (!pedido) {
    return <div style={{ padding: 60, textAlign: "center", fontFamily: "system-ui" }}>Orçamento não encontrado.</div>;
  }

  return (
    <main style={{ background: "#f7f4ef", minHeight: "100vh", padding: "40px 20px", fontFamily: "system-ui" }}>
      <div style={{ maxWidth: 680, margin: "0 auto", background: "#fff", borderRadius: 4, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.05)" }}>

        {/* CABEÇALHO */}
        <div style={{ background: "#faf7f2", padding: "30px 40px", textAlign: "center", borderBottom: "1px solid #ece6dc" }}>
          <span style={{ color: "#166534", fontSize: 11, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase" }}>
            ORÇAMENTO
          </span>
          <h1 style={{ fontFamily: "var(--serif)", color: "#1e3a29", fontSize: 28, margin: "8px 0 0", fontWeight: 400 }}>
            Nº {pedido.id}
          </h1>
        </div>

        {/* CONTEÚDO */}
        <div style={{ padding: "40px" }}>

          {/* CLIENTE */}
          <div>
            <span style={{ color: "#7a7a72", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              CLIENTE
            </span>
            <p style={{ margin: "6px 0 2px", fontSize: 18, fontWeight: 500, color: "#2f2a26" }}>
              {pedido.nome}
            </p>
            <p style={{ margin: 0, fontSize: 12, color: "#7a7a72" }}>
              Encomenda de Arranjo de Natal
            </p>
          </div>

          <div style={{ borderTop: "1px dashed #e2e5dc", margin: "20px 0" }} />

          {/* RETIRADA */}
          <div>
            <span style={{ color: "#7a7a72", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              RETIRADA
            </span>
            <p style={{ margin: "8px 0 0", fontSize: 14, color: "#2f2a26", display: "flex", alignItems: "center", gap: 6 }}>
              🏪 Retirada no ateliê FLOWER
            </p>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#7a7a72" }}>
              {formatDate(pedido.data_evento)}
            </p>
          </div>

          <div style={{ borderTop: "1px dashed #e2e5dc", margin: "20px 0" }} />

          {/* ITENS */}
          <div>
            <span style={{ color: "#7a7a72", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              ITENS
            </span>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ background: "#eaf4ef", color: "#166534", fontSize: 12, fontWeight: 700, padding: "2px 8px", borderRadius: 4 }}>
                  1x
                </span>
                <span style={{ fontSize: 15, color: "#2f2a26" }}>
                  Arranjo de Natal — {pedido.tamanho}
                </span>
              </div>
              <span style={{ fontSize: 15, fontWeight: 600, color: "#2f2a26" }}>
                {formatPrice(pedido.valor)}
              </span>
            </div>
          </div>

          <div style={{ borderTop: "1px dashed #e2e5dc", margin: "20px 0" }} />

          {/* TOTAL */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <span style={{ color: "#2f2a26", fontSize: 13, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" }}>
              TOTAL
            </span>
            <div style={{ textAlign: "right" }}>
              <p style={{ margin: 0, fontFamily: "var(--serif)", fontSize: 32, fontWeight: 700, color: "#166534" }}>
                {formatPrice(pedido.valor)}
              </p>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#7a7a72" }}>
                Pagamento via {pedido.payment_method === "card_credito" ? "cartão de crédito" : pedido.payment_method}
              </p>
            </div>
          </div>

          {/* OBSERVAÇÃO */}
          {pedido.detalhes && (
            <>
              <div style={{ borderTop: "1px dashed #e2e5dc", margin: "20px 0" }} />
              <div>
                <span style={{ color: "#7a7a72", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
                  OBSERVAÇÃO
                </span>
                <p style={{ margin: "8px 0 0", fontSize: 14, color: "#2f2a26", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                  {pedido.detalhes}
                </p>
              </div>
            </>
          )}

        </div>
      </div>
    </main>
  );
}