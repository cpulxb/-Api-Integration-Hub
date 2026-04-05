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
        el.value = text; el.style.position = "fixed"; el.style.opacity = "0";
        document.body.appendChild(el); el.focus(); el.select();
        document.execCommand("copy"); document.body.removeChild(el);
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
    <button onClick={() => copy(text, id)} className={`copy-btn${ok ? " copied" : ""}`} aria-label="Copy">
      {ok ? (
        <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>已复制</>
      ) : (
        <><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>复制</>
      )}
    </button>
  );
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

export default function App() {
  const { copied, copy } = useCopy();
  const [health, setHealth] = useState<"checking" | "ok" | "error">("checking");
  const [activeTab, setActiveTab] = useState<"openai" | "anthropic">("openai");
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return true;
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    fetch("/api/healthz")
      .then(r => r.ok ? setHealth("ok") : setHealth("error"))
      .catch(() => setHealth("error"));
  }, []);

  const curlOpenAI = `curl ${baseUrl}/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -d '{"model":"gpt-5.2","messages":[{"role":"user","content":"Hello!"}]}'`;

  const curlAnthropic = `curl ${baseUrl}/v1/messages \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_PROXY_API_KEY" \\
  -d '{"model":"claude-sonnet-4-6","max_tokens":1024,"messages":[{"role":"user","content":"Hello!"}]}'`;

  const endpoints = [
    { method: "GET", path: "/v1/models", compat: "OpenAI + Anthropic", description: "返回所有可用的 OpenAI 和 Anthropic 模型列表" },
    { method: "POST", path: "/v1/chat/completions", compat: "OpenAI 兼容", description: "OpenAI 格式聊天补全接口，支持流式输出与工具调用" },
    { method: "POST", path: "/v1/messages", compat: "Anthropic 原生", description: "Anthropic Messages API 原生格式，支持流式输出和工具使用" },
  ];

  const steps = [
    { n: 1, title: "打开设置", desc: "在 CherryStudio 中，进入设置 → 模型提供商" },
    { n: 2, title: "添加提供商", desc: "点击「添加」，选择 OpenAI 或 Anthropic 作为提供商类型" },
    { n: 3, title: "填写 API 信息", desc: "Base URL 填写代理地址，API Key 填写您的 PROXY_API_KEY" },
    { n: 4, title: "获取模型列表", desc: "点击「检查」自动获取模型列表，启用需要使用的模型" },
  ];

  const statusText = health === "ok" ? "服务正常" : health === "error" ? "服务异常" : "检测中…";

  return (
    <>
      <style>{`
        :root[data-theme="dark"] {
          --bg: #0f1117;
          --bg-nav: rgba(15,17,23,0.85);
          --bg-card: #161b27;
          --bg-card2: #1c2233;
          --bg-input: #0d1117;
          --bg-code: #080d14;
          --bg-hover: #1e2436;
          --border: #232b3e;
          --border-light: #2a3348;
          --text: #e8eaf0;
          --text-2: #9ba3b8;
          --text-3: #5c6478;
          --text-inv: #0f1117;
          --accent: #5b6cff;
          --accent-bg: rgba(91,108,255,0.1);
          --accent-border: rgba(91,108,255,0.3);
          --green: #22c55e;
          --green-bg: rgba(34,197,94,0.1);
          --green-border: rgba(34,197,94,0.25);
          --orange: #f97316;
          --orange-bg: rgba(249,115,22,0.1);
          --orange-border: rgba(249,115,22,0.25);
          --red: #ef4444;
          --red-bg: rgba(239,68,68,0.1);
          --shadow: 0 1px 3px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.3);
          --shadow-sm: 0 1px 2px rgba(0,0,0,0.3);
        }
        :root[data-theme="light"] {
          --bg: #f8f9fc;
          --bg-nav: rgba(255,255,255,0.9);
          --bg-card: #ffffff;
          --bg-card2: #f4f5f8;
          --bg-input: #f8f9fc;
          --bg-code: #1a1f2e;
          --bg-hover: #f0f2f7;
          --border: #e2e5ee;
          --border-light: #d8dce8;
          --text: #111827;
          --text-2: #6b7280;
          --text-3: #9ca3af;
          --text-inv: #ffffff;
          --accent: #4f46e5;
          --accent-bg: rgba(79,70,229,0.07);
          --accent-border: rgba(79,70,229,0.2);
          --green: #16a34a;
          --green-bg: rgba(22,163,74,0.07);
          --green-border: rgba(22,163,74,0.2);
          --orange: #ea580c;
          --orange-bg: rgba(234,88,12,0.07);
          --orange-border: rgba(234,88,12,0.2);
          --red: #dc2626;
          --red-bg: rgba(220,38,38,0.07);
          --shadow: 0 1px 3px rgba(0,0,0,0.08), 0 8px 24px rgba(0,0,0,0.06);
          --shadow-sm: 0 1px 2px rgba(0,0,0,0.06);
        }

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        html { scroll-behavior: smooth; }

        body {
          background: var(--bg);
          color: var(--text);
          font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
          font-size: 15px;
          line-height: 1.6;
          -webkit-font-smoothing: antialiased;
          transition: background 0.25s, color 0.25s;
        }

        /* ── NAV ── */
        .nav {
          position: sticky; top: 0; z-index: 100;
          height: 60px;
          display: flex; align-items: center; justify-content: space-between;
          padding: 0 20px;
          background: var(--bg-nav);
          border-bottom: 1px solid var(--border);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }
        .nav-logo {
          display: flex; align-items: center; gap: 10px;
          text-decoration: none; color: inherit; flex-shrink: 0;
        }
        .logo-mark {
          width: 34px; height: 34px; border-radius: 9px; flex-shrink: 0;
          background: linear-gradient(135deg, #5b6cff 0%, #8b5cf6 100%);
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 2px 8px rgba(91,108,255,0.35);
        }
        .logo-mark svg { display: block; }
        .logo-name {
          font-weight: 700; font-size: 15px; letter-spacing: -0.3px;
          white-space: nowrap; color: var(--text);
        }
        .logo-dot { color: var(--accent); }
        .nav-right { display: flex; align-items: center; gap: 10px; }

        .status-pill {
          display: flex; align-items: center; gap: 6px;
          padding: 5px 12px; border-radius: 99px;
          background: var(--bg-card2); border: 1px solid var(--border);
          font-size: 12px; font-weight: 500; color: var(--text-2);
          white-space: nowrap;
        }
        .status-dot {
          width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0;
        }
        .status-dot.ok { background: var(--green); box-shadow: 0 0 6px var(--green); animation: pulse-dot 2.5s ease infinite; }
        .status-dot.error { background: var(--red); }
        .status-dot.checking { background: #f59e0b; animation: blink 1s infinite alternate; }
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; box-shadow: 0 0 0 0 var(--green); }
          50% { opacity: 0.85; box-shadow: 0 0 0 4px rgba(34,197,94,0); }
        }
        @keyframes blink { from { opacity: 0.4; } to { opacity: 1; } }

        .theme-btn {
          width: 34px; height: 34px; border-radius: 8px; flex-shrink: 0;
          background: var(--bg-card2); border: 1px solid var(--border);
          color: var(--text-2); cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: background 0.15s, color 0.15s, border-color 0.15s;
        }
        .theme-btn:hover { background: var(--bg-hover); color: var(--text); border-color: var(--border-light); }

        /* ── LAYOUT ── */
        .page { max-width: 980px; margin: 0 auto; padding: 48px 32px 100px; }

        /* ── HERO ── */
        .hero { margin-bottom: 44px; }
        .hero-badge {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 5px 14px; border-radius: 99px; margin-bottom: 22px;
          background: var(--accent-bg); border: 1px solid var(--accent-border);
          color: var(--accent); font-size: 12px; font-weight: 600; letter-spacing: 0.04em;
        }
        .hero-h1 {
          font-size: clamp(28px, 4.5vw, 52px);
          font-weight: 800; letter-spacing: -0.035em; line-height: 1.12;
          margin-bottom: 16px; color: var(--text);
        }
        .hero-h1 span {
          background: linear-gradient(90deg, var(--accent), #a78bfa);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .hero-sub { font-size: 16px; color: var(--text-2); line-height: 1.75; max-width: 600px; }

        /* ── STATS ── */
        .stats {
          display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;
          margin-bottom: 36px;
        }
        .stat {
          background: var(--bg-card); border: 1px solid var(--border);
          border-radius: 14px; padding: 28px 20px; text-align: center;
          box-shadow: var(--shadow-sm);
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .stat:hover { border-color: var(--border-light); box-shadow: var(--shadow); }
        .stat-n {
          font-size: 40px; font-weight: 800; line-height: 1;
          margin-bottom: 8px; letter-spacing: -0.04em;
          font-variant-numeric: tabular-nums;
        }
        .stat-n.a { color: var(--accent); }
        .stat-n.g { color: var(--green); }
        .stat-n.o { color: var(--orange); }
        .stat-l { font-size: 12px; font-weight: 600; color: var(--text-3); text-transform: uppercase; letter-spacing: 0.07em; }

        /* ── SECTION ── */
        .section { margin-bottom: 20px; }
        .card {
          background: var(--bg-card); border: 1px solid var(--border);
          border-radius: 14px; overflow: hidden; box-shadow: var(--shadow-sm);
          transition: border-color 0.2s;
        }
        .card:hover { border-color: var(--border-light); }
        .card-head {
          padding: 18px 24px;
          display: flex; align-items: center; gap: 12px;
          border-bottom: 1px solid var(--border);
        }
        .card-icon {
          width: 32px; height: 32px; border-radius: 8px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          font-size: 15px;
        }
        .card-title { font-size: 15px; font-weight: 700; color: var(--text); }
        .card-body { padding: 20px 24px; }

        /* ── INFO ROWS ── */
        .info-item {
          display: flex; align-items: flex-start; justify-content: space-between;
          gap: 12px; padding: 12px 14px; border-radius: 9px;
          background: var(--bg-card2); border: 1px solid var(--border);
          transition: border-color 0.15s;
        }
        .info-item + .info-item { margin-top: 10px; }
        .info-item:hover { border-color: var(--border-light); }
        .info-kv { min-width: 0; flex: 1; }
        .info-k {
          font-size: 11px; font-weight: 600; color: var(--text-3);
          text-transform: uppercase; letter-spacing: 0.07em; margin-bottom: 4px;
        }
        .info-v {
          font-family: "JetBrains Mono", "Fira Code", "SF Mono", monospace;
          font-size: 13px; color: var(--accent); word-break: break-all;
          line-height: 1.5;
        }

        /* ── COPY BTN ── */
        .copy-btn {
          display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
          padding: 6px 12px; border-radius: 7px; font-size: 12px; font-weight: 600;
          background: var(--bg-card2); border: 1px solid var(--border); color: var(--text-2);
          cursor: pointer; white-space: nowrap;
          transition: background 0.15s, border-color 0.15s, color 0.15s;
        }
        .copy-btn:hover { background: var(--bg-hover); border-color: var(--border-light); color: var(--text); }
        .copy-btn.copied { background: var(--green-bg); border-color: var(--green-border); color: var(--green); }

        /* ── ENDPOINTS ── */
        .ep { padding: 14px 0; border-bottom: 1px solid var(--border); }
        .ep:last-child { border-bottom: none; padding-bottom: 0; }
        .ep:first-child { padding-top: 0; }
        .ep-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 6px; }
        .ep-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
        .method {
          display: inline-flex; align-items: center; padding: 3px 8px; border-radius: 5px;
          font-family: "JetBrains Mono", monospace; font-size: 11px; font-weight: 800;
          letter-spacing: 0.04em; flex-shrink: 0;
        }
        .method-GET { background: var(--green-bg); color: var(--green); border: 1px solid var(--green-border); }
        .method-POST { background: var(--accent-bg); color: var(--accent); border: 1px solid var(--accent-border); }
        .ep-path {
          font-family: "JetBrains Mono", "Fira Code", monospace;
          font-size: 13px; color: var(--text); word-break: break-all;
        }
        .compat-tag {
          padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 500;
          background: var(--bg-card2); color: var(--text-3); border: 1px solid var(--border);
          white-space: nowrap; flex-shrink: 0;
        }
        .ep-desc { font-size: 13px; color: var(--text-2); line-height: 1.6; padding-left: 0; }

        /* ── MODELS ── */
        .model-section + .model-section { margin-top: 20px; }
        .model-group-label {
          font-size: 11px; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.08em; margin-bottom: 10px;
          display: flex; align-items: center; gap: 8px;
        }
        .model-group-label::after { content: ''; flex: 1; height: 1px; background: var(--border); }
        .label-openai { color: #10a37f; }
        .label-anthropic { color: #d97706; }
        .model-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; }
        .model-chip {
          display: flex; align-items: center; justify-content: space-between;
          padding: 9px 12px; border-radius: 8px; gap: 8px;
          background: var(--bg-card2); border: 1px solid var(--border);
          transition: border-color 0.15s, background 0.15s;
        }
        .model-chip:hover { background: var(--bg-hover); border-color: var(--border-light); }
        .model-chip.openai:hover { border-color: rgba(16,163,127,0.4); }
        .model-chip.anthropic:hover { border-color: rgba(217,119,6,0.4); }
        .model-nm {
          font-family: "JetBrains Mono", monospace; font-size: 12px;
          color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        }
        .model-tag {
          font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 6px;
          border-radius: 4px; flex-shrink: 0; letter-spacing: 0.04em;
        }
        .tag-openai { background: rgba(16,163,127,0.1); color: #10a37f; border: 1px solid rgba(16,163,127,0.2); }
        .tag-anthropic { background: rgba(217,119,6,0.1); color: #d97706; border: 1px solid rgba(217,119,6,0.2); }

        /* ── TABS ── */
        .tabs { display: flex; padding: 0 20px; gap: 0; border-bottom: 1px solid var(--border); }
        .tab {
          padding: 12px 16px; background: none; border: none; cursor: pointer;
          font-size: 13px; font-weight: 600; color: var(--text-2);
          position: relative; transition: color 0.15s;
        }
        .tab:hover { color: var(--text); }
        .tab.active { color: var(--accent); }
        .tab.active::after {
          content: ''; position: absolute; bottom: -1px; left: 0; right: 0; height: 2px;
          background: var(--accent); border-radius: 2px 2px 0 0;
        }

        /* ── CODE BLOCK ── */
        .code-wrap { padding: 16px 20px; }
        .terminal {
          background: var(--bg-code); border-radius: 10px; overflow: hidden;
          border: 1px solid rgba(255,255,255,0.08);
        }
        .term-bar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 9px 14px; background: rgba(255,255,255,0.04);
          border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        .term-dots { display: flex; gap: 5px; }
        .term-dot { width: 11px; height: 11px; border-radius: 50%; }
        .term-dot.r { background: #ff5f57; }
        .term-dot.y { background: #febc2e; }
        .term-dot.g { background: #28c840; }
        .term-label { font-size: 11px; color: rgba(255,255,255,0.3); font-family: monospace; }
        .term-code {
          padding: 14px 16px; margin: 0;
          font-family: "JetBrains Mono", "Fira Code", "SF Mono", monospace;
          font-size: 12.5px; line-height: 1.85; color: #c5cdd8;
          white-space: pre-wrap; word-break: break-all; overflow-wrap: break-word;
        }
        .c-cmd { color: #79b8ff; }
        .c-url { color: #ffab70; }
        .c-flag { color: #b392f0; }
        .c-str { color: #9ecbff; }

        /* ── STEPS ── */
        .steps { display: flex; flex-direction: column; gap: 0; }
        .step {
          display: flex; gap: 14px; align-items: flex-start;
          padding: 14px 0; border-bottom: 1px solid var(--border);
          position: relative;
        }
        .step:last-child { border-bottom: none; padding-bottom: 0; }
        .step:first-child { padding-top: 0; }
        .step-n {
          width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
          background: var(--accent-bg); border: 1px solid var(--accent-border);
          color: var(--accent); font-size: 12px; font-weight: 800;
          display: flex; align-items: center; justify-content: center;
          margin-top: 1px;
        }
        .step-info {}
        .step-title { font-size: 14px; font-weight: 700; color: var(--text); margin-bottom: 3px; }
        .step-desc { font-size: 13px; color: var(--text-2); line-height: 1.6; }

        /* ── FOOTER ── */
        .footer {
          text-align: center; padding: 24px; font-size: 12px; color: var(--text-3);
          border-top: 1px solid var(--border); margin-top: 40px;
        }

        /* ── TABLET ── */
        @media (max-width: 768px) {
          .page { padding: 36px 20px 80px; }
          .stat-n { font-size: 34px; }
          .card-head { padding: 16px 18px; }
          .card-body { padding: 16px 18px; }
          .tabs { padding: 0 18px; }
          .code-wrap { padding: 14px 18px; }
        }
        /* ── MOBILE ── */
        @media (max-width: 480px) {
          .nav { padding: 0 14px; }
          .page { padding: 24px 12px 80px; }
          .status-text { display: none; }
          .hero-h1 { font-size: 24px; }
          .stats { gap: 8px; }
          .stat { padding: 16px 8px; }
          .stat-n { font-size: 28px; }
          .stat-l { font-size: 10px; }
          .card-head, .card-body { padding: 14px 14px; }
          .code-wrap { padding: 12px 14px; }
          .tabs { padding: 0 14px; }
          .tab { padding: 10px 12px; font-size: 12px; }
          .model-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* NAV */}
      <nav className="nav">
        <a className="nav-logo" href="/">
          <div className="logo-mark">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
          <span className="logo-name">AI<span className="logo-dot">.</span>Proxy</span>
        </a>

        <div className="nav-right">
          <div className="status-pill">
            <span className={`status-dot ${health}`} />
            <span className="status-text">{statusText}</span>
          </div>
          <button className="theme-btn" onClick={() => setDark(d => !d)} title="切换主题">
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </nav>

      <div className="page">
        {/* HERO */}
        <div className="hero">
          <div className="hero-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            由 Replit AI Integrations 驱动 · 无需用户 API Key
          </div>
          <h1 className="hero-h1">双模型 <span>AI 代理</span>服务</h1>
          <p className="hero-sub">兼容 OpenAI 和 Anthropic 双协议，统一端点调用所有主流模型，支持流式输出与工具调用。</p>
        </div>

        {/* STATS */}
        <div className="stats">
          <div className="stat">
            <div className="stat-n a">8</div>
            <div className="stat-l">可用模型</div>
          </div>
          <div className="stat">
            <div className="stat-n g">2</div>
            <div className="stat-l">兼容协议</div>
          </div>
          <div className="stat">
            <div className="stat-n o">∞</div>
            <div className="stat-l">并发请求</div>
          </div>
        </div>

        {/* CONNECTION */}
        <div className="section">
          <div className="card">
            <div className="card-head">
              <div className="card-icon" style={{ background: "var(--accent-bg)", border: "1px solid var(--accent-border)" }}>🔗</div>
              <span className="card-title">接入配置</span>
            </div>
            <div className="card-body">
              <div className="info-item">
                <div className="info-kv">
                  <div className="info-k">Base URL</div>
                  <div className="info-v">{baseUrl}</div>
                </div>
                <CopyBtn text={baseUrl} id="baseurl" copied={copied} copy={copy} />
              </div>
              <div className="info-item">
                <div className="info-kv">
                  <div className="info-k">Authorization Header</div>
                  <div className="info-v">Bearer {"<YOUR_PROXY_API_KEY>"}</div>
                </div>
                <CopyBtn text="Bearer <YOUR_PROXY_API_KEY>" id="auth" copied={copied} copy={copy} />
              </div>
            </div>
          </div>
        </div>

        {/* ENDPOINTS */}
        <div className="section">
          <div className="card">
            <div className="card-head">
              <div className="card-icon" style={{ background: "var(--green-bg)", border: "1px solid var(--green-border)" }}>⚙️</div>
              <span className="card-title">API 端点</span>
            </div>
            <div className="card-body">
              {endpoints.map(ep => (
                <div key={ep.path} className="ep">
                  <div className="ep-top">
                    <div className="ep-left">
                      <span className={`method method-${ep.method}`}>{ep.method}</span>
                      <span className="ep-path">{ep.path}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                      <span className="compat-tag">{ep.compat}</span>
                      <CopyBtn text={`${baseUrl}${ep.path}`} id={ep.path} copied={copied} copy={copy} />
                    </div>
                  </div>
                  <div className="ep-desc">{ep.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MODELS */}
        <div className="section">
          <div className="card">
            <div className="card-head">
              <div className="card-icon" style={{ background: "var(--orange-bg)", border: "1px solid var(--orange-border)" }}>🤖</div>
              <span className="card-title">可用模型</span>
            </div>
            <div className="card-body">
              <div className="model-section">
                <div className="model-group-label label-openai">OpenAI 模型</div>
                <div className="model-grid">
                  {OPENAI_MODELS.map(m => (
                    <div key={m} className="model-chip openai">
                      <span className="model-nm">{m}</span>
                      <span className="model-tag tag-openai">GPT</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="model-section">
                <div className="model-group-label label-anthropic">Anthropic 模型</div>
                <div className="model-grid">
                  {ANTHROPIC_MODELS.map(m => (
                    <div key={m} className="model-chip anthropic">
                      <span className="model-nm">{m}</span>
                      <span className="model-tag tag-anthropic">Claude</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* CODE EXAMPLES */}
        <div className="section">
          <div className="card">
            <div className="tabs">
              <button className={`tab${activeTab === "openai" ? " active" : ""}`} onClick={() => setActiveTab("openai")}>
                OpenAI cURL
              </button>
              <button className={`tab${activeTab === "anthropic" ? " active" : ""}`} onClick={() => setActiveTab("anthropic")}>
                Anthropic cURL
              </button>
            </div>
            <div className="code-wrap">
              {activeTab === "openai" ? (
                <div className="terminal">
                  <div className="term-bar">
                    <div className="term-dots">
                      <div className="term-dot r"/><div className="term-dot y"/><div className="term-dot g"/>
                    </div>
                    <span className="term-label">zsh — openai</span>
                    <CopyBtn text={curlOpenAI} id="curl-openai" copied={copied} copy={copy} />
                  </div>
                  <pre className="term-code">
                    <span className="c-cmd">curl </span><span className="c-url">{baseUrl}/v1/chat/completions</span>{" \\\n  "}
                    <span className="c-flag">-H </span><span className="c-str">"Content-Type: application/json"</span>{" \\\n  "}
                    <span className="c-flag">-H </span><span className="c-str">"Authorization: Bearer YOUR_PROXY_API_KEY"</span>{" \\\n  "}
                    <span className="c-flag">-d </span><span className="c-str">{'\'{"model":"gpt-5.2","messages":[{"role":"user","content":"Hello!"}]}\''}</span>
                  </pre>
                </div>
              ) : (
                <div className="terminal">
                  <div className="term-bar">
                    <div className="term-dots">
                      <div className="term-dot r"/><div className="term-dot y"/><div className="term-dot g"/>
                    </div>
                    <span className="term-label">zsh — anthropic</span>
                    <CopyBtn text={curlAnthropic} id="curl-anthropic" copied={copied} copy={copy} />
                  </div>
                  <pre className="term-code">
                    <span className="c-cmd">curl </span><span className="c-url">{baseUrl}/v1/messages</span>{" \\\n  "}
                    <span className="c-flag">-H </span><span className="c-str">"Content-Type: application/json"</span>{" \\\n  "}
                    <span className="c-flag">-H </span><span className="c-str">"Authorization: Bearer YOUR_PROXY_API_KEY"</span>{" \\\n  "}
                    <span className="c-flag">-d </span><span className="c-str">{'\'{"model":"claude-sonnet-4-6","max_tokens":1024,"messages":[{"role":"user","content":"Hello!"}]}\''}</span>
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* CHERRY STUDIO */}
        <div className="section">
          <div className="card">
            <div className="card-head">
              <div className="card-icon" style={{ background: "var(--orange-bg)", border: "1px solid var(--orange-border)" }}>🍒</div>
              <span className="card-title">CherryStudio 配置指南</span>
            </div>
            <div className="card-body">
              <div className="steps">
                {steps.map(s => (
                  <div key={s.n} className="step">
                    <div className="step-n">{s.n}</div>
                    <div className="step-info">
                      <div className="step-title">{s.title}</div>
                      <div className="step-desc">{s.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="footer">
          由 Replit AI Integrations 驱动 · 无需 OpenAI / Anthropic API Key · 代理地址 {baseUrl}
        </div>
      </div>
    </>
  );
}
