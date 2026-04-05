import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { zh } from "../i18n/zh";
import { en } from "../i18n/en";
import type { I18n } from "../i18n/zh";

type Locale = "zh" | "en";

interface AppContextValue {
  dark: boolean;
  setDark: (v: boolean) => void;
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: I18n;
  apiKey: string;
  setApiKey: (k: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [dark, setDarkState] = useState<boolean>(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [locale, setLocaleState] = useState<Locale>(() => {
    return (localStorage.getItem("locale") as Locale) || "zh";
  });

  const [apiKey, setApiKeyState] = useState<string>(() => {
    return localStorage.getItem("proxyApiKey") || "";
  });

  const setDark = (v: boolean) => {
    setDarkState(v);
    localStorage.setItem("theme", v ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", v ? "dark" : "light");
  };

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    localStorage.setItem("locale", l);
  };

  const setApiKey = (k: string) => {
    setApiKeyState(k);
    localStorage.setItem("proxyApiKey", k);
  };

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  }, [dark]);

  const t = locale === "zh" ? zh : en;

  return (
    <AppContext.Provider value={{ dark, setDark, locale, setLocale, t, apiKey, setApiKey }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
