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
    <button onClick={() => copy(text, id)} className={`copy-btn${ok ? " copied" : ""}`} aria-label="Copy to clipboard">
      {ok ? (
        <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> <span>Copied</span></>
      ) : (
        <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> <span>Copy</span></>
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
        :root {
          --bg-base: #030712;
          --bg-card: rgba(17, 24, 39, 0.6);
          --bg-card-hover: rgba(31, 41, 55, 0.8);
          
          --accent-cyan: #06b6d4;
          --accent-indigo: #6366f1;
          --accent-teal: #14b8a6;
          --accent-rose: #f43f5e;
          
          --text-main: #f8fafc;
          --text-muted: #94a3b8;
          --text-dim: #64748b;
          
          --border-color: rgba(255, 255, 255, 0.08);
          --border-glow: rgba(6, 182, 212, 0.3);
          
          --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
          --font-mono: 'JetBrains Mono', 'Fira Code', monospace;
          
          --radius-lg: 16px;
          --radius-md: 12px;
          --radius-sm: 8px;
        }

        *, *::before, *::after {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          background-color: var(--bg-base);
          color: var(--text-main);
          font-family: var(--font-sans);
          line-height: 1.5;
          -webkit-font-smoothing: antialiased;
          overflow-x: hidden;
        }

        /* Background Effects */
        .app-bg {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          z-index: -1;
          background: 
            radial-gradient(circle at 15% 50%, rgba(99, 102, 241, 0.12), transparent 40%),
            radial-gradient(circle at 85% 30%, rgba(6, 182, 212, 0.12), transparent 40%);
        }
        
        .app-bg::after {
          content: "";
          position: absolute;
          inset: 0;
          background-image: 
            linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
          background-size: 32px 32px;
          mask-image: radial-gradient(circle at center, black, transparent 80%);
          -webkit-mask-image: radial-gradient(circle at center, black, transparent 80%);
          opacity: 0.5;
        }

        /* Layout */
        .app-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        /* Header */
        .header {
          height: 72px;
          padding: 0 32px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid var(--border-color);
          background: rgba(3, 7, 18, 0.7);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          position: sticky;
          top: 0;
          z-index: 50;
        }

        .header-brand {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .brand-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: linear-gradient(135deg, var(--accent-cyan), var(--accent-indigo));
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          box-shadow: 0 0 20px rgba(99, 102, 241, 0.4);
          position: relative;
        }
        .brand-icon::after {
          content: '';
          position: absolute; inset: -2px;
          border-radius: 14px;
          background: inherit;
          filter: blur(8px);
          opacity: 0.6;
          z-index: -1;
        }

        .brand-text {
          display: flex;
          flex-direction: column;
        }
        .brand-title {
          font-weight: 700;
          font-size: 1.1rem;
          letter-spacing: -0.02em;
          color: #fff;
        }
        .brand-subtitle {
          font-size: 0.75rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        /* Status Indicator */
        .status-badge {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 16px;
          border-radius: 99px;
          background: rgba(255,255,255,0.03);
          border: 1px solid var(--border-color);
          font-size: 0.85rem;
          font-family: var(--font-mono);
          font-weight: 500;
          color: var(--text-muted);
          transition: all 0.3s ease;
        }
        .status-badge:hover {
          background: rgba(255,255,255,0.06);
        }

        .status-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          position: relative;
        }
        .status-dot.ok { background: var(--accent-teal); box-shadow: 0 0 10px var(--accent-teal); }
        .status-dot.ok::before {
          content: '';
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 1px solid var(--accent-teal);
          animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        }
        .status-dot.error { background: var(--accent-rose); box-shadow: 0 0 10px var(--accent-rose); }
        .status-dot.checking { background: #eab308; box-shadow: 0 0 10px #eab308; animation: blink 1s infinite alternate; }

        @keyframes pulse-ring {
          0% { transform: scale(0.5); opacity: 1; }
          100% { transform: scale(2); opacity: 0; }
        }
        @keyframes blink {
          0% { opacity: 0.5; }
          100% { opacity: 1; }
        }

        /* Main Content */
        .main-content {
          flex: 1;
          max-width: 1100px;
          margin: 0 auto;
          width: 100%;
          padding: 64px 24px 100px;
          display: flex;
          flex-direction: column;
          gap: 40px;
          animation: fade-in-up 0.8s ease-out forwards;
        }

        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* Hero */
        .hero {
          text-align: center;
          margin-bottom: 20px;
        }
        .hero-tagline {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 16px;
          border-radius: 100px;
          background: rgba(6, 182, 212, 0.1);
          border: 1px solid rgba(6, 182, 212, 0.3);
          color: var(--accent-cyan);
          font-size: 0.8rem;
          font-weight: 600;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          margin-bottom: 24px;
          box-shadow: 0 0 20px rgba(6, 182, 212, 0.15);
        }
        .hero-title {
          font-size: 3.5rem;
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1.1;
          margin-bottom: 16px;
          background: linear-gradient(to right, #fff, var(--text-muted));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .hero-description {
          font-size: 1.1rem;
          color: var(--text-dim);
          max-width: 600px;
          margin: 0 auto;
        }

        /* Stats */
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        .stat-card {
          background: linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          padding: 24px;
          text-align: center;
          position: relative;
          overflow: hidden;
        }
        .stat-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; height: 1px;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
          opacity: 0.5;
        }
        .stat-value {
          font-size: 3rem;
          font-weight: 800;
          font-family: var(--font-mono);
          line-height: 1;
          margin-bottom: 8px;
        }
        .stat-value.cyan { color: var(--accent-cyan); text-shadow: 0 0 20px rgba(6, 182, 212, 0.4); }
        .stat-value.indigo { color: var(--accent-indigo); text-shadow: 0 0 20px rgba(99, 102, 241, 0.4); }
        .stat-value.teal { color: var(--accent-teal); text-shadow: 0 0 20px rgba(20, 184, 166, 0.4); }
        .stat-label {
          font-size: 0.85rem;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          font-weight: 600;
        }

        /* Glass Cards */
        .glass-card {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          overflow: hidden;
          transition: border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease;
        }
        .glass-card:hover {
          border-color: rgba(255, 255, 255, 0.15);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.05) inset;
        }

        .card-header {
          padding: 24px 32px;
          border-bottom: 1px solid var(--border-color);
          display: flex;
          align-items: center;
          gap: 16px;
          background: rgba(255, 255, 255, 0.02);
        }
        .card-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.2rem;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .card-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: #fff;
          letter-spacing: -0.01em;
        }
        .card-body {
          padding: 32px;
        }

        /* Config Rows */
        .config-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
          background: rgba(0, 0, 0, 0.3);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: var(--radius-md);
          margin-bottom: 16px;
          transition: all 0.2s;
        }
        .config-row:last-child {
          margin-bottom: 0;
        }
        .config-row:hover {
          background: rgba(0, 0, 0, 0.5);
          border-color: rgba(255, 255, 255, 0.1);
        }
        .config-info {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .config-label {
          font-size: 0.75rem;
          color: var(--text-dim);
          text-transform: uppercase;
          letter-spacing: 0.1em;
          font-weight: 700;
        }
        .config-value {
          font-family: var(--font-mono);
          font-size: 0.95rem;
          color: var(--accent-cyan);
          text-shadow: 0 0 10px rgba(6, 182, 212, 0.3);
          word-break: break-all;
        }

        /* Copy Button */
        .copy-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 16px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          color: var(--text-main);
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .copy-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          transform: translateY(-1px);
        }
        .copy-btn:active {
          transform: translateY(0);
        }
        .copy-btn.copied {
          background: rgba(20, 184, 166, 0.15);
          border-color: rgba(20, 184, 166, 0.4);
          color: var(--accent-teal);
        }

        /* Endpoint Rows */
        .endpoint-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .endpoint-item {
          background: rgba(0, 0, 0, 0.2);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-md);
          padding: 20px;
          transition: all 0.3s ease;
        }
        .endpoint-item:hover {
          border-color: var(--accent-indigo);
          box-shadow: 0 0 15px rgba(99, 102, 241, 0.15);
          background: rgba(99, 102, 241, 0.05);
        }
        .endpoint-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 12px;
        }
        .endpoint-route {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }
        .endpoint-path {
          font-family: var(--font-mono);
          font-size: 1.05rem;
          color: #fff;
        }
        .endpoint-desc {
          color: var(--text-muted);
          font-size: 0.9rem;
          line-height: 1.6;
        }

        /* Badges */
        .method-badge {
          padding: 4px 10px;
          border-radius: 6px;
          font-family: var(--font-mono);
          font-size: 0.75rem;
          font-weight: 800;
          letter-spacing: 0.05em;
        }
        .method-get {
          background: rgba(20, 184, 166, 0.15);
          color: var(--accent-teal);
          border: 1px solid rgba(20, 184, 166, 0.3);
        }
        .method-post {
          background: rgba(99, 102, 241, 0.15);
          color: var(--accent-indigo);
          border: 1px solid rgba(99, 102, 241, 0.3);
        }

        .provider-badge {
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .provider-openai {
          background: rgba(16, 163, 127, 0.15);
          color: #10a37f;
          border: 1px solid rgba(16, 163, 127, 0.3);
        }
        .provider-anthropic {
          background: rgba(212, 163, 115, 0.15);
          color: #d4a373;
          border: 1px solid rgba(212, 163, 115, 0.3);
        }
        
        .compat-badge {
          font-size: 0.75rem;
          color: var(--text-dim);
          padding: 4px 10px;
          border-radius: 6px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
        }

        /* Model Grid */
        .model-section {
          margin-bottom: 32px;
        }
        .model-section:last-child {
          margin-bottom: 0;
        }
        .model-group-title {
          font-size: 0.85rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .model-group-title::after {
          content: '';
          flex: 1;
          height: 1px;
          background: var(--border-color);
        }
        .title-openai { color: #10a37f; }
        .title-anthropic { color: #d4a373; }

        .model-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
          gap: 12px;
        }
        .model-card {
          background: rgba(0, 0, 0, 0.2);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-sm);
          padding: 12px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          transition: all 0.2s;
        }
        .model-card:hover {
          background: rgba(255, 255, 255, 0.03);
          transform: translateY(-2px);
        }
        .model-card.openai:hover { border-color: rgba(16, 163, 127, 0.5); box-shadow: 0 4px 12px rgba(16, 163, 127, 0.1); }
        .model-card.anthropic:hover { border-color: rgba(212, 163, 115, 0.5); box-shadow: 0 4px 12px rgba(212, 163, 115, 0.1); }
        
        .model-name {
          font-family: var(--font-mono);
          font-size: 0.9rem;
          color: #fff;
        }

        /* Tabs */
        .tabs {
          display: flex;
          gap: 8px;
          padding: 24px 32px 0;
          border-bottom: 1px solid var(--border-color);
          background: rgba(255,255,255,0.01);
        }
        .tab-btn {
          padding: 12px 24px;
          background: transparent;
          border: none;
          color: var(--text-muted);
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          position: relative;
          transition: color 0.2s;
        }
        .tab-btn:hover { color: #fff; }
        .tab-btn.active { color: var(--accent-cyan); }
        .tab-btn.active::after {
          content: '';
          position: absolute;
          bottom: -1px; left: 0; right: 0;
          height: 2px;
          background: var(--accent-cyan);
          box-shadow: 0 -2px 10px rgba(6, 182, 212, 0.5);
        }

        /* Code Terminal */
        .terminal {
          margin: 32px;
          background: #000;
          border-radius: var(--radius-md);
          border: 1px solid var(--border-color);
          overflow: hidden;
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.05);
        }
        .terminal-header {
          background: #111;
          padding: 10px 16px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        .terminal-controls {
          display: flex;
          gap: 6px;
        }
        .term-dot { width: 12px; height: 12px; border-radius: 50%; }
        .term-dot.r { background: #ff5f56; }
        .term-dot.y { background: #ffbd2e; }
        .term-dot.g { background: #27c93f; }
        .terminal-title {
          font-family: var(--font-mono);
          font-size: 0.75rem;
          color: var(--text-dim);
        }
        .terminal-body {
          padding: 20px;
          overflow-x: auto;
        }
        .terminal-body pre {
          font-family: var(--font-mono);
          font-size: 0.9rem;
          line-height: 1.6;
          color: #a9b7c6;
        }
        .syn-cmd { color: var(--accent-cyan); }
        .syn-url { color: #a6e22e; text-decoration: underline; text-decoration-color: rgba(166, 226, 46, 0.3); }
        .syn-flag { color: var(--accent-indigo); }
        .syn-str { color: #e6db74; }
        .syn-json { color: #fd971f; }

        /* Steps */
        .steps-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .step-item {
          display: flex;
          gap: 20px;
          background: rgba(255,255,255,0.02);
          padding: 20px;
          border-radius: var(--radius-md);
          border: 1px solid transparent;
          transition: all 0.2s;
        }
        .step-item:hover {
          background: rgba(255,255,255,0.04);
          border-color: rgba(255,255,255,0.08);
        }
        .step-number {
          width: 40px; height: 40px;
          border-radius: 50%;
          background: rgba(20, 184, 166, 0.1);
          color: var(--accent-teal);
          border: 1px solid rgba(20, 184, 166, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          font-size: 1.1rem;
          flex-shrink: 0;
          box-shadow: 0 0 15px rgba(20, 184, 166, 0.2);
        }
        .step-content {
          flex: 1;
        }
        .step-title {
          font-size: 1.1rem;
          font-weight: 700;
          color: #fff;
          margin-bottom: 6px;
        }
        .step-desc {
          color: var(--text-muted);
          font-size: 0.95rem;
          line-height: 1.5;
        }

        /* Footer */
        .footer {
          margin-top: 40px;
          text-align: center;
          padding: 24px;
          border-top: 1px solid var(--border-color);
          color: var(--text-dim);
          font-size: 0.85rem;
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 16px;
        }
        .footer span {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .footer span:not(:last-child)::after {
          content: "•";
          color: rgba(255,255,255,0.1);
        }

        @media (max-width: 768px) {
          .stats-grid { grid-template-columns: 1fr; }
          .hero-title { font-size: 2.5rem; }
          .main-content { padding: 32px 16px 80px; }
          .card-header { padding: 20px; flex-direction: column; align-items: flex-start; }
          .card-body { padding: 20px; }
          .config-row { flex-direction: column; align-items: flex-start; gap: 16px; }
          .copy-btn { width: 100%; justify-content: center; }
          .endpoint-header { flex-direction: column; gap: 16px; }
          .terminal { margin: 20px; }
        }
      `}</style>

      <div className="app-bg" />
      
      <div className="app-container">
        {/* Header */}
        <header className="header">
          <div className="header-brand">
            <div className="brand-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
            </div>
            <div className="brand-text">
              <span className="brand-title">AI Reverse Proxy</span>
              <span className="brand-subtitle">Unified AI Gateway</span>
            </div>
          </div>
          <div className="status-badge">
            <div className={`status-dot ${health}`} />
            <span>{health === "ok" ? "System Operational" : health === "error" ? "Service Outage" : "Checking Status..."}</span>
          </div>
        </header>

        <main className="main-content">
          {/* Hero */}
          <section className="hero">
            <div className="hero-tagline">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
              No API Keys Required
            </div>
            <h1 className="hero-title">Mission Control<br/>for AI Models</h1>
            <p className="hero-description">
              Dual-compatible gateway routing to OpenAI and Anthropic natively. 
              Supports streaming, tool calling, and unified model discovery.
            </p>
          </section>

          {/* Stats */}
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value cyan">{OPENAI_MODELS.length + ANTHROPIC_MODELS.length}</div>
              <div className="stat-label">Available Models</div>
            </div>
            <div className="stat-card">
              <div className="stat-value indigo">2</div>
              <div className="stat-label">Protocols</div>
            </div>
            <div className="stat-card">
              <div className="stat-value teal">∞</div>
              <div className="stat-label">Concurrent</div>
            </div>
          </div>

          {/* Configuration */}
          <div className="glass-card">
            <div className="card-header">
              <div className="card-icon" style={{ color: "var(--accent-cyan)" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              </div>
              <h2 className="card-title">接入配置 (Connection Configuration)</h2>
            </div>
            <div className="card-body">
              <div className="config-row">
                <div className="config-info">
                  <span className="config-label">Base URL</span>
                  <span className="config-value">{baseUrl}</span>
                </div>
                <CopyBtn text={baseUrl} id="baseurl" copied={copied} copy={copy} />
              </div>
              <div className="config-row">
                <div className="config-info">
                  <span className="config-label">Authorization Header</span>
                  <span className="config-value">Bearer &lt;YOUR_PROXY_API_KEY&gt;</span>
                </div>
                <CopyBtn text="Bearer <YOUR_PROXY_API_KEY>" id="auth" copied={copied} copy={copy} />
              </div>
            </div>
          </div>

          {/* Endpoints */}
          <div className="glass-card">
            <div className="card-header">
              <div className="card-icon" style={{ color: "var(--accent-indigo)" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
              </div>
              <h2 className="card-title">API 端点 (Endpoints)</h2>
            </div>
            <div className="card-body">
              <div className="endpoint-list">
                {endpoints.map((ep) => (
                  <div key={ep.path} className="endpoint-item">
                    <div className="endpoint-header">
                      <div className="endpoint-route">
                        <MethodBadge method={ep.method} />
                        <span className="endpoint-path">{ep.path}</span>
                        <span className="compat-badge">{ep.compat}</span>
                      </div>
                      <CopyBtn text={`${baseUrl}${ep.path}`} id={ep.path} copied={copied} copy={copy} />
                    </div>
                    <div className="endpoint-desc">{ep.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Models */}
          <div className="glass-card">
            <div className="card-header">
              <div className="card-icon" style={{ color: "var(--accent-teal)" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>
              </div>
              <h2 className="card-title">可用模型 (Available Models)</h2>
            </div>
            <div className="card-body">
              <div className="model-section">
                <div className="model-group-title title-openai">OpenAI</div>
                <div className="model-grid">
                  {OPENAI_MODELS.map(m => (
                    <div key={m} className="model-card openai">
                      <span className="model-name">{m}</span>
                      <ProviderBadge provider="openai" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="model-section">
                <div className="model-group-title title-anthropic">Anthropic</div>
                <div className="model-grid">
                  {ANTHROPIC_MODELS.map(m => (
                    <div key={m} className="model-card anthropic">
                      <span className="model-name">{m}</span>
                      <ProviderBadge provider="anthropic" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Integration Guide */}
          <div className="glass-card">
            <div className="tabs">
              <button 
                className={`tab-btn ${activeTab === "openai" ? "active" : ""}`} 
                onClick={() => setActiveTab("openai")}
              >
                OpenAI cURL
              </button>
              <button 
                className={`tab-btn ${activeTab === "anthropic" ? "active" : ""}`} 
                onClick={() => setActiveTab("anthropic")}
              >
                Anthropic cURL
              </button>
            </div>
            
            <div className="terminal">
              <div className="terminal-header">
                <div className="terminal-controls">
                  <div className="term-dot r"/>
                  <div className="term-dot y"/>
                  <div className="term-dot g"/>
                </div>
                <div className="terminal-title">zsh — {activeTab}</div>
                <CopyBtn 
                  text={activeTab === "openai" ? curlOpenAI : curlAnthropic} 
                  id={`curl-${activeTab}`} 
                  copied={copied} 
                  copy={copy} 
                />
              </div>
              <div className="terminal-body">
                {activeTab === "openai" ? (
                  <pre>
<span className="syn-cmd">curl</span> <span className="syn-url">{baseUrl}/v1/chat/completions</span> \
  <span className="syn-flag">-H</span> <span className="syn-str">"Content-Type: application/json"</span> \
  <span className="syn-flag">-H</span> <span className="syn-str">"Authorization: Bearer YOUR_PROXY_API_KEY"</span> \
  <span className="syn-flag">-d</span> <span className="syn-json">'{`{
  "model": "gpt-5.2",
  "messages": [{"role": "user", "content": "Hello!"}]
}`}'</span>
                  </pre>
                ) : (
                  <pre>
<span className="syn-cmd">curl</span> <span className="syn-url">{baseUrl}/v1/messages</span> \
  <span className="syn-flag">-H</span> <span className="syn-str">"Content-Type: application/json"</span> \
  <span className="syn-flag">-H</span> <span className="syn-str">"Authorization: Bearer YOUR_PROXY_API_KEY"</span> \
  <span className="syn-flag">-d</span> <span className="syn-json">'{`{
  "model": "claude-sonnet-4-6",
  "max_tokens": 1024,
  "messages": [{"role": "user", "content": "Hello!"}]
}`}'</span>
                  </pre>
                )}
              </div>
            </div>
            
            <div className="card-header" style={{ borderTop: "1px solid var(--border-color)"}}>
              <div className="card-icon" style={{ color: "#f43f5e" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </div>
              <h2 className="card-title">CherryStudio 配置指南 (Setup Guide)</h2>
            </div>
            <div className="card-body">
              <div className="steps-container">
                {steps.map(s => (
                  <div key={s.n} className="step-item">
                    <div className="step-number">{s.n}</div>
                    <div className="step-content">
                      <div className="step-title">{s.title}</div>
                      <div className="step-desc">{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <footer className="footer">
            <span>Replit AI Integrations</span>
            <span>OpenAI SDK</span>
            <span>Anthropic SDK</span>
            <span>React</span>
          </footer>
        </main>
      </div>
    </>
  );
}
