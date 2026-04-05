import { useState } from "react";
import { Cpu } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";
import { OPENAI_MODELS, ANTHROPIC_MODELS, GEMINI_MODELS, OPENROUTER_MODELS } from "../constants/models";

type Provider = "openai" | "anthropic" | "gemini" | "openrouter";

function ModelChip({ id, provider, tooltip }: { id: string; provider: Provider; tooltip: string }) {
  const [showTip, setShowTip] = useState(false);
  return (
    <div
      className={`model-chip ${provider}`}
      style={{
        position: "relative",
        transform: showTip ? "scale(1.02)" : "scale(1)",
        transition: "transform 0.15s, box-shadow 0.15s",
      }}
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
      title={tooltip}
    >
      <span className="model-nm">{id}</span>
      <span className={`model-tag tag-${provider}`}>
        {provider === "openai" ? "OAI" : provider === "anthropic" ? "ANT" : provider === "gemini" ? "GEM" : "OR"}
      </span>
      {showTip && (
        <div className="model-tooltip" role="tooltip">{tooltip}</div>
      )}
    </div>
  );
}

function ModelGroup({
  label,
  labelClass,
  models,
  provider,
  tooltips,
}: {
  label: string;
  labelClass: string;
  models: readonly string[];
  provider: Provider;
  tooltips: Record<string, string>;
}) {
  return (
    <div className="model-section">
      <div className={`model-group-label ${labelClass}`}>{label}</div>
      <div className="model-grid">
        {models.map((id) => (
          <ModelChip key={id} id={id} provider={provider} tooltip={tooltips[id] ?? id} />
        ))}
      </div>
    </div>
  );
}

export function ModelList() {
  const { t } = useApp();
  const { ref, inView } = useInView();

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "var(--orange-bg)", border: "1px solid var(--orange-border)" }}>
            <Cpu size={16} style={{ color: "var(--orange)" }} strokeWidth={2} />
          </div>
          <span className="card-title" id="models-title">{t.models.title}</span>
          <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>
            {OPENAI_MODELS.length + ANTHROPIC_MODELS.length + GEMINI_MODELS.length + OPENROUTER_MODELS.length} {t.models.count}
          </span>
        </div>
        <div className="card-body" aria-labelledby="models-title">
          <ModelGroup
            label={t.models.openai}
            labelClass="label-openai"
            models={OPENAI_MODELS}
            provider="openai"
            tooltips={t.models.tooltips}
          />
          <ModelGroup
            label={t.models.anthropic}
            labelClass="label-anthropic"
            models={ANTHROPIC_MODELS}
            provider="anthropic"
            tooltips={t.models.tooltips}
          />
          <ModelGroup
            label={t.models.gemini}
            labelClass="label-gemini"
            models={GEMINI_MODELS}
            provider="gemini"
            tooltips={t.models.tooltips}
          />
          <ModelGroup
            label={t.models.openrouter}
            labelClass="label-openrouter"
            models={OPENROUTER_MODELS}
            provider="openrouter"
            tooltips={t.models.tooltips}
          />
        </div>
      </div>
    </div>
  );
}
