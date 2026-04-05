import { useEffect, useState, useRef } from "react";
import { useApp } from "../contexts/AppContext";
import { X, Clock, Activity, Server } from "lucide-react";

interface StatsData {
  uptime: number;
  requestCount: number;
  models: { id: string; available: boolean }[];
}

interface StatusPanelProps {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
}

function formatUptime(seconds: number, t: ReturnType<typeof useApp>["t"]) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const parts = [];
  if (d > 0) parts.push(`${d}${t.status.days}`);
  if (h > 0) parts.push(`${h}${t.status.hours}`);
  parts.push(`${m}${t.status.minutes}`);
  return parts.join(" ");
}

export function StatusPanel({ open, onClose, anchorRef }: StatusPanelProps) {
  const { t } = useApp();
  const [stats, setStats] = useState<StatsData | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const load = () =>
      fetch("/api/stats")
        .then((r) => r.json())
        .then(setStats)
        .catch(() => {});
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target as Node) &&
        anchorRef.current && !anchorRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open, onClose, anchorRef]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className="status-panel"
      role="dialog"
      aria-label={t.status.title}
    >
      <div className="status-panel-head">
        <span style={{ fontWeight: 700, fontSize: 14, color: "var(--text)" }}>{t.status.title}</span>
        <button className="theme-btn" onClick={onClose} aria-label={t.status.close}>
          <X size={14} />
        </button>
      </div>
      {stats ? (
        <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="status-panel-row">
            <Clock size={14} style={{ color: "var(--accent)" }} />
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>{t.status.uptime}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginLeft: "auto" }}>
              {formatUptime(stats.uptime, t)}
            </span>
          </div>
          <div className="status-panel-row">
            <Activity size={14} style={{ color: "var(--green)" }} />
            <span style={{ fontSize: 12, color: "var(--text-2)" }}>{t.status.requests}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text)", marginLeft: "auto" }}>
              {stats.requestCount.toLocaleString()}
            </span>
          </div>
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <Server size={13} style={{ color: "var(--text-3)" }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {t.status.models}
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {stats.models.map((m) => (
                <div key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontFamily: "monospace", fontSize: 11, color: "var(--text-2)" }}>{m.id}</span>
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    fontSize: 10, fontWeight: 600,
                    color: m.available ? "var(--green)" : "var(--red)",
                  }}>
                    <span style={{
                      width: 6, height: 6, borderRadius: "50%",
                      background: m.available ? "var(--green)" : "var(--red)",
                    }} />
                    {m.available ? t.status.available : t.status.unavailable}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ padding: "20px 16px", textAlign: "center", fontSize: 13, color: "var(--text-3)" }}>
          Loading…
        </div>
      )}
    </div>
  );
}
