import { BookOpen } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { ApiEndpoints } from "../components/ApiEndpoints";
import { CodeExamples } from "../components/CodeExamples";
import { SetupGuide } from "../components/SetupGuide";

export default function DocsPage() {
  const { t } = useApp();
  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-icon" style={{ background: "var(--accent-bg)", color: "var(--accent)" }}>
          <BookOpen size={20} />
        </div>
        <div>
          <h1 className="page-title">{t.endpoints.title}</h1>
          <p className="page-desc">OpenAI + Anthropic API reference</p>
        </div>
      </div>
      <ApiEndpoints baseUrl={baseUrl} />
      <CodeExamples baseUrl={baseUrl} />
      <SetupGuide />
    </div>
  );
}
