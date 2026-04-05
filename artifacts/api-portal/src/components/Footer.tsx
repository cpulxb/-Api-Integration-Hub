import { useApp } from "../contexts/AppContext";

export function Footer({ baseUrl }: { baseUrl: string }) {
  const { t } = useApp();
  return (
    <footer className="footer" role="contentinfo">
      <p>{t.footer.powered} · {baseUrl}</p>
    </footer>
  );
}
