import { useRef, useState } from "react";
import { Sun, Moon, Globe } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { LogoIcon, LogoText } from "./Logo";
import { StatusPanel } from "./StatusPanel";

interface HeaderProps {
  health: "checking" | "ok" | "error";
}

export function Header({ health }: HeaderProps) {
  const { dark, setDark, locale, setLocale, t } = useApp();
  const [statusOpen, setStatusOpen] = useState(false);
  const statusBtnRef = useRef<HTMLButtonElement>(null);

  const statusText =
    health === "ok" ? t.nav.statusOk :
    health === "error" ? t.nav.statusError :
    t.nav.statusChecking;

  return (
    <nav className="nav" role="navigation" aria-label="主导航">
      <a className="nav-logo" href="/" aria-label="AI Proxy 首页">
        <LogoIcon size={36} />
        <LogoText />
      </a>

      <div className="nav-right">
        <button
          ref={statusBtnRef}
          className="status-pill"
          onClick={() => setStatusOpen((o) => !o)}
          aria-label={statusText}
          aria-expanded={statusOpen}
          style={{ cursor: "pointer", background: "none", border: "none", padding: 0 }}
        >
          <div className="status-pill-inner">
            <span className={`status-dot ${health}`} aria-hidden="true" />
            <span className="status-text">{statusText}</span>
          </div>
        </button>

        <button
          className="theme-btn"
          onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
          aria-label={`切换语言为 ${locale === "zh" ? "英文" : "中文"}`}
          title={locale === "zh" ? "Switch to English" : "切换为中文"}
        >
          <Globe size={14} strokeWidth={2} />
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.02em" }}>
            {t.nav.langLabel}
          </span>
        </button>

        <button
          className="theme-btn"
          onClick={() => setDark(!dark)}
          aria-label={t.nav.themeToggle}
          title={t.nav.themeToggle}
        >
          {dark ? <Sun size={15} strokeWidth={2} /> : <Moon size={15} strokeWidth={2} />}
        </button>
      </div>

      <StatusPanel
        open={statusOpen}
        onClose={() => setStatusOpen(false)}
        anchorRef={statusBtnRef}
      />
    </nav>
  );
}
