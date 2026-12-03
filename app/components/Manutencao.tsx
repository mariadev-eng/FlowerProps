export default function Manutencao() {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      background: "#f9f6f0",
      textAlign: "center",
      padding: "20px"
    }}>
      <img 
        src="/images/logonova.png" 
        alt="Flower" 
        style={{ height: "100px", marginBottom: "40px" }} 
      />
      <h1 style={{ 
        fontFamily: "var(--serif)", 
        color: "#1e3a29", 
        fontSize: "clamp(32px, 5vw, 48px)",
        marginBottom: "20px"
      }}>
        Estamos preparando algo especial.
      </h1>
      <p style={{ 
        color: "#7a7a72", 
        fontSize: "15px", 
        maxWidth: "400px",
        lineHeight: "1.6"
      }}>
        Nosso site está em manutenção para melhorar a sua experiência. Voltaremos em breve com novidades incríveis!
      </p>
      <div style={{ marginTop: "30px", fontSize: "24px" }}>🌿</div>
    </div>
  );
}