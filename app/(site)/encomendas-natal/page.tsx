"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const HORARIOS_RETIRADA = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
  "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00",
];

const DESCRICAO_PADRAO =
  "Cada arranjo é criado com o mesmo cuidado, flores selecionadas, tons que remetem à magia do Natal e um acabamento elegante. Escolha o tamanho ideal para a sua ceia, a sua mesa ou para presentear alguém especial.";

export default function EncomendasNatalPage() {
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [dataEvento, setDataEvento] = useState("");
  const [horarioRetirada, setHorarioRetirada] = useState("");
  const [tamanho, setTamanho] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function selecionarTamanho(tamanhoSelecionado: string) {
    setTamanho(tamanhoSelecionado);
    const formElement = document.getElementById("formulario-encomenda");
    if (formElement) formElement.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function irParaPagamento(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);

    let valorBase = 0;
    if (tamanho.includes("PP")) valorBase = 160;
    else if (tamanho.includes("Pequeno")) valorBase = 250;
    else if (tamanho.includes("Médio")) valorBase = 360;
    else if (tamanho.includes("Grande")) valorBase = 450;

    const dadosPedido = {
      nome,
      dataEvento,
      horarioRetirada,
      tamanho,
      detalhes: DESCRICAO_PADRAO,
      valor: valorBase,
    };

    localStorage.setItem("flower-natal-pedido", JSON.stringify(dadosPedido));

    try {
      const { data: inserted, error } = await supabase
        .from("christmas_quotes")
        .insert([{
          nome: nome,
          data_evento: dataEvento,
          tipo_arranjo: "Retirada na loja",
          tamanho: tamanho,
          detalhes: DESCRICAO_PADRAO,
          valor: valorBase,
          payment_status: "pendente",
          payment_method: "pix"
        }])
        .select()
        .single();

      if (error || !inserted) {
        console.error("Erro ao salvar pedido:", error);
        alert("Houve um erro ao registrar seu pedido. Tente novamente.");
        setIsLoading(false);
        return;
      }

      localStorage.setItem("flower-natal-order-id", String(inserted.id));

      router.push("/encomendas-natal/pagamento");
    } catch (err) {
      console.error("Erro inesperado:", err);
      alert("Ocorreu um erro. Tente novamente.");
      setIsLoading(false);
    }
  }

  return (
    <main style={{ background: "#f7f8f4", minHeight: "100vh", paddingBottom: "80px" }}>
      
      {/* CABEÇALHO */}
      <section style={{ background: "#4A0E17", padding: "100px 20px", textAlign: "center" }}>
        <span className="eyebrow" style={{ color: "#b88a44", letterSpacing: "0.2em" }}>ENCOMENDAS ESPECIAIS</span>
        <h1 style={{ fontFamily: "var(--serif)", color: "#fff", fontSize: "clamp(42px, 6vw, 72px)", margin: "10px 0" }}>
          Arranjos para o <em style={{ color: "#b88a44", fontStyle: "italic" }}>Final de Ano.</em>
        </h1>
      </section>

      {/* CARDS DE TAMANHOS */}
      <section style={{ maxWidth: "1100px", margin: "-40px auto 40px", padding: "0 20px", position: "relative", zIndex: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
          {[
            { nome: "PP", hastes: "15 hastes", preco: "R$ 160,00" },
            { nome: "Pequeno", hastes: "25 hastes", preco: "R$ 250,00" },
            { nome: "Médio", hastes: "35 hastes", preco: "R$ 360,00" },
            { nome: "Grande", hastes: "45 hastes", preco: "R$ 450,00" }
          ].map((opcao) => (
            <div key={opcao.nome} onClick={() => selecionarTamanho(opcao.nome)}
              style={{ background: "#fff", padding: "30px 20px", borderRadius: 8, boxShadow: "0 10px 30px rgba(0,0,0,0.08)", textAlign: "center", cursor: "pointer", border: tamanho === opcao.nome ? "2px solid #b88a44" : "2px solid transparent", transition: "all 0.2s ease" }}>
              <h3 style={{ fontFamily: "var(--serif)", color: "#1e3a29", fontSize: 24, margin: "0 0 5px 0" }}>{opcao.nome}</h3>
              <p style={{ color: "#7a7a72", fontSize: 13, margin: "0 0 15px 0", fontWeight: 600 }}>{opcao.hastes}</p>
              <div style={{ color: "#b88a44", fontSize: 20, fontWeight: 700 }}>{opcao.preco}</div>
            </div>
          ))}
        </div>
      </section>

      {/* IMAGEM DE DEMONSTRAÇÃO + DESCRIÇÃO */}
      <section style={{ maxWidth: "1100px", margin: "0 auto 40px", padding: "0 20px", position: "relative", zIndex: 10 }}>
        <div style={{
          background: "#fff",
          borderRadius: 8,
          overflow: "hidden",
          boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        }}>
          <div style={{ minHeight: 260, background: `url('https://stqpsaaxejtjhkbyapys.supabase.co/storage/v1/object/public/banners/arranjonatal.jpeg') center/cover` }} />

          <div style={{ padding: "32px 28px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <span style={{ color: "#b88a44", fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", marginBottom: 10 }}>
              Padrão Natalino
            </span>
            <h3 style={{ fontFamily: "var(--serif)", color: "#1e3a29", fontSize: 26, margin: "0 0 12px" }}>
               A magia do Natal em forma de flores
            </h3>
            <p style={{ color: "#7a7a72", fontSize: 14, lineHeight: 1.7, margin: 0 }}>
              {DESCRICAO_PADRAO}
            </p>
          </div>
        </div>
      </section>

      {/* FORMULÁRIO */}
      <section id="formulario-encomenda" style={{ maxWidth: "800px", margin: "0 auto", padding: "0 20px", position: "relative", zIndex: 10 }}>
        <div style={{ background: "#fff", padding: "40px", borderRadius: 8, boxShadow: "0 20px 60px rgba(0,0,0,0.05)" }}>
          
          <div style={{ textAlign: "center", marginBottom: 30 }}>
            <h2 style={{ fontFamily: "var(--serif)", color: "#1e3a29", fontSize: 32 }}>Faça sua encomenda</h2>
            <p style={{ color: "#7a7a72", fontSize: 14 }}>Preencha os dados abaixo para ir para o pagamento.</p>
          </div>

          <form onSubmit={irParaPagamento} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            
            <label style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13, fontWeight: 600, color: "#3f493b" }}>
              Seu Nome Completo
              <input type="text" required value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Maria Silva" style={{ padding: "14px", borderRadius: 4, border: "1px solid #d1d5db" }} />
            </label>

            <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
              <label style={{ flex: 1, minWidth: 200, display: "flex", flexDirection: "column", gap: 8, fontSize: 13, fontWeight: 600, color: "#3f493b" }}>
                Data da Retirada (20/12 a 30/12)
                <input
                  type="date"
                  required
                  min="2026-12-20"
                  max="2026-12-30"
                  value={dataEvento}
                  onChange={(e) => setDataEvento(e.target.value)}
                  style={{ padding: "14px", borderRadius: 4, border: "1px solid #d1d5db" }}
                />
              </label>

              <label style={{ flex: 1, minWidth: 200, display: "flex", flexDirection: "column", gap: 8, fontSize: 13, fontWeight: 600, color: "#3f493b" }}>
                Horário da Retirada
                <select
                  required
                  value={horarioRetirada}
                  onChange={(e) => setHorarioRetirada(e.target.value)}
                  style={{ padding: "14px", borderRadius: 4, border: "1px solid #d1d5db", background: "#fff" }}
                >
                  <option value="" disabled>Selecione o horário...</option>
                  {HORARIOS_RETIRADA.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </label>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 13, fontWeight: 600, color: "#3f493b" }}>
              Tamanho / Hastes
              <select required value={tamanho} onChange={(e) => setTamanho(e.target.value)} style={{ padding: "14px", borderRadius: 4, border: "1px solid #d1d5db", background: "#fff" }}>
                <option value="" disabled>Selecione...</option>
                <option value="PP (15 hastes)">PP (15 hastes) — R$ 160,00</option>
                <option value="Pequeno (25 hastes)">Pequeno (25 hastes) — R$ 250,00</option>
                <option value="Médio (35 hastes)">Médio (35 hastes) — R$ 360,00</option>
                <option value="Grande (45 hastes)">Grande (45 hastes) — R$ 450,00</option>
              </select>
            </label>

            <div style={{ padding: "16px", background: "#fdf3f3", border: "1px solid #f5c2c7", borderRadius: 6, color: "#7a1e1e", fontSize: 13, textAlign: "center" }}>
              📍 <strong>Retirada exclusiva na loja</strong> — os arranjos de Natal são feitos sob encomenda e retirados no ateliê.
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              style={{ 
                marginTop: 10, 
                padding: "16px", 
                background: isLoading ? "#d1d5db" : "#b88a44", 
                color: "#fff", 
                border: 0, 
                borderRadius: 4, 
                fontSize: 13, 
                fontWeight: 700, 
                letterSpacing: "0.1em", 
                textTransform: "uppercase", 
                cursor: isLoading ? "wait" : "pointer", 
                transition: "background 0.2s" 
              }} 
              onMouseEnter={(e) => !isLoading && (e.currentTarget.style.background = "#9a7133")} 
              onMouseLeave={(e) => !isLoading && (e.currentTarget.style.background = "#b88a44")}
            >
              {isLoading ? "Processando..." : "Continuar para o Pagamento"}
            </button>

          </form>
        </div>
      </section>
    </main>
  );
}