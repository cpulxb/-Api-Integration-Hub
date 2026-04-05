import { useState } from "react";
import { Calculator } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";
import { MODEL_PRICING } from "../constants/pricing";

const MODEL_GROUPS = [
  {
    label: "OpenAI",
    models: ["gpt-4.1", "gpt-4.1-mini", "gpt-4.1-nano", "gpt-4o", "gpt-4o-mini", "o4-mini", "o3", "o3-mini"],
  },
  {
    label: "Anthropic",
    models: ["claude-3-7-sonnet-20250219", "claude-3-5-sonnet-20241022", "claude-3-5-haiku-20241022", "claude-3-opus-20240229"],
  },
  {
    label: "Google Gemini",
    models: ["gemini-2.5-pro-preview-05-06", "gemini-2.5-flash-preview-05-20", "gemini-2.0-flash", "gemini-2.0-flash-lite"],
  },
  {
    label: "OpenRouter",
    models: [
      "x-ai/grok-3", "x-ai/grok-3-mini",
      "meta-llama/llama-4-maverick", "meta-llama/llama-4-scout",
      "deepseek/deepseek-chat-v3-0324", "deepseek/deepseek-r1",
      "mistralai/mistral-large-2411", "qwen/qwen3-235b-a22b", "microsoft/phi-4-multimodal-instruct",
    ],
  },
];

export function CostCalculator() {
  const { t } = useApp();
  const { ref, inView } = useInView();

  const [model, setModel] = useState("gpt-4.1-mini");
  const [dailyCalls, setDailyCalls] = useState(100);
  const [inputTokens, setInputTokens] = useState(500);
  const [outputTokens, setOutputTokens] = useState(500);

  const pricing = MODEL_PRICING[model];
  const monthlyInput = (dailyCalls * inputTokens * 30 / 1_000_000) * (pricing?.inputPer1M ?? 0);
  const monthlyOutput = (dailyCalls * outputTokens * 30 / 1_000_000) * (pricing?.outputPer1M ?? 0);
  const monthlyCost = monthlyInput + monthlyOutput;

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "var(--green-bg)", border: "1px solid var(--green-border)" }}>
            <Calculator size={16} style={{ color: "var(--green)" }} strokeWidth={2} />
          </div>
          <span className="card-title" id="calc-title">{t.calculator.title}</span>
        </div>
        <div className="card-body" aria-labelledby="calc-title">
          <div className="calc-grid">
            <div>
              <label htmlFor="calc-model" className="field-label">{t.calculator.model}</label>
              <select
                id="calc-model"
                className="field-input"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                {MODEL_GROUPS.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.models.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="calc-calls" className="field-label">{t.calculator.dailyCalls}</label>
              <input
                id="calc-calls"
                type="number"
                min={1}
                className="field-input"
                value={dailyCalls}
                onChange={(e) => setDailyCalls(Math.max(1, Number(e.target.value)))}
              />
            </div>
            <div>
              <label htmlFor="calc-input-tok" className="field-label">{t.calculator.avgInputTokens}</label>
              <input
                id="calc-input-tok"
                type="number"
                min={1}
                className="field-input"
                value={inputTokens}
                onChange={(e) => setInputTokens(Math.max(1, Number(e.target.value)))}
              />
            </div>
            <div>
              <label htmlFor="calc-output-tok" className="field-label">{t.calculator.avgOutputTokens}</label>
              <input
                id="calc-output-tok"
                type="number"
                min={1}
                className="field-input"
                value={outputTokens}
                onChange={(e) => setOutputTokens(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>

          <div className="calc-result">
            <div className="calc-result-label">{t.calculator.monthly}</div>
            <div className="calc-result-amount">
              ${monthlyCost.toFixed(2)}
              <span className="calc-result-currency">{t.calculator.usd}</span>
            </div>
            <div className="calc-result-breakdown">
              <span>Input: ${monthlyInput.toFixed(2)}</span>
              <span style={{ color: "var(--border)" }}>·</span>
              <span>Output: ${monthlyOutput.toFixed(2)}</span>
            </div>
            <div className="calc-disclaimer">{t.calculator.disclaimer}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
