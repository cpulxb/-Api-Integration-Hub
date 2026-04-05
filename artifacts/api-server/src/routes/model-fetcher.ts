/**
 * Dynamic model list fetcher.
 *
 * Strategy:
 *  - OpenAI / Anthropic / Gemini  → curated official model list
 *    (Replit AI Integration proxy only supports POST endpoints, not GET /models)
 *  - OpenRouter → fully dynamic from public API (349+ models, changes daily)
 *
 * All results cached for 5 minutes.
 */
import { logger } from "../lib/logger";

export interface ModelEntry {
  id: string;
  object: "model";
  created: number;
  owned_by: string;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
let _cache: ModelEntry[] | null = null;
let _cacheExpiry = 0;

// ── Curated lists for providers whose model APIs aren't reachable via the proxy ─

const OPENAI_MODELS: ModelEntry[] = [
  "gpt-4.1", "gpt-4.1-mini", "gpt-4.1-nano",
  "gpt-4o", "gpt-4o-mini",
  "o3", "o3-mini", "o4-mini",
  "chatgpt-4o-latest",
].map((id) => ({ id, object: "model", created: 1700000000, owned_by: "openai" }));

const ANTHROPIC_MODELS: ModelEntry[] = [
  "claude-opus-4-5",
  "claude-sonnet-4-5",
  "claude-haiku-4-5",
  "claude-3-7-sonnet-20250219",
  "claude-3-5-haiku-20241022",
  "claude-3-opus-20240229",
].map((id) => ({ id, object: "model", created: 1700000000, owned_by: "anthropic" }));

const GEMINI_MODELS: ModelEntry[] = [
  "gemini-2.5-pro-preview-05-06",
  "gemini-2.5-flash-preview-05-20",
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-1.5-pro",
  "gemini-1.5-flash",
].map((id) => ({ id, object: "model", created: 1700000000, owned_by: "google" }));

// ── OpenRouter: fully dynamic from public API ──────────────────────────────────

interface ORModel {
  id: string;
  created?: number;
  [key: string]: unknown;
}

async function fetchOpenRouterModels(): Promise<ModelEntry[]> {
  if (!process.env.AI_INTEGRATIONS_OPENROUTER_BASE_URL) {
    logger.warn("OpenRouter integration not configured — skipping dynamic fetch");
    return [];
  }
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as { data?: ORModel[] };
    const models = json.data ?? [];
    return models.map((m) => ({
      id: m.id,
      object: "model",
      created: m.created ?? Math.floor(Date.now() / 1000),
      owned_by: "openrouter",
    }));
  } catch (err) {
    logger.warn({ err }, "Failed to fetch OpenRouter models from public API");
    return [];
  }
}

// ── Public API ─────────────────────────────────────────────────────────────────

export async function getAllModels(forceRefresh = false): Promise<ModelEntry[]> {
  if (!forceRefresh && _cache && Date.now() < _cacheExpiry) {
    return _cache;
  }

  logger.info("Refreshing model list…");

  const [openrouterResult] = await Promise.allSettled([fetchOpenRouterModels()]);
  const openrouter = openrouterResult.status === "fulfilled" ? openrouterResult.value : [];

  const results: ModelEntry[] = [
    ...OPENAI_MODELS,
    ...ANTHROPIC_MODELS,
    ...GEMINI_MODELS,
    ...openrouter,
  ];

  logger.info(
    {
      openai: OPENAI_MODELS.length,
      anthropic: ANTHROPIC_MODELS.length,
      gemini: GEMINI_MODELS.length,
      openrouter: openrouter.length,
      total: results.length,
    },
    "Model list ready",
  );

  _cache = results;
  _cacheExpiry = Date.now() + CACHE_TTL_MS;
  return results;
}

export function invalidateModelCache() {
  _cache = null;
  _cacheExpiry = 0;
}
