import { Link } from "wouter";
import { ArrowRight, Layers, Zap, ArrowLeftRight, Wrench, Radio } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { ConnectionDetails } from "../components/ConnectionDetails";
import { useInView } from "../hooks/useInView";
import { useCountUp } from "../hooks/useCountUp";

export default function Landing() {
  const { t } = useApp();
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const { ref: heroRef, inView: heroInView } = useInView();
  const { ref: featRef, inView: featInView } = useInView();
  const modelCount = useCountUp(18, 1200, heroInView);

  return (
    <div className="page">
      {/* Hero */}
      <section ref={heroRef} className="hero-section">
        <div className="hero-orb" aria-hidden="true" />
        <div
          className="hero-content"
          style={{
            opacity: heroInView ? 1 : 0,
            transform: heroInView ? "translateY(0)" : "translateY(24px)",
            transition: "opacity 0.6s cubic-bezier(.16,1,.3,1), transform 0.6s cubic-bezier(.16,1,.3,1)",
          }}
        >
          <div className="hero-badge">
            <Zap size={12} fill="currentColor" />
            {t.hero.badge}
          </div>
          <h1 className="hero-h1">
            {t.hero.title}{" "}
            <span className="hero-gradient-text">{t.hero.titleAccent}</span>
          </h1>
          <p className="hero-sub">{t.hero.subtitle}</p>
          <div className="hero-ctas">
            <Link href="/playground" className="hero-cta hero-cta--primary">
              {t.hero.ctaStart}
              <ArrowRight size={16} />
            </Link>
            <Link href="/docs" className="hero-cta hero-cta--secondary">
              {t.hero.ctaDocs}
              <ArrowRight size={16} />
            </Link>
          </div>
          <div className="hero-stats-inline">
            <span>
              <strong>{modelCount}+</strong> {t.hero.statsModels}
            </span>
            <span className="hero-stats-dot" aria-hidden="true">&middot;</span>
            <span>
              <strong>4</strong> {t.hero.statsProtocols}
            </span>
            <span className="hero-stats-dot" aria-hidden="true">&middot;</span>
            <span>
              <strong>99.9%</strong> {t.hero.statsAvailability}
            </span>
          </div>
        </div>
      </section>

      <section
        className="providers-section"
        aria-label="Supported Providers"
        style={{
          opacity: heroInView ? 1 : 0,
          transform: heroInView ? "translateY(0)" : "translateY(16px)",
          transition: "opacity 0.6s 0.2s cubic-bezier(.16,1,.3,1), transform 0.6s 0.2s cubic-bezier(.16,1,.3,1)",
        }}
      >
        <div className="providers-grid">
          {[
            { name: "OpenAI", color: "#10a37f" },
            { name: "Anthropic", color: "#d97706" },
            { name: "Google Gemini", color: "#4285f4" },
            { name: "OpenRouter", color: "#8b5cf6" },
          ].map((p) => (
            <div key={p.name} className="provider-badge">
              <div
                className="provider-icon"
                style={{
                  background: `${p.color}18`,
                  color: p.color,
                  border: `1px solid ${p.color}30`,
                }}
              >
                <Layers size={16} />
              </div>
              <span>{p.name}</span>
            </div>
          ))}
        </div>
      </section>

      <ConnectionDetails baseUrl={baseUrl} />

      <section ref={featRef} className="features-section" aria-label="Features">
        <div className="features-grid">
          {[
            {
              icon: <ArrowLeftRight size={20} />,
              title: t.features.dualProtocol,
              desc: t.features.dualProtocolDesc,
              color: "var(--accent)",
            },
            {
              icon: <Radio size={20} />,
              title: t.features.streaming,
              desc: t.features.streamingDesc,
              color: "var(--green)",
            },
            {
              icon: <Wrench size={20} />,
              title: t.features.toolCalling,
              desc: t.features.toolCallingDesc,
              color: "var(--orange)",
            },
          ].map((f, i) => (
            <div
              key={i}
              className="feature-card"
              style={{
                opacity: featInView ? 1 : 0,
                transform: featInView ? "translateY(0)" : "translateY(20px)",
                transition: `opacity 0.5s ${i * 0.1}s cubic-bezier(.16,1,.3,1), transform 0.5s ${i * 0.1}s cubic-bezier(.16,1,.3,1)`,
              }}
            >
              <div
                className="feature-icon"
                style={{
                  color: f.color,
                  background: `color-mix(in srgb, ${f.color} 10%, transparent)`,
                }}
              >
                {f.icon}
              </div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
