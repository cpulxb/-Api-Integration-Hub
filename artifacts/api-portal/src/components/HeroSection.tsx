import { useEffect, useState } from "react";
import { Zap, Layers, ArrowLeftRight } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";
import { useCountUp } from "../hooks/useCountUp";

function StatCard({
  value,
  label,
  icon,
  color,
  delay = 0,
  inView,
}: {
  value: number | string;
  label: string;
  icon: React.ReactNode;
  color: string;
  delay?: number;
  inView: boolean;
}) {
  const isNum = typeof value === "number";
  const counted = useCountUp(isNum ? value : 0, 1200, inView);

  return (
    <div
      className="stat fade-in-up"
      style={{
        transitionDelay: `${delay}ms`,
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0)" : "translateY(20px)",
      }}
    >
      <div
        style={{
          width: 44, height: 44, borderRadius: "50%",
          background: color,
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 12px",
          boxShadow: `0 4px 12px ${color.includes("5b6cff") ? "rgba(91,108,255,0.35)" : color.includes("22c55e") ? "rgba(34,197,94,0.35)" : "rgba(249,115,22,0.35)"}`,
        }}
      >
        {icon}
      </div>
      <div className="stat-n" style={{ color: color.includes("gradient") ? undefined : "var(--text)" }}>
        {isNum ? counted : value}
      </div>
      <div className="stat-l">{label}</div>
    </div>
  );
}

export function HeroSection() {
  const { t } = useApp();
  const { ref, inView } = useInView();
  const [modelCount, setModelCount] = useState(21);
  const [providerCount, setProviderCount] = useState(4);

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => r.json())
      .then((data) => {
        if (data.models?.length) setModelCount(data.models.length);
        const providers = new Set(data.models.map((m: { provider: string }) => m.provider));
        if (providers.size > 0) setProviderCount(providers.size);
      })
      .catch(() => {});
  }, []);

  return (
    <div ref={ref}>
      <div
        className="hero fade-in-up"
        style={{ opacity: inView ? 1 : 0, transform: inView ? "translateY(0)" : "translateY(24px)", transition: "opacity 0.5s ease, transform 0.5s ease" }}
      >
        <div className="hero-badge">
          <Zap size={11} fill="currentColor" />
          {t.hero.badge}
        </div>
        <h1 className="hero-h1">
          {t.hero.title} <span>{t.hero.titleAccent}</span>{t.hero.title2 ? ` ${t.hero.title2}` : ""}
        </h1>
        <p className="hero-sub">{t.hero.subtitle}</p>
      </div>

      <div className="stats">
        <StatCard
          value={modelCount}
          label={t.hero.statsModels}
          icon={<Layers size={22} color="white" strokeWidth={1.8} />}
          color="linear-gradient(135deg, #5b6cff, #8b5cf6)"
          delay={0}
          inView={inView}
        />
        <StatCard
          value={providerCount}
          label={t.hero.statsProtocols}
          icon={<ArrowLeftRight size={22} color="white" strokeWidth={1.8} />}
          color="linear-gradient(135deg, #0ea5e9, #38bdf8)"
          delay={80}
          inView={inView}
        />
        <StatCard
          value={"∞"}
          label={t.hero.statsConcurrent}
          icon={<Zap size={22} color="white" strokeWidth={1.8} />}
          color="linear-gradient(135deg, #f97316, #fb923c)"
          delay={160}
          inView={inView}
        />
      </div>
    </div>
  );
}
