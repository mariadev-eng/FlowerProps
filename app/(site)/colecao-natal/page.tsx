import Link from "next/link";
import Snow from "../../components/Snow"; // 👈 Importando a neve

export default function ColecaoNatalPage() {
  return (
    <main style={{ 
      background: "#f9f6f0", // Cor de fundo bege/creme igual ao print
      minHeight: "100vh", 
      display: "flex", 
      flexDirection: "column",
      position: "relative" // Necessário para a neve ficar por cima
    }}>
      
      {/* Componente de Neve */}
      <Snow />

      <section 
        style={{ 
          flex: 1, 
          display: "flex", 
          flexDirection: "column", 
          alignItems: "center", 
          justifyContent: "center", 
          padding: "100px 20px",
          textAlign: "center",
          position: "relative",
          zIndex: 10 // Garante que o texto fique acima da neve
        }}
      >
        <span className="eyebrow" style={{ color: "#b88a44", letterSpacing: "0.2em", fontWeight: 600 }}>
          ESPÍRITO DE NATAL
        </span>
        
        <h1 style={{ 
          fontFamily: "var(--serif)", 
          color: "#1e3a29", 
          fontSize: "clamp(42px, 6vw, 64px)", 
          margin: "16px 0 24px",
          lineHeight: 1.1,
          fontWeight: 500
        }}>
          O Natal merece flores.<br />
          E o seu amor merece a Flower.
        </h1>
        
        <p style={{ 
          color: "#7a7a72", 
          maxWidth: "560px", 
          margin: "0 auto 40px", 
          fontSize: "15px", 
          lineHeight: 1.8 
        }}>
          Estamos preparando uma curadoria especial de presentes, velas e arranjos exclusivos para iluminar o seu fim de ano.
        </p>

        {/* Botão Dourado Vazado (Outline) */}
        <Link 
          href="/encomendas-natal" 
          className="button" 
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px 32px",
            background: "transparent",
            border: "1px solid #b88a44",
            color: "#b88a44",
            fontSize: "11px",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            textDecoration: "none",
            transition: "all 0.3s ease"
          }}
        >
          Encomendar Arranjo de Natal
        </Link>
      </section>

    </main>
  );
}