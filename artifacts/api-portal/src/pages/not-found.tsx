import { AlertCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="page" style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "calc(100vh - 160px)" }}>
      <div className="card" style={{ maxWidth: 420, width: "100%" }}>
        <div className="card-body" style={{ textAlign: "center", padding: "40px 32px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 16 }}>
            <AlertCircle size={28} style={{ color: "var(--red)", flexShrink: 0 }} />
            <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text)", letterSpacing: "-0.02em" }}>404 Page Not Found</h1>
          </div>
          <p style={{ fontSize: 14, color: "var(--text-2)", lineHeight: 1.6 }}>
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>
      </div>
    </div>
  );
}
