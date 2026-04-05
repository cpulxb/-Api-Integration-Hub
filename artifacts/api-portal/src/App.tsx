import { useEffect, useState, useCallback } from "react";

const BG = "hsl(222, 47%, 11%)";
const CARD = "hsl(222, 47%, 15%)";
const CARD2 = "hsl(222, 47%, 18%)";
const BORDER = "hsla(210, 40%, 80%, 0.12)";
const TEXT = "hsl(210, 40%, 98%)";
const MUTED = "hsl(215, 20%, 60%)";

const OPENAI_MODELS = [
  "gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3"
];
const ANTHROPIC_MODELS = [
  "claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5"
];

function useCopy(timeout = 2000) {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = useCallback(async (text: string, key: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement("textarea");
        el.value = text;
        el.style.position = "fixed";
        el.style.opacity = "0";
        document.body.appendChild(el);
        el.focus();
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(key);
      setTimeout(() => setCopied(null), timeout);
    } catch {
      /* ignore */
    }
  }, [timeout]);

  return { copied, copy };
}

function CopyButton({ text, id, copied, copy }: { text: string; id: string; copied: string | null; copy: (t: string, k: string) => void }) {
  const isCopied = copied === id;
  return (
    <button
      onClick={() => copy(text, id)}
      style={{
        background: isCopied ? "hsla(142, 71%, 45%, 0.2)" : "hsla(210, 40%, 80%, 0.08)",
        border: `1px solid ${isCopied ? "hsla(142, 71%, 45%, 0.4)" : BORDER}`,
        color: isCopied ? "hsl(142, 71%, 65%)" : MUTED,
        borderRadius: 6,
        padding: "4px 10px",
        fontSize: 11,
        cursor: "pointer",
        transition: "all 0.15s",
        fontFamily: "inherit",
        minWidth: 64,
      }}
    >
      {isCopied ? "Copied!" : "Copy"}
    </button>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  const colors: Record<string, { bg: string; text: string; border: string }> = {
    openai: { bg: "hsla(210, 100%, 56%, 0.15)", text: "hsl(210, 100%, 75%)", border: "hsla(210, 100%, 56%, 0.3)" },
    anthropic: { bg: "hsla(28, 100%, 56%, 0.15)", text: "hsl(28, 100%, 75%)", border: "hsla(28, 100%, 56%, 0.3)" },
    both: { bg: "hsla(210, 30%, 50%, 0.15)", text: MUTED, border: "hsla(210, 30%, 50%, 0.25)" },
    GET: { bg: "hsla(142, 71%, 45%, 0.15)", text: "hsl(142, 71%, 65%)", border: "hsla(142, 71%, 45%, 0.3)" },
    POST: { bg: "hsla(270, 71%, 65%, 0.15)", text: "hsl(270, 71%, 75%)", border: "hsla(270, 71%, 65%, 0.3)" },
  };
  const c = colors[color] ?? colors.both;
  return (
    <span style={{
      background: c.bg,
      color: c.text,
      border: `1px solid ${c.border}`,
      borderRadius: 4,
      padding: "2px 7px",
      fontSize: 11,
      fontWeight: 600,
      letterSpacing: "0.03em",
    }}>
      {label}
    </span>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: CARD,
      border: `1px solid ${BORDER}`,
      borderRadius: 12,
      padding: "24px 28px",
      ...style,
    }}>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 style={{ color: TEXT, fontWeight: 700, fontSize: 18, margin: "0 0 16px 0" }}>
      {children}
    </h2>
  );
}

export default function App() {
  const { copied, copy } = useCopy();
  const [health, setHealth] = useState<"checking" | "ok" | "error">("checking");

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    fetch("/api/healthz")
      .then(r => r.ok ? setHealth("ok") : setHealth("error"))
      .catch(() => setHealth("error"));
  }, []);

  const curlExample = `curl ${baseUrl}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -d '{
    "model": "gpt-5.2",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`;

  const curlAnthropicExample = `curl ${baseUrl}/v1/messages \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -d '{
    "model": "claude-sonnet-4-6",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`;

  const endpoints = [
    {
      method: "GET",
      path: "/v1/models",
      label: "Models List",
      compat: "both",
      description: "Returns all available OpenAI and Anthropic models",
    },
    {
      method: "POST",
      path: "/v1/chat/completions",
      label: "Chat Completions",
      compat: "openai",
      description: "OpenAI-compatible chat completions — supports streaming, tool calls, and auto-routes to the correct provider",
    },
    {
      method: "POST",
      path: "/v1/messages",
      label: "Messages",
      compat: "anthropic",
      description: "Anthropic Messages API native format — supports streaming and tool use",
    },
  ];

  const steps = [
    {
      n: 1,
      title: "Open Settings",
      desc: "In CherryStudio, go to Settings → Model Providers.",
    },
    {
      n: 2,
      title: "Add Provider",
      desc: `Click "Add" and choose either OpenAI or Anthropic as the provider type — both are supported.`,
    },
    {
      n: 3,
      title: "Enter API Details",
      desc: `Set the Base URL to your proxy URL (shown above). Set the API Key to your PROXY_API_KEY value.`,
    },
    {
      n: 4,
      title: "Select Models",
      desc: `Click "Check" to fetch the model list, then enable the models you want to use.`,
    },
  ];

  return (
    <div style={{ background: BG, minHeight: "100vh", fontFamily: "'Inter', -apple-system, sans-serif", color: TEXT }}>
      {/* Header */}
      <div style={{
        background: CARD,
        borderBottom: `1px solid ${BORDER}`,
        padding: "0 32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 60,
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: "linear-gradient(135deg, hsl(210,100%,60%), hsl(270,71%,65%))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
          }}>
            ⚡
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1 }}>AI Proxy</div>
            <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>OpenAI + Anthropic</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: health === "ok" ? "hsl(142, 71%, 55%)" : health === "error" ? "hsl(0, 72%, 60%)" : "hsl(48, 96%, 60%)",
            boxShadow: health === "ok" ? "0 0 8px hsl(142, 71%, 55%)" : health === "error" ? "0 0 8px hsl(0, 72%, 60%)" : "0 0 8px hsl(48, 96%, 60%)",
          }} />
          <span style={{ fontSize: 13, color: MUTED }}>
            {health === "ok" ? "Online" : health === "error" ? "Offline" : "Checking..."}
          </span>
        </div>
      </div>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "40px 24px 80px" }}>

        {/* Connection Details */}
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>Connection Details</SectionTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{
              background: CARD2,
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              padding: "14px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}>
              <div>
                <div style={{ fontSize: 11, color: MUTED, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Base URL</div>
                <code style={{ fontSize: 14, color: TEXT }}>{baseUrl}</code>
              </div>
              <CopyButton text={baseUrl} id="baseurl" copied={copied} copy={copy} />
            </div>
            <div style={{
              background: CARD2,
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              padding: "14px 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}>
              <div>
                <div style={{ fontSize: 11, color: MUTED, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Authorization Header</div>
                <code style={{ fontSize: 14, color: TEXT }}>Authorization: Bearer {"<YOUR_PROXY_API_KEY>"}</code>
              </div>
              <CopyButton text="Authorization: Bearer <YOUR_PROXY_API_KEY>" id="auth" copied={copied} copy={copy} />
            </div>
          </div>
        </Card>

        {/* API Endpoints */}
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>API Endpoints</SectionTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {endpoints.map((ep) => (
              <div key={ep.path} style={{
                background: CARD2,
                border: `1px solid ${BORDER}`,
                borderRadius: 8,
                padding: "14px 18px",
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Badge label={ep.method} color={ep.method} />
                    <code style={{ fontSize: 14, color: TEXT }}>{baseUrl}{ep.path}</code>
                    <Badge label={ep.label} color={ep.compat} />
                  </div>
                  <CopyButton text={`${baseUrl}${ep.path}`} id={ep.path} copied={copied} copy={copy} />
                </div>
                <p style={{ margin: "10px 0 0 0", fontSize: 13, color: MUTED }}>{ep.description}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Available Models */}
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>Available Models</SectionTitle>
          <div style={{ marginBottom: 12 }}>
            <div style={{ fontSize: 12, color: MUTED, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>OpenAI Models</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 8 }}>
              {OPENAI_MODELS.map(m => (
                <div key={m} style={{
                  background: CARD2,
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}>
                  <code style={{ fontSize: 13, color: TEXT }}>{m}</code>
                  <Badge label="OpenAI" color="openai" />
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 12, color: MUTED, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>Anthropic Models</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8 }}>
              {ANTHROPIC_MODELS.map(m => (
                <div key={m} style={{
                  background: CARD2,
                  border: `1px solid ${BORDER}`,
                  borderRadius: 8,
                  padding: "10px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}>
                  <code style={{ fontSize: 13, color: TEXT }}>{m}</code>
                  <Badge label="Anthropic" color="anthropic" />
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* CherryStudio Setup */}
        <Card style={{ marginBottom: 24 }}>
          <SectionTitle>CherryStudio Setup Guide</SectionTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {steps.map(s => (
              <div key={s.n} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
                <div style={{
                  minWidth: 36,
                  height: 36,
                  borderRadius: "50%",
                  background: "linear-gradient(135deg, hsl(210,100%,60%), hsl(270,71%,65%))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: 16,
                  color: "#fff",
                  flexShrink: 0,
                }}>
                  {s.n}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{s.title}</div>
                  <div style={{ color: MUTED, fontSize: 14, lineHeight: 1.6 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Quick Test */}
        <Card>
          <SectionTitle>Quick Test</SectionTitle>

          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, color: MUTED, marginBottom: 10, fontWeight: 500 }}>OpenAI-compatible (chat completions)</div>
            <div style={{
              background: "hsl(222, 47%, 9%)",
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              padding: "16px 20px",
              position: "relative",
            }}>
              <pre style={{ margin: 0, fontSize: 12, lineHeight: 1.7, whiteSpace: "pre-wrap", color: "hsl(210,40%,80%)", fontFamily: "Menlo, 'Fira Code', monospace" }}>
                <span style={{ color: "hsl(210,70%,70%)" }}>curl </span>
                <span style={{ color: "hsl(28,90%,70%)" }}>{baseUrl}/v1/chat/completions</span>
                {` \\\n  `}
                <span style={{ color: "hsl(210,70%,70%)" }}>-H </span>
                <span style={{ color: "hsl(142,60%,65%)" }}>"Content-Type: application/json"</span>
                {` \\\n  `}
                <span style={{ color: "hsl(210,70%,70%)" }}>-H </span>
                <span style={{ color: "hsl(142,60%,65%)" }}>"Authorization: Bearer YOUR_PROXY_API_KEY"</span>
                {` \\\n  `}
                <span style={{ color: "hsl(210,70%,70%)" }}>-d </span>
                <span style={{ color: "hsl(142,60%,65%)" }}>{`'{"model":"gpt-5.2","messages":[{"role":"user","content":"Hello!"}]}'`}</span>
              </pre>
              <div style={{ position: "absolute", top: 12, right: 12 }}>
                <CopyButton text={curlExample} id="curl-openai" copied={copied} copy={copy} />
              </div>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 13, color: MUTED, marginBottom: 10, fontWeight: 500 }}>Anthropic native format (messages)</div>
            <div style={{
              background: "hsl(222, 47%, 9%)",
              border: `1px solid ${BORDER}`,
              borderRadius: 8,
              padding: "16px 20px",
              position: "relative",
            }}>
              <pre style={{ margin: 0, fontSize: 12, lineHeight: 1.7, whiteSpace: "pre-wrap", color: "hsl(210,40%,80%)", fontFamily: "Menlo, 'Fira Code', monospace" }}>
                <span style={{ color: "hsl(210,70%,70%)" }}>curl </span>
                <span style={{ color: "hsl(28,90%,70%)" }}>{baseUrl}/v1/messages</span>
                {` \\\n  `}
                <span style={{ color: "hsl(210,70%,70%)" }}>-H </span>
                <span style={{ color: "hsl(142,60%,65%)" }}>"Content-Type: application/json"</span>
                {` \\\n  `}
                <span style={{ color: "hsl(210,70%,70%)" }}>-H </span>
                <span style={{ color: "hsl(142,60%,65%)" }}>"Authorization: Bearer YOUR_PROXY_API_KEY"</span>
                {` \\\n  `}
                <span style={{ color: "hsl(210,70%,70%)" }}>-d </span>
                <span style={{ color: "hsl(142,60%,65%)" }}>{`'{"model":"claude-sonnet-4-6","max_tokens":1024,"messages":[{"role":"user","content":"Hello!"}]}'`}</span>
              </pre>
              <div style={{ position: "absolute", top: 12, right: 12 }}>
                <CopyButton text={curlAnthropicExample} id="curl-anthropic" copied={copied} copy={copy} />
              </div>
            </div>
          </div>
        </Card>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: 48, color: MUTED, fontSize: 12 }}>
          Powered by Replit AI Integrations · OpenAI SDK · Anthropic SDK · Express · React
        </div>
      </div>
    </div>
  );
}
