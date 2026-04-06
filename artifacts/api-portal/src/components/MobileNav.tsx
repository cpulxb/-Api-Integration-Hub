import { Link, useLocation } from "wouter";
import { Home, MessageSquare, Cpu, BookOpen } from "lucide-react";
import { useApp } from "../contexts/AppContext";

export function MobileNav() {
  const { t } = useApp();
  const [location] = useLocation();

  const items = [
    { path: "/", label: t.nav.home, icon: Home },
    { path: "/playground", label: t.nav.playground, icon: MessageSquare },
    { path: "/models", label: t.nav.models, icon: Cpu },
    { path: "/docs", label: t.nav.docs, icon: BookOpen },
  ];

  const isActive = (path: string) => {
    if (path === "/") return location === "/";
    return location.startsWith(path);
  };

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const active = isActive(item.path);
        return (
          <Link
            key={item.path}
            href={item.path}
            className={`mobile-nav-item${active ? " mobile-nav-item--active" : ""}`}
          >
            <Icon size={20} strokeWidth={active ? 2.2 : 1.8} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
