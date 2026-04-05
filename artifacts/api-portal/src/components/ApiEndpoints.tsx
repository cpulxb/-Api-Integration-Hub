import { Globe } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useCopy } from "../hooks/useCopy";
import { CopyBtn } from "./CopyBtn";
import { useInView } from "../hooks/useInView";

export function ApiEndpoints({ baseUrl }: { baseUrl: string }) {
  const { t } = useApp();
  const { copied, copy } = useCopy();
  const { ref, inView } = useInView();

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "var(--green-bg)", border: "1px solid var(--green-border)" }}>
            <Globe size={16} style={{ color: "var(--green)" }} strokeWidth={2} />
          </div>
          <span className="card-title" id="endpoints-title">{t.endpoints.title}</span>
        </div>
        <div className="card-body" aria-labelledby="endpoints-title">
          {t.endpoints.items.map((ep) => (
            <div key={ep.path} className="ep">
              <div className="ep-top">
                <div className="ep-left">
                  <span className={`method method-${ep.method}`}>{ep.method}</span>
                  <span className="ep-path">{ep.path}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                  <span className="compat-tag">{ep.compat}</span>
                  <CopyBtn
                    text={`${baseUrl}${ep.path}`}
                    id={ep.path}
                    copied={copied}
                    copy={copy}
                    label={ep.path}
                  />
                </div>
              </div>
              <div className="ep-desc">{ep.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
