import { useState } from "react";
import { Cpu } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";
import { OPENAI_MODELS, ANTHROPIC_MODELS } from "../constants/models";

function ModelChip({ id, provider, tooltip }: { id: string; provider: "openai" | "anthropic"; tooltip: string }) {
  const [showTip, setShowTip] = useState(false);

  return (
    <div
      className={`model-chip ${provider}`}
      style={{ position: "relative", transform: showTip ? "scale(1.02)" : "scale(1)", transition: "transform 0.15s, box-shadow 0.15s" }}
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
      title={tooltip}
    >
      <span className="model-nm">{id}</span>
      <span className={`model-tag tag-${provider}`}>{provider === "openai" ? "OAI" : "ANT"}</span>
      {showTip && (
        <div className="model-tooltip" role="tooltip">
          {tooltip}
        </div>
      )}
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
        </div>
        <div className="card-body" aria-labelledby="models-title">
          <div className="model-section">
            <div className="model-group-label label-openai">{t.models.openai}</div>
            <div className="model-grid">
              {OPENAI_MODELS.map((id) => (
                <ModelChip
                  key={id}
                  id={id}
                  provider="openai"
                  tooltip={t.models.tooltips[id] ?? id}
                />
              ))}
            </div>
          </div>
          <div className="model-section">
            <div className="model-group-label label-anthropic">{t.models.anthropic}</div>
            <div className="model-grid">
              {ANTHROPIC_MODELS.map((id) => (
                <ModelChip
                  key={id}
                  id={id}
                  provider="anthropic"
                  tooltip={t.models.tooltips[id] ?? id}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
