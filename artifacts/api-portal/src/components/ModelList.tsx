import { useEffect, useState, useMemo } from "react";
import { Cpu, Search, RefreshCw } from "lucide-react";
import { useApp } from "../contexts/AppContext";
import { useInView } from "../hooks/useInView";

interface ModelEntry {
  id: string;
  object: string;
  created: number;
  owned_by: string;
}

type Provider = "openai" | "anthropic" | "google" | "openrouter" | string;

const PROVIDER_META: Record<string, { label: string; tag: string; labelClass: string; chipClass: string }> = {
  openai:      { label: "OpenAI",        tag: "OAI", labelClass: "label-openai",     chipClass: "openai" },
  anthropic:   { label: "Anthropic",     tag: "ANT", labelClass: "label-anthropic",  chipClass: "anthropic" },
  google:      { label: "Google Gemini", tag: "GEM", labelClass: "label-gemini",     chipClass: "gemini" },
  openrouter:  { label: "OpenRouter",    tag: "OR",  labelClass: "label-openrouter", chipClass: "openrouter" },
};

const PROVIDER_ORDER: Provider[] = ["openai", "anthropic", "google", "openrouter"];

function providerMeta(provider: string) {
  return PROVIDER_META[provider] ?? {
    label: provider,
    tag: provider.slice(0, 3).toUpperCase(),
    labelClass: "label-openrouter",
    chipClass: "openrouter",
  };
}

function ModelChip({ model, tooltip }: { model: ModelEntry; tooltip?: string }) {
  const [showTip, setShowTip] = useState(false);
  const meta = providerMeta(model.owned_by);
  return (
    <div
      className={`model-chip ${meta.chipClass}`}
      style={{ position: "relative", transition: "transform 0.15s, box-shadow 0.15s" }}
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
      title={tooltip ?? model.id}
    >
      <span className="model-nm">{model.id}</span>
      <span className={`model-tag tag-${meta.chipClass}`}>{meta.tag}</span>
      {showTip && (
        <div className="model-tooltip" role="tooltip">{tooltip ?? model.id}</div>
      )}
    </div>
  );
}

export function ModelList() {
  const { t, apiKey } = useApp();
  const { ref, inView } = useInView();

  const [models, setModels] = useState<ModelEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const COLLAPSE_THRESHOLD = 12;

  const fetchModels = async (force = false) => {
    if (!apiKey) return;
    setLoading(true);
    setError(null);
    try {
      const url = force ? "/v1/models?refresh=1" : "/v1/models";
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
      }
      const data = await res.json();
      setModels(data.data ?? []);
      setLastFetched(new Date());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (apiKey) fetchModels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? models.filter((m) => m.id.toLowerCase().includes(q)) : models;
  }, [models, search]);

  const groups = useMemo(() => {
    const map = new Map<string, ModelEntry[]>();
    for (const provider of PROVIDER_ORDER) map.set(provider, []);
    for (const m of filtered) {
      const existing = map.get(m.owned_by) ?? [];
      existing.push(m);
      map.set(m.owned_by, existing);
    }
    // Unknown providers at end
    for (const m of filtered) {
      if (!map.has(m.owned_by)) {
        map.set(m.owned_by, [m]);
      }
    }
    return [...map.entries()].filter(([, items]) => items.length > 0);
  }, [filtered]);

  return (
    <div ref={ref} className={`section fade-in-up${inView ? " visible" : ""}`}>
      <div className="card">
        <div className="card-head">
          <div className="card-icon" style={{ background: "var(--orange-bg)", border: "1px solid var(--orange-border)" }}>
            <Cpu size={16} style={{ color: "var(--orange)" }} strokeWidth={2} />
          </div>
          <span className="card-title" id="models-title">{t.models.title}</span>
          {models.length > 0 && (
            <span style={{ marginLeft: 8, fontSize: 11, color: "var(--text-3)", fontWeight: 600 }}>
              {filtered.length}{search ? `/${models.length}` : ""} {t.models.countSuffix}
            </span>
          )}
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
            {lastFetched && (
              <span style={{ fontSize: 11, color: "var(--text-3)" }}>
                {t.models.cached}
              </span>
            )}
            <button
              className="theme-btn"
              onClick={() => fetchModels(true)}
              disabled={loading || !apiKey}
              aria-label={t.models.refresh}
              title={t.models.refresh}
              style={{ opacity: loading ? 0.5 : 1 }}
            >
              <RefreshCw size={13} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} />
            </button>
          </div>
        </div>

        <div className="card-body" aria-labelledby="models-title">
          {/* Search */}
          {models.length > 0 && (
            <div style={{ position: "relative", marginBottom: 16 }}>
              <Search size={13} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-3)" }} />
              <input
                type="text"
                className="field-input"
                style={{ paddingLeft: 30, fontSize: 12 }}
                placeholder={t.models.searchPlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}

          {/* No API Key */}
          {!apiKey && (
            <div style={{
              padding: "32px 20px", textAlign: "center",
              color: "var(--text-3)", fontSize: 13,
            }}>
              <Cpu size={28} style={{ margin: "0 auto 12px", display: "block", opacity: 0.4 }} />
              {t.models.noKeyHint}
            </div>
          )}

          {/* Loading */}
          {apiKey && loading && models.length === 0 && (
            <div style={{ padding: "32px 20px", textAlign: "center", color: "var(--text-3)", fontSize: 13 }}>
              <RefreshCw size={22} style={{ margin: "0 auto 12px", display: "block", animation: "spin 1s linear infinite", opacity: 0.5 }} />
              {t.models.loading}
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{
              padding: "12px 14px", borderRadius: 9, marginBottom: 14,
              background: "var(--red-bg)", border: "1px solid rgba(239,68,68,0.2)",
              fontSize: 12, color: "var(--red)",
            }}>
              {t.models.errorPrefix}{error}
            </div>
          )}

          {/* Groups */}
          {groups.map(([provider, items]) => {
            const meta = providerMeta(provider);
            const isExpanded = expanded[provider] ?? false;
            const showAll = items.length <= COLLAPSE_THRESHOLD || isExpanded;
            const displayItems = showAll ? items : items.slice(0, COLLAPSE_THRESHOLD);

            return (
              <div key={provider} className="model-section">
                <div className={`model-group-label ${meta.labelClass}`}>
                  {meta.label}
                  <span style={{ fontWeight: 400, color: "var(--text-3)", marginLeft: 6 }}>
                    ({items.length})
                  </span>
                </div>
                <div className="model-grid">
                  {displayItems.map((m) => (
                    <ModelChip key={m.id} model={m} tooltip={t.models.tooltips[m.id]} />
                  ))}
                </div>
                {items.length > COLLAPSE_THRESHOLD && (
                  <button
                    style={{
                      marginTop: 8, background: "none", border: "none", cursor: "pointer",
                      fontSize: 12, color: "var(--accent)", fontWeight: 600, padding: "4px 0",
                    }}
                    onClick={() => setExpanded((e) => ({ ...e, [provider]: !isExpanded }))}
                  >
                    {isExpanded
                      ? t.models.showLess
                      : `${t.models.showMore} ${items.length - COLLAPSE_THRESHOLD} ${t.models.moreModels}`}
                  </button>
                )}
              </div>
            );
          })}

          {/* Empty search */}
          {models.length > 0 && filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-3)", fontSize: 13 }}>
              {t.models.noResults}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
