import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { MobileNav } from "./MobileNav";

export function Layout({ children }: { children: ReactNode }) {
  const [health, setHealth] = useState<"checking" | "ok" | "error">("checking");
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const [location] = useLocation();
  const isPlayground = location.startsWith("/playground");

  useEffect(() => {
    fetch("/api/healthz")
      .then((r) => (r.ok ? setHealth("ok") : setHealth("error")))
      .catch(() => setHealth("error"));
  }, []);

  return (
    <>
      <Header health={health} />
      <main id="main-content" style={isPlayground ? { overflow: "hidden" } : undefined}>
        {children}
      </main>
      {!isPlayground && <Footer baseUrl={baseUrl} />}
      <MobileNav />
    </>
  );
}
