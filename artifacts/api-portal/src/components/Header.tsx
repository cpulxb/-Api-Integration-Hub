import { useRef, useState } from "react";
import { Link, useLocation } from "wouter";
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
  const [location] = useLocation();

  const statusText =
    health === "ok" ? t.nav.statusOk :
    health === "error" ? t.nav.statusError :
    t.nav.statusChecking;

  const navItems = [
    { path: "/", label: t.nav.home },
    { path: "/playground", label: t.nav.playground },
    { path: "/models", label: t.nav.models },
    { path: "/docs", label: t.nav.docs },
  ];

  const isActive = (path: string) => {
    if (path === "/") return location === "/";
    return location.startsWith(path);
  };

  return (
    <nav className="nav" role="navigation" aria-label={t.nav.mainNav}>
      <Link className="nav-logo" href="/" aria-label={t.nav.home}>
        <LogoIcon size={36} />
        <LogoText />
      </Link>

      <div className="nav-links">
        {navItems.map((item) => (
          <Link
            key={item.path}
            href={item.path}
            className={`nav-link${isActive(item.path) ? " nav-link--active" : ""}`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="nav-right">
        <button
          ref={statusBtnRef}
          className="status-pill"
          onClick={() => setStatusOpen((o) => !o)}
          aria-label={statusText}
          aria-expanded={statusOpen}
        >
          <div className="status-pill-inner">
            <span className={`status-dot ${health}`} aria-hidden="true" />
            <span className="status-text">{statusText}</span>
          </div>
        </button>

        <button
          className="theme-btn"
          onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
          aria-label={t.nav.switchLang}
          title={t.nav.switchLangTitle}
        >
          <Globe size={15} strokeWidth={2} />
          <span>{t.nav.langLabel}</span>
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
