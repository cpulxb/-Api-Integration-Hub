import { Cpu } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { ModelList } from "../components/ModelList";
import { CostCalculator } from "../components/CostCalculator";
import { ALL_MODELS } from "../constants/models";

export default function ModelsPage() {
  const { t } = useApp();
  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-icon" style={{ background: "var(--accent-bg)", color: "var(--accent)" }}>
          <Cpu size={20} />
        </div>
        <div>
          <h1 className="page-title">{t.models.title}</h1>
          <p className="page-desc">{ALL_MODELS.length} {t.models.count}</p>
        </div>
      </div>
      <ModelList />
      <div style={{ marginTop: 24 }}>
        <CostCalculator />
      </div>
    </div>
  );
}
