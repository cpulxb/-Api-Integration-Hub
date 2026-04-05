import { useState, useRef } from "react";
import { Send, Eye, EyeOff, Zap } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";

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
      "x-ai/grok-3",
      "x-ai/grok-3-mini",
      "meta-llama/llama-4-maverick",
      "meta-llama/llama-4-scout",
      "deepseek/deepseek-chat-v3-0324",
      "deepseek/deepseek-r1",
      "mistralai/mistral-large-2411",
      "qwen/qwen3-235b-a22b",
      "microsoft/phi-4-multimodal-instruct",
    ],
  },
];

export function ApiPlayground() {
  const { t, apiKey, setApiKey } = useApp();
  const { ref, inView } = useInView();

  const [showKey, setShowKey] = useState(false);
  const [model, setModel] = useState("gpt-4.1-mini");
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState<number | null>(null);
  const [tokens, setTokens] = useState<{ input: number; output: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleSend = async () => {
    if (!apiKey || !message.trim()) return;
    setLoading(true);
    setResponse("");
    setElapsed(null);
    setTokens(null);
    const start = Date.now();

    abortRef.current = new AbortController();

    try {
      const res = await fetch("/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: message }],
          stream: true,
        }),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: { message: res.statusText } }));
        setResponse(`${t.playground.errorPrefix}${err?.error?.message ?? res.statusText}`);
        return;
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let inputTok = 0;
      let outputTok = 0;
      let fullText = "";

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        const lines = text.split("\n");
        for (const line of lines) {
          if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
          try {
            const data = JSON.parse(line.slice(6));
            const content = data.choices?.[0]?.delta?.content;
            if (content) {
              fullText += content;
              setResponse(fullText);
              outputTok++;
            }
            if (data.usage) {
              inputTok = data.usage.prompt_tokens ?? 0;
              outputTok = data.usage.completion_tokens ?? outputTok;
            }
          } catch { /* ignore partial json */ }
        }
      }

      setElapsed(Date.now() - start);
      setTokens({ input: inputTok, output: outputTok });
    } catch (err: unknown) {
      if ((err as { name?: string })?.name !== "AbortError") {
        setResponse(`${t.playground.errorPrefix}${(err as Error).message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "var(--accent-bg)", border: "1px solid var(--accent-border)" }}>
            <Zap size={16} style={{ color: "var(--accent)" }} strokeWidth={2} />
          </div>
          <span className="card-title" id="playground-title">{t.playground.title}</span>
        </div>
        <div className="card-body" aria-labelledby="playground-title">
          <div style={{ marginBottom: 14 }}>
            <label htmlFor="pg-apikey" className="field-label">{t.playground.apiKeyLabel}</label>
            <div style={{ position: "relative" }}>
              <input
                id="pg-apikey"
                type={showKey ? "text" : "password"}
                className="field-input"
                placeholder={t.playground.apiKeyPlaceholder}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                autoComplete="off"
                spellCheck={false}
              />
              <button
                className="field-eye"
                onClick={() => setShowKey((s) => !s)}
                aria-label={showKey ? "隐藏 API Key" : "显示 API Key"}
                type="button"
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "240px 1fr", gap: 12, marginBottom: 14 }}>
            <div>
              <label htmlFor="pg-model" className="field-label">{t.playground.modelLabel}</label>
              <select
                id="pg-model"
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
              <label htmlFor="pg-message" className="field-label">{t.playground.messageLabel}</label>
              <textarea
                id="pg-message"
                className="field-input"
                style={{ height: 38, resize: "none", fontFamily: "inherit" }}
                placeholder={t.playground.messagePlaceholder}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && apiKey && message.trim()) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
            </div>
          </div>

          <button
            className="send-btn"
            onClick={handleSend}
            disabled={!apiKey || !message.trim() || loading}
            aria-label={!apiKey ? t.playground.noKey : t.playground.send}
            title={!apiKey ? t.playground.noKey : ""}
          >
            <Send size={14} strokeWidth={2} />
            {loading ? t.playground.sending : t.playground.send}
          </button>

          <div style={{ marginTop: 14 }}>
            <label className="field-label">{t.playground.responseLabel}</label>
            <div
              className="playground-response"
              role="status"
              aria-live="polite"
              aria-label={t.playground.responseLabel}
            >
              {response || <span style={{ color: "var(--text-3)" }}>{t.playground.responsePlaceholder}</span>}
            </div>
          </div>

          {(elapsed !== null || tokens !== null) && (
            <div className="playground-meta">
              {elapsed !== null && (
                <span>{t.playground.time}: <strong>{elapsed}{t.playground.ms}</strong></span>
              )}
              {tokens !== null && (
                <>
                  <span>{t.playground.inputTokens}: <strong>{tokens.input}</strong></span>
                  <span>{t.playground.outputTokens}: <strong>{tokens.output}</strong></span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
