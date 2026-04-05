import { useEffect, useState, useCallback } from "react";

const OPENAI_MODELS = ["gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3"];
const ANTHROPIC_MODELS = ["claude-opus-4-6", "claude-sonnet-4-6", "claude-haiku-4-5"];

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
    } catch { /* ignore */ }
  }, [timeout]);
  return { copied, copy };
}

function CopyBtn({ text, id, copied, copy }: { text: string; id: string; copied: string | null; copy: (t: string, k: string) => void }) {
  const ok = copied === id;
  return (
    <button onClick={() => copy(text, id)} className={`copy-btn${ok ? " copied" : ""}`}>
      {ok ? (
        <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg> Copied</>
      ) : (
        <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy</>
      )}
    </button>
  );
}

function MethodBadge({ method }: { method: string }) {
  const isGet = method === "GET";
  return (
    <span className={`method-badge ${isGet ? "method-get" : "method-post"}`}>{method}</span>
  );
}

function ProviderBadge({ provider }: { provider: "openai" | "anthropic" }) {
  return (
    <span className={`provider-badge provider-${provider}`}>
      {provider === "openai" ? "OpenAI" : "Anthropic"}
    </span>
  );
}

export default function App() {
  const { copied, copy } = useCopy();
  const [health, setHealth] = useState<"checking" | "ok" | "error">("checking");
  const [activeTab, setActiveTab] = useState<"openai" | "anthropic">("openai");

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    fetch("/api/healthz")
      .then(r => r.ok ? setHealth("ok") : setHealth("error"))
      .catch(() => setHealth("error"));
  }, []);

  const curlOpenAI = `curl ${baseUrl}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -d '{
    "model": "gpt-5.2",
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`;

  const curlAnthropic = `curl ${baseUrl}/v1/messages \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -d '{
    "model": "claude-sonnet-4-6",
    "max_tokens": 1024,
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`;

  const endpoints = [
    { method: "GET", path: "/v1/models", label: "Models List", compat: "OpenAI + Anthropic", description: "返回所有可用的 OpenAI 和 Anthropic 模型列表" },
    { method: "POST", path: "/v1/chat/completions", label: "Chat Completions", compat: "OpenAI 兼容", description: "OpenAI 兼容的聊天补全接口，支持流式输出、工具调用，自动路由到正确的 AI 提供商" },
    { method: "POST", path: "/v1/messages", label: "Messages", compat: "Anthropic 原生", description: "Anthropic Messages API 原生格式，支持流式输出和工具使用" },
  ];

  const steps = [
    { n: 1, title: "打开设置", desc: "在 CherryStudio 中，进入设置 → 模型提供商" },
    { n: 2, title: "添加提供商", desc: '点击「添加」，选择 OpenAI 或 Anthropic 作为提供商类型（两者均支持）' },
    { n: 3, title: "填写 API 信息", desc: "将 Base URL 设为上方的代理地址，API Key 填写您的 PROXY_API_KEY" },
    { n: 4, title: "选择模型", desc: '点击「检查」获取模型列表，然后启用您需要使用的模型' },
  ];

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html { font-size: 16px; -webkit-font-smoothing: antialiased; }
        body { background: #090e1a; }
        :root {
          --bg: #090e1a;
          --bg2: #0f1629;
          --surface: rgba(255,255,255,0.04);
          --surface-hover: rgba(255,255,255,0.07);
          --border: rgba(255,255,255,0.08);
          --border-accent: rgba(99,179,237,0.3);
          --text: #e2e8f0;
          --text-muted: #64748b;
          --text-dim: #94a3b8;
          --blue: #63b3ed;
          --blue-dim: rgba(99,179,237,0.12);
          --purple: #b794f4;
          --purple-dim: rgba(183,148,244,0.12);
          --green: #68d391;
          --green-dim: rgba(104,211,145,0.12);
          --orange: #f6ad55;
          --orange-dim: rgba(246,173,85,0.12);
          --red: #fc8181;
          --radius: 12px;
          --radius-sm: 8px;
          --font-mono: 'Fira Code', 'Cascadia Code', Menlo, monospace;
        }

        .app {
          min-height: 100vh;
          background: var(--bg);
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          color: var(--text);
        }

        /* Header */
        .header {
          position: sticky;
          top: 0;
          z-index: 100;
          border-bottom: 1px solid var(--border);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          background: rgba(9,14,26,0.85);
          padding: 0 32px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .header-left { display: flex; align-items: center; gap: 14px; }
        .logo {
          width: 38px; height: 38px; border-radius: 10px;
          background: linear-gradient(135deg, #63b3ed, #b794f4);
          display: flex; align-items: center; justify-content: center;
          font-size: 20px; box-shadow: 0 0 20px rgba(99,179,237,0.25);
          flex-shrink: 0;
        }
        .logo-title { font-weight: 700; font-size: 17px; letter-spacing: -0.02em; }
        .logo-sub { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
        .status-pill {
          display: flex; align-items: center; gap: 8px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 100px;
          padding: 6px 14px;
          font-size: 13px; color: var(--text-dim);
        }
        .status-dot {
          width: 7px; height: 7px; border-radius: 50%;
          position: relative;
        }
        .status-dot.ok { background: var(--green); box-shadow: 0 0 8px var(--green); }
        .status-dot.ok::after {
          content: '';
          position: absolute; inset: -3px;
          border-radius: 50%;
          background: rgba(104,211,145,0.2);
          animation: pulse 2s infinite;
        }
        .status-dot.error { background: var(--red); box-shadow: 0 0 8px var(--red); }
        .status-dot.checking { background: var(--orange); box-shadow: 0 0 8px var(--orange); }
        @keyframes pulse { 0%,100% { transform: scale(1); opacity:1; } 50% { transform: scale(1.6); opacity:0; } }

        /* Hero */
        .hero {
          position: relative;
          overflow: hidden;
          padding: 64px 32px 56px;
          text-align: center;
          border-bottom: 1px solid var(--border);
        }
        .hero::before {
          content: '';
          position: absolute;
          top: -80px; left: 50%; transform: translateX(-50%);
          width: 600px; height: 300px;
          background: radial-gradient(ellipse, rgba(99,179,237,0.12) 0%, transparent 70%);
          pointer-events: none;
        }
        .hero-tag {
          display: inline-flex; align-items: center; gap: 6px;
          background: var(--blue-dim);
          border: 1px solid var(--border-accent);
          border-radius: 100px;
          padding: 5px 14px; font-size: 12px;
          color: var(--blue); font-weight: 500;
          margin-bottom: 20px;
        }
        .hero-title {
          font-size: 42px; font-weight: 800; letter-spacing: -0.04em;
          background: linear-gradient(135deg, #e2e8f0 0%, #94a3b8 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          background-clip: text; line-height: 1.1; margin-bottom: 14px;
        }
        .hero-desc { font-size: 16px; color: var(--text-muted); max-width: 480px; margin: 0 auto; line-height: 1.6; }

        /* Main */
        .main { max-width: 920px; margin: 0 auto; padding: 40px 24px 80px; display: flex; flex-direction: column; gap: 24px; }

        /* Card */
        .card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          overflow: hidden;
        }
        .card-header {
          padding: 22px 28px 0;
          display: flex; align-items: center; gap: 10px;
        }
        .card-icon {
          width: 32px; height: 32px; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          font-size: 16px; flex-shrink: 0;
        }
        .card-title { font-size: 15px; font-weight: 700; color: var(--text); letter-spacing: -0.01em; }
        .card-body { padding: 18px 28px 24px; }

        /* Info row */
        .info-row {
          background: rgba(255,255,255,0.03);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 14px 18px;
          display: flex; flex-direction: column; gap: 10px;
        }
        .info-row + .info-row { margin-top: 10px; }
        .info-row-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
        .info-row-content { min-width: 0; flex: 1; }
        .info-label { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; margin-bottom: 5px; }
        .info-value {
          font-size: 13px; font-family: var(--font-mono); color: var(--text);
          word-break: break-all; overflow-wrap: break-word; line-height: 1.5;
        }

        /* Copy button */
        .copy-btn {
          display: inline-flex; align-items: center; gap: 5px;
          background: rgba(255,255,255,0.06);
          border: 1px solid var(--border);
          color: var(--text-muted);
          border-radius: 6px; padding: 5px 11px;
          font-size: 12px; cursor: pointer;
          transition: all 0.15s; font-family: inherit;
          white-space: nowrap; flex-shrink: 0;
        }
        .copy-btn:hover { background: rgba(255,255,255,0.1); color: var(--text); border-color: rgba(255,255,255,0.15); }
        .copy-btn.copied { background: var(--green-dim); border-color: rgba(104,211,145,0.35); color: var(--green); }

        /* Endpoint row */
        .endpoint-row {
          background: rgba(255,255,255,0.02);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 14px 16px;
          transition: background 0.15s;
        }
        .endpoint-row:hover { background: rgba(255,255,255,0.04); }
        .endpoint-row + .endpoint-row { margin-top: 10px; }
        .endpoint-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
        .endpoint-meta { display: flex; flex-direction: column; gap: 6px; min-width: 0; flex: 1; }
        .endpoint-badges { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .endpoint-path {
          font-family: var(--font-mono); font-size: 13px; color: var(--text);
          word-break: break-all; overflow-wrap: break-word; line-height: 1.5;
        }
        .endpoint-compat { font-size: 11px; color: var(--text-muted); }
        .endpoint-desc { font-size: 13px; color: var(--text-muted); line-height: 1.5; margin-top: 2px; }

        /* Badges */
        .method-badge {
          display: inline-flex; align-items: center;
          border-radius: 5px; padding: 3px 8px; font-size: 11px; font-weight: 700;
          letter-spacing: 0.04em; font-family: var(--font-mono);
        }
        .method-get { background: var(--green-dim); color: var(--green); border: 1px solid rgba(104,211,145,0.25); }
        .method-post { background: var(--purple-dim); color: var(--purple); border: 1px solid rgba(183,148,244,0.25); }
        .provider-badge {
          display: inline-flex; align-items: center;
          border-radius: 5px; padding: 3px 8px; font-size: 11px; font-weight: 600;
        }
        .provider-openai { background: var(--blue-dim); color: var(--blue); border: 1px solid rgba(99,179,237,0.25); }
        .provider-anthropic { background: var(--orange-dim); color: var(--orange); border: 1px solid rgba(246,173,85,0.25); }

        /* Models grid */
        .models-section + .models-section { margin-top: 24px; }
        .models-label {
          font-size: 11px; color: var(--text-muted); font-weight: 600;
          text-transform: uppercase; letter-spacing: 0.07em; margin-bottom: 10px;
          display: flex; align-items: center; gap: 8px;
        }
        .models-label::after {
          content: ''; flex: 1; height: 1px; background: var(--border);
        }
        .models-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
          gap: 8px;
        }
        .model-chip {
          background: rgba(255,255,255,0.03);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 11px 14px;
          display: flex; align-items: center; justify-content: space-between;
          transition: all 0.15s;
        }
        .model-chip:hover { background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.12); }
        .model-name { font-family: var(--font-mono); font-size: 13px; color: var(--text); }

        /* Steps */
        .steps { display: flex; flex-direction: column; gap: 20px; }
        .step { display: flex; gap: 18px; }
        .step-num {
          width: 34px; height: 34px; border-radius: 50%;
          background: linear-gradient(135deg, #63b3ed, #b794f4);
          display: flex; align-items: center; justify-content: center;
          font-weight: 800; font-size: 14px; color: #fff;
          flex-shrink: 0; box-shadow: 0 0 14px rgba(99,179,237,0.25);
        }
        .step-title { font-weight: 600; font-size: 15px; color: var(--text); margin-bottom: 4px; }
        .step-desc { font-size: 13.5px; color: var(--text-muted); line-height: 1.6; }

        /* Tabs */
        .tabs { display: flex; gap: 4px; padding: 22px 28px 0; }
        .tab {
          padding: 8px 18px; font-size: 13px; font-weight: 500;
          border-radius: 8px 8px 0 0;
          border: 1px solid transparent; border-bottom: none;
          cursor: pointer; background: transparent; color: var(--text-muted);
          font-family: inherit; transition: all 0.15s;
        }
        .tab:hover { color: var(--text); }
        .tab.active {
          background: rgba(255,255,255,0.06);
          border-color: var(--border);
          border-bottom-color: rgba(255,255,255,0.06);
          color: var(--text);
        }
        .tab-content { margin: 0 28px 24px; }
        .tab-divider { height: 1px; background: var(--border); margin: 0 28px; }

        /* Code block */
        .code-block {
          background: #060b16;
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 14px 16px;
          margin-top: 16px;
          overflow: hidden;
        }
        .code-block-header {
          display: flex; align-items: center; justify-content: space-between;
          gap: 10px; margin-bottom: 12px; padding-bottom: 10px;
          border-bottom: 1px solid var(--border);
        }
        .code-block-label { font-size: 11px; color: var(--text-muted); font-weight: 500; }
        .code-block pre {
          margin: 0; font-size: 12px; line-height: 1.85;
          white-space: pre-wrap; font-family: var(--font-mono);
          color: #8fa3c0; word-break: break-all; overflow-wrap: break-word;
        }

        /* Stats row */
        .stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .stat-card {
          background: rgba(255,255,255,0.03);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          padding: 16px 20px;
          text-align: center;
        }
        .stat-value { font-size: 28px; font-weight: 800; letter-spacing: -0.04em; margin-bottom: 4px; }
        .stat-label { font-size: 12px; color: var(--text-muted); }

        /* Footer */
        .footer {
          text-align: center; margin-top: 12px;
          color: var(--text-muted); font-size: 12px;
          display: flex; align-items: center; justify-content: center; gap: 6px;
        }
        .footer-sep { opacity: 0.3; }

        /* Divider inside card */
        .card-divider { height: 1px; background: var(--border); margin: 4px 0 18px; }

        @media (max-width: 640px) {
          .header { padding: 0 14px; height: 56px; }
          .hero { padding: 36px 16px 32px; }
          .hero-title { font-size: 26px; }
          .hero-desc { font-size: 14px; }
          .main { padding: 20px 12px 60px; gap: 16px; }
          .card-header { padding: 18px 16px 0; }
          .card-body { padding: 14px 16px 20px; }
          .tabs { padding: 16px 16px 0; gap: 2px; }
          .tab { padding: 7px 14px; font-size: 12px; }
          .tab-content { margin: 0 16px 20px; }
          .tab-divider { margin: 0 16px; }
          .stats { grid-template-columns: repeat(3, 1fr); gap: 8px; }
          .stat-card { padding: 12px 10px; }
          .stat-value { font-size: 22px; }
          .stat-label { font-size: 11px; }
          .logo-sub { display: none; }
          .models-grid { grid-template-columns: 1fr; }
          .info-value { font-size: 12px; }
          .endpoint-path { font-size: 12px; }
          .code-block pre { font-size: 11.5px; line-height: 1.75; }
          .hero-tag { font-size: 11px; padding: 4px 12px; }
        }
      `}</style>

      <div className="app">
        {/* Header */}
        <header className="header">
          <div className="header-left">
            <div className="logo">⚡</div>
            <div>
              <div className="logo-title">AI Reverse Proxy</div>
              <div className="logo-sub">OpenAI · Anthropic · Dual Compatible</div>
            </div>
          </div>
          <div className="status-pill">
            <div className={`status-dot ${health}`} />
            <span>
              {health === "ok" ? "在线运行" : health === "error" ? "服务异常" : "检测中…"}
            </span>
          </div>
        </header>

        {/* Hero */}
        <section className="hero">
          <div className="hero-tag">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            由 Replit AI Integrations 驱动 · 无需用户 API Key
          </div>
          <h1 className="hero-title">双模型 AI 代理服务</h1>
          <p className="hero-desc">
            兼容 OpenAI SDK 和 Anthropic SDK，一个接口统一调用所有主流大模型，支持流式输出与工具调用
          </p>
        </section>

        <main className="main">

          {/* Stats */}
          <div className="stats">
            <div className="stat-card">
              <div className="stat-value" style={{ background: "linear-gradient(135deg,#63b3ed,#b794f4)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>{OPENAI_MODELS.length + ANTHROPIC_MODELS.length}</div>
              <div className="stat-label">可用模型总数</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ background: "linear-gradient(135deg,#68d391,#63b3ed)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>2</div>
              <div className="stat-label">兼容协议</div>
            </div>
            <div className="stat-card">
              <div className="stat-value" style={{ background: "linear-gradient(135deg,#f6ad55,#fc8181)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>∞</div>
              <div className="stat-label">并发请求</div>
            </div>
          </div>

          {/* Connection Details */}
          <div className="card">
            <div className="card-header">
              <div className="card-icon" style={{ background: "var(--blue-dim)" }}>🔗</div>
              <div className="card-title">接入配置</div>
            </div>
            <div className="card-body">
              <div className="info-row">
                <div className="info-row-top">
                  <div className="info-row-content">
                    <div className="info-label">Base URL</div>
                    <div className="info-value">{baseUrl}</div>
                  </div>
                  <CopyBtn text={baseUrl} id="baseurl" copied={copied} copy={copy} />
                </div>
              </div>
              <div className="info-row">
                <div className="info-row-top">
                  <div className="info-row-content">
                    <div className="info-label">Authorization Header</div>
                    <div className="info-value">Bearer {"<YOUR_PROXY_API_KEY>"}</div>
                  </div>
                  <CopyBtn text="Bearer <YOUR_PROXY_API_KEY>" id="auth" copied={copied} copy={copy} />
                </div>
              </div>
            </div>
          </div>

          {/* API Endpoints */}
          <div className="card">
            <div className="card-header">
              <div className="card-icon" style={{ background: "var(--purple-dim)" }}>⚙️</div>
              <div className="card-title">API 端点</div>
            </div>
            <div className="card-body">
              {endpoints.map((ep) => (
                <div key={ep.path} className="endpoint-row">
                  <div className="endpoint-top">
                    <div className="endpoint-meta">
                      <div className="endpoint-badges">
                        <MethodBadge method={ep.method} />
                        <span className="endpoint-compat">{ep.compat}</span>
                      </div>
                      <span className="endpoint-path">{baseUrl}{ep.path}</span>
                    </div>
                    <CopyBtn text={`${baseUrl}${ep.path}`} id={ep.path} copied={copied} copy={copy} />
                  </div>
                  <div className="endpoint-desc">{ep.description}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Models */}
          <div className="card">
            <div className="card-header">
              <div className="card-icon" style={{ background: "var(--green-dim)" }}>🤖</div>
              <div className="card-title">可用模型</div>
            </div>
            <div className="card-body">
              <div className="models-section">
                <div className="models-label" style={{ color: "var(--blue)" }}>OpenAI 模型</div>
                <div className="models-grid">
                  {OPENAI_MODELS.map(m => (
                    <div key={m} className="model-chip">
                      <span className="model-name">{m}</span>
                      <ProviderBadge provider="openai" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="models-section">
                <div className="models-label" style={{ color: "var(--orange)" }}>Anthropic 模型</div>
                <div className="models-grid">
                  {ANTHROPIC_MODELS.map(m => (
                    <div key={m} className="model-chip">
                      <span className="model-name">{m}</span>
                      <ProviderBadge provider="anthropic" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Test */}
          <div className="card">
            <div className="tabs">
              <button className={`tab${activeTab === "openai" ? " active" : ""}`} onClick={() => setActiveTab("openai")}>
                OpenAI 格式
              </button>
              <button className={`tab${activeTab === "anthropic" ? " active" : ""}`} onClick={() => setActiveTab("anthropic")}>
                Anthropic 格式
              </button>
            </div>
            <div className="tab-divider" />
            <div className="tab-content">
              {activeTab === "openai" ? (
                <div className="code-block">
                  <div className="code-block-header">
                    <span className="code-block-label">bash / zsh</span>
                    <CopyBtn text={curlOpenAI} id="curl-openai" copied={copied} copy={copy} />
                  </div>
                  <pre>
                    <span style={{ color: "#63b3ed" }}>curl </span>
                    <span style={{ color: "#f6ad55" }}>{baseUrl}/v1/chat/completions</span>
                    {" \\\n  "}
                    <span style={{ color: "#63b3ed" }}>-H </span>
                    <span style={{ color: "#68d391" }}>"Content-Type: application/json"</span>
                    {" \\\n  "}
                    <span style={{ color: "#63b3ed" }}>-H </span>
                    <span style={{ color: "#68d391" }}>"Authorization: Bearer YOUR_PROXY_API_KEY"</span>
                    {" \\\n  "}
                    <span style={{ color: "#63b3ed" }}>-d </span>
                    <span style={{ color: "#68d391" }}>{`'{"model":"gpt-5.2","messages":[{"role":"user","content":"Hello!"}]}'`}</span>
                  </pre>
                </div>
              ) : (
                <div className="code-block">
                  <div className="code-block-header">
                    <span className="code-block-label">bash / zsh</span>
                    <CopyBtn text={curlAnthropic} id="curl-anthropic" copied={copied} copy={copy} />
                  </div>
                  <pre>
                    <span style={{ color: "#63b3ed" }}>curl </span>
                    <span style={{ color: "#f6ad55" }}>{baseUrl}/v1/messages</span>
                    {" \\\n  "}
                    <span style={{ color: "#63b3ed" }}>-H </span>
                    <span style={{ color: "#68d391" }}>"Content-Type: application/json"</span>
                    {" \\\n  "}
                    <span style={{ color: "#63b3ed" }}>-H </span>
                    <span style={{ color: "#68d391" }}>"Authorization: Bearer YOUR_PROXY_API_KEY"</span>
                    {" \\\n  "}
                    <span style={{ color: "#63b3ed" }}>-d </span>
                    <span style={{ color: "#68d391" }}>{`'{"model":"claude-sonnet-4-6","max_tokens":1024,"messages":[{"role":"user","content":"Hello!"}]}'`}</span>
                  </pre>
                </div>
              )}
            </div>
          </div>

          {/* CherryStudio */}
          <div className="card">
            <div className="card-header">
              <div className="card-icon" style={{ background: "var(--orange-dim)" }}>🍒</div>
              <div className="card-title">CherryStudio 配置指南</div>
            </div>
            <div className="card-body">
              <div className="steps">
                {steps.map(s => (
                  <div key={s.n} className="step">
                    <div className="step-num">{s.n}</div>
                    <div>
                      <div className="step-title">{s.title}</div>
                      <div className="step-desc">{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="footer">
            <span>Replit AI Integrations</span>
            <span className="footer-sep">·</span>
            <span>OpenAI SDK</span>
            <span className="footer-sep">·</span>
            <span>Anthropic SDK</span>
            <span className="footer-sep">·</span>
            <span>Express</span>
            <span className="footer-sep">·</span>
            <span>React</span>
          </div>
        </main>
      </div>
    </>
  );
}
