import { logger } from "../lib/logger";

export interface ModelEntry {
  id: string;
  object: "model";
  created: number;
  owned_by: string;
}

export const ALL_MODELS: ModelEntry[] = [
  // ── OpenAI ──
  "gpt-4.1",
  "gpt-4.1-mini",
  "gpt-4.1-nano",
  "gpt-4o",
  "gpt-4o-mini",
  "o4-mini",
  "o3",
  "o3-mini",
].map((id) => ({ id, object: "model" as const, created: 1700000000, owned_by: "openai" })).concat(

  // ── Anthropic ──
  [
    "claude-sonnet-4-5-20250514",
    "claude-haiku-4-5-20250514",
    "claude-opus-4-5-20250414",
    "claude-3-7-sonnet-20250219",
    "claude-3-5-haiku-20241022",
  ].map((id) => ({ id, object: "model" as const, created: 1700000000, owned_by: "anthropic" })),

  // ── Google Gemini ──
  [
    "gemini-2.5-pro-preview-05-06",
    "gemini-2.5-flash-preview-05-20",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
  ].map((id) => ({ id, object: "model" as const, created: 1700000000, owned_by: "google" })),

  // ── OpenRouter ──
  [
    "x-ai/grok-3",
    "x-ai/grok-3-mini",
    "meta-llama/llama-4-maverick",
    "meta-llama/llama-4-scout",
    "deepseek/deepseek-chat-v3-0324",
    "deepseek/deepseek-r1",
    "mistralai/mistral-large-2411",
    "qwen/qwen3-235b-a22b",
    "microsoft/phi-4-multimodal-instruct",
  ].map((id) => ({ id, object: "model" as const, created: 1700000000, owned_by: "openrouter" })),
);

export async function getAllModels(): Promise<ModelEntry[]> {
  return ALL_MODELS;
}

export function invalidateModelCache() {}
