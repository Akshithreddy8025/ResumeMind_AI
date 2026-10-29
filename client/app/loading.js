export default function Loading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "#050816",
        color: "#ffffff",
        fontFamily: "inherit",
        gap: "16px",
      }}
    >
      <div
        style={{
          width: "52px",
          height: "52px",
          borderRadius: "14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #3B82F6, #7C3AED)",
          fontSize: "18px",
          fontWeight: 800,
          boxShadow: "0 10px 30px rgba(59, 130, 246, 0.25)",
        }}
      >
        RM
      </div>

      <div
        style={{
          fontSize: "20px",
          fontWeight: 700,
          letterSpacing: "-0.02em",
        }}
      >
        ResumeMind AI
      </div>

      <div
        style={{
          fontSize: "14px",
          color: "#94A3B8",
          fontWeight: 500,
        }}
      >
        Loading your workspace...
      </div>
    </div>
  );
}