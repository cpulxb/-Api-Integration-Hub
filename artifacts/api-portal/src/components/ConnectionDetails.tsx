import { Link } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useCopy } from "../hooks/useCopy";
import { CopyBtn } from "./CopyBtn";
import { useInView } from "../hooks/useInView";

export function ConnectionDetails({ baseUrl }: { baseUrl: string }) {
  const { t } = useApp();
  const { copied, copy } = useCopy();
  const { ref, inView } = useInView();

  const authValue = "Bearer <YOUR_PROXY_API_KEY>";

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "var(--accent-bg)", border: "1px solid var(--accent-border)" }}>
            <Link size={16} style={{ color: "var(--accent)" }} strokeWidth={2} />
          </div>
          <span className="card-title" id="connection-title">{t.connection.title}</span>
        </div>
        <div className="card-body" aria-labelledby="connection-title">
          <div className="info-item">
            <div className="info-kv">
              <div className="info-k">{t.connection.baseUrl}</div>
              <div className="info-v" title={baseUrl}>{baseUrl}</div>
            </div>
            <CopyBtn text={baseUrl} id="baseurl" copied={copied} copy={copy} label="Base URL" />
          </div>
          <div className="info-item">
            <div className="info-kv">
              <div className="info-k">{t.connection.authHeader}</div>
              <div className="info-v">{authValue}</div>
            </div>
            <CopyBtn text={authValue} id="auth" copied={copied} copy={copy} label="Auth Header" />
          </div>
        </div>
      </div>
    </div>
  );
}
