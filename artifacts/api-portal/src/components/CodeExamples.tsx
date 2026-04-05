import { useState } from "react";
import { Terminal } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useCopy } from "../hooks/useCopy";
import { CopyBtn } from "./CopyBtn";
import { useInView } from "../hooks/useInView";

interface TerminalBlockProps {
  label: string;
  lines: React.ReactNode[];
  rawText: string;
  copyId: string;
  copied: string | null;
  copy: (t: string, k: string) => void;
  curlLabel: string;
}

function TerminalBlock({ label, lines, rawText, copyId, copied, copy, curlLabel }: TerminalBlockProps) {
  return (
    <div className="terminal">
      <div className="term-bar">
        <div className="term-dots">
          <div className="term-dot r" aria-hidden="true" />
          <div className="term-dot y" aria-hidden="true" />
          <div className="term-dot g" aria-hidden="true" />
        </div>
        <span className="term-label">{label}</span>
        <CopyBtn text={rawText} id={copyId} copied={copied} copy={copy} label={curlLabel} />
      </div>
      <pre className="term-code" role="region" aria-label={`${label} ${curlLabel}`}>
        {lines.map((line, i) => (
          <span key={i}>{line}</span>
        ))}
      </pre>
    </div>
  );
}

export function CodeExamples({ baseUrl }: { baseUrl: string }) {
  const { t } = useApp();
  const { copied, copy } = useCopy();
  const { ref, inView } = useInView();
  const [tab, setTab] = useState<"openai" | "anthropic">("openai");

  const curlOpenAI = `curl ${baseUrl}/v1/chat/completions \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\\n  -d '{"model":"gpt-5.4","messages":[{"role":"user","content":"Hello!"}]}'`;

  const curlAnthropic = `curl ${baseUrl}/v1/messages \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\\n  -d '{"model":"claude-sonnet-4-6","max_tokens":1024,"messages":[{"role":"user","content":"Hello!"}]}'`;

  const s = { cmd: "#79b8ff", url: "#ffab70", flag: "#b392f0", str: "#9ecbff", base: "#c5cdd8" };

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <Terminal size={16} style={{ color: "var(--text-2)" }} strokeWidth={2} />
          </div>
          <span className="card-title">{t.code.title}</span>
        </div>
        <div className="tabs" role="tablist" aria-label={t.code.tabsLabel}>
          {(["openai", "anthropic"] as const).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              className={`tab${tab === k ? " active" : ""}`}
              onClick={() => setTab(k)}
            >
              {k === "openai" ? t.code.tabOpenAI : t.code.tabAnthropic}
            </button>
          ))}
        </div>
        <div className="code-wrap" role="tabpanel">
          {tab === "openai" ? (
            <TerminalBlock
              label="zsh — openai"
              rawText={curlOpenAI}
              copyId="curl-openai"
              copied={copied}
              copy={copy}
              curlLabel={t.code.curlLabel}
              lines={[
                <><span style={{ color: s.cmd }}>curl </span><span style={{ color: s.url }}>{baseUrl}/v1/chat/completions</span>{" \\\n  "}</>,
                <><span style={{ color: s.flag }}>-H </span><span style={{ color: s.str }}>"Content-Type: application/json"</span>{" \\\n  "}</>,
                <><span style={{ color: s.flag }}>-H </span><span style={{ color: s.str }}>"Authorization: Bearer YOUR_PROXY_API_KEY"</span>{" \\\n  "}</>,
                <><span style={{ color: s.flag }}>-d </span><span style={{ color: s.str }}>{'\'{"model":"gpt-5.4","messages":[{"role":"user","content":"Hello!"}]}\''}</span></>,
              ]}
            />
          ) : (
            <TerminalBlock
              label="zsh — anthropic"
              rawText={curlAnthropic}
              copyId="curl-anthropic"
              copied={copied}
              copy={copy}
              curlLabel={t.code.curlLabel}
              lines={[
                <><span style={{ color: s.cmd }}>curl </span><span style={{ color: s.url }}>{baseUrl}/v1/messages</span>{" \\\n  "}</>,
                <><span style={{ color: s.flag }}>-H </span><span style={{ color: s.str }}>"Content-Type: application/json"</span>{" \\\n  "}</>,
                <><span style={{ color: s.flag }}>-H </span><span style={{ color: s.str }}>"Authorization: Bearer YOUR_PROXY_API_KEY"</span>{" \\\n  "}</>,
                <><span style={{ color: s.flag }}>-d </span><span style={{ color: s.str }}>{'\'{"model":"claude-sonnet-4-6","max_tokens":1024,"messages":[{"role":"user","content":"Hello!"}]}\''}</span></>,
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}
