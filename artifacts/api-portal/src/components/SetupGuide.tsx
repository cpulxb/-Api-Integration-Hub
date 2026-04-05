import { BookOpen } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";

export function SetupGuide() {
  const { t } = useApp();
  const { ref, inView } = useInView();

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "var(--orange-bg)", border: "1px solid var(--orange-border)" }}>
            <BookOpen size={16} style={{ color: "var(--orange)" }} strokeWidth={2} />
          </div>
          <span className="card-title" id="setup-title">{t.setup.title}</span>
        </div>
        <div className="card-body" aria-labelledby="setup-title">
          <div className="steps">
            {t.setup.steps.map((step, i) => (
              <div key={i} className="step">
                <div
                  className="step-n"
                  aria-label={`${t.setup.stepLabel} ${i + 1}`}
                  style={{
                    background: `linear-gradient(135deg, #a78bfa, #38bdf8)`,
                    color: "white",
                    border: "none",
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  {i + 1}
                </div>
                <div className="step-info">
                  <div className="step-title">{step.title}</div>
                  <div className="step-desc">{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
