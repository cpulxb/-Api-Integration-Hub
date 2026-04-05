import { useState } from "react";
import { Calculator } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";
import { MODEL_PRICING } from "../constants/pricing";

const MODEL_GROUPS = [
  {
    label: "OpenAI",
    models: ["gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3"],
  },
  {
    label: "Anthropic",
    models: ["claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5"],
  },
  {
    label: "Google Gemini",
    models: ["gemini-3.1-pro-preview", "gemini-3-flash-preview", "gemini-2.5-pro", "gemini-2.5-flash"],
  },
  {
    label: "OpenRouter",
    models: [
      "x-ai/grok-4.2", "x-ai/grok-3", "x-ai/grok-3-mini",
      "zhipu-ai/glm-5",
      "meta-llama/llama-4-maverick", "meta-llama/llama-4-scout",
      "deepseek/deepseek-chat", "deepseek/deepseek-r1",
      "mistralai/mistral-large", "qwen/qwen-2.5-72b-instruct", "microsoft/phi-4",
    ],
  },
];

export function CostCalculator() {
  const { t } = useApp();
  const { ref, inView } = useInView();

  const [model, setModel] = useState("gpt-5-mini");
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
